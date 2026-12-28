'use strict';
// ---------------------------------------------------------------------------
// People and places you hear on the street (the user asked for both, 2026-12-28: "add phone ringing or similar when close
// to phone/mission, when answering, play a generic gibberish voice fit for that location").
//
// Rings: a payphone rings its bell, a contact's own phone plays a tune of their district's, and a race or a landmark
// event sounds its chime, a few times as you come near one you could take a job from (stepRing, from stepAudio). Then it
// keeps quiet for a while: it is there to be noticed, not to nag.
//
// Voices: whoever is at a place says something as its panel opens (placeVoice, from openPoi), in no language: a buzz
// through three moving formants for the vowels, noise for the consonants, a melody that falls at the end. STYLE is how
// each kind of place talks (pitch, speed, how much it sings, how rough) and the seed makes each person their own, so a
// contact always has the same voice. Down a telephone it is thin, and a steward has a loudhailer.
//
// While you play on a PS5 controller with its sounds on, both come from the controller (dsPlace in 11-ps5.js), else from
// the game's own effects. Everything here is made by WebAudio: there are no files.
// ---------------------------------------------------------------------------
const RING_R = 230, RING_N = { phone: 4, contact: 2, race: 1, event: 1 }, RING_GAP = { phone: 3, contact: 3.6 }, RING_REST = 75;   // px; how many times; s from one to the next; s of quiet afterwards
const RING = { p: null, n: 0, t: 0, done: new Map(), voice: null };
const placeOut = () => dsPlace() || (AU.ctx ? { ctx: AU.ctx, fx: AU.fx } : null);
const ringOver = p => RING.done.set(p.id, G.time + RING_REST);
// You could take a job there now: no job on, nobody after you, on foot or slowly by.
function ringNear() {
  if (P.dead || P.swim || G.heat.level || UI.panel || (P.veh && (P.veh.t.boat || Math.abs(P.veh.speed) > 170))) return null;
  let best = null, bd = RING_R;
  for (const p of W.pois) {
    if (!RING_N[p.type] || (G.quest && !introMeet(p)) || (p.type === 'phone' && !phoneOpen(p))) continue;
    const d = dist(P.x, P.y, p.x, p.y);
    if (d < bd && !(RING.done.get(p.id) > G.time)) { bd = d; best = p; }
  }
  return best;
}
function stepRing(live) {
  if (!live) return;
  const p = ringNear();
  if (p !== RING.p) { if (RING.p && RING.n) ringOver(RING.p); RING.p = p; RING.n = 0; RING.t = G.time; }
  if (!p || G.time < RING.t) return;
  if (RING.n >= RING_N[p.type]) { ringOver(p); RING.p = null; return; }
  RING.n++; RING.t = G.time + (RING_GAP[p.type] || 4);
  const near = clamp(1 - dist(P.x, P.y, p.x, p.y) / RING_R, 0, 1), out = placeOut();
  if (out) ringSound(p, 0.3 + 0.7 * near, out);
}
function ringNote(out, f, t, dur, vol, type) {
  const { ctx: a, fx } = out, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
  o.connect(g); g.connect(fx); o.start(t); o.stop(t + dur + 0.02);
}
function ringSound(p, v, out) {
  const { ctx: a, fx } = out, t0 = a.currentTime + 0.03;
  if (p.type === 'phone') {   // a hammer between two bells, twice
    for (const [f, k] of [[1130, 0.05], [1395, 0.05], [2740, 0.022], [3380, 0.016]]) {
      const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0);
      for (const s of [0, 0.62]) for (let i = 0; i < 10; i++) {
        const t = t0 + s + i * 0.042, hit = (i % 2 ? f > 1300 && f < 3000 : f < 1300 || f > 3000) ? 1 : 0.45;
        g.gain.setValueAtTime(k * v * hit, t); g.gain.exponentialRampToValueAtTime(k * v * 0.2, t + 0.04);
      }
      g.gain.setValueAtTime(k * v * 0.7, t0 + 0.42); g.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.6);
      g.gain.setValueAtTime(k * v * 0.7, t0 + 1.04); g.gain.exponentialRampToValueAtTime(0.0004, t0 + 1.7);
      o.connect(g); g.connect(fx); o.start(t0); o.stop(t0 + 1.75);
    }
  } else if (p.type === 'contact') {   // a ringtone, the same for the same contact
    const R = makeRng(thash(W.seed, p.d * 613 + 5)), root = 523 * Math.pow(2, R.int(0, 7) / 12), five = [0, 2, 4, 7, 9, 12, 14], beat = R.range(0.1, 0.14), type = R.pick(['square', 'triangle', 'square']);
    let k = R.int(1, 4), t = t0; const tune = [];
    for (let i = 0; i < 7; i++) { tune.push([k, R() < 0.25 ? 2 : 1]); k = clamp(k + R.pick([-2, -1, 1, 1, 2]), 0, 6); }
    for (const [n, l] of tune) { ringNote(out, root * Math.pow(2, five[n] / 12), t, beat * l * 1.25, (type === 'square' ? 0.045 : 0.1) * v, type); t += beat * l; }
  } else [784, 659, 523].forEach((f, i) => { ringNote(out, f, t0 + i * 0.24, 0.8, 0.07 * v, 'sine'); ringNote(out, f * 2, t0 + i * 0.24, 0.4, 0.02 * v, 'sine'); });   // the chime of a loudspeaker
}

// ---- voices ---------------------------------------------------------------------------------
// f: pitch in Hz, rate: syllables a second, sing: how far the pitch moves, rough: a growl under it, say: the syllables of
// each phrase, horn: through a loudhailer.
const STYLE = {
  village: { f: 112, rate: 4.2, sing: 0.16, rough: 0.5, say: [3, 7] }, resort: { f: 178, rate: 5.6, sing: 0.32, rough: 0, say: [2, 8] }, farm: { f: 122, rate: 3.7, sing: 0.2, rough: 0.2, say: [2, 6] },
  mining: { f: 98, rate: 4, sing: 0.08, rough: 0.7, say: [2, 4] }, industrial: { f: 116, rate: 5, sing: 0.1, rough: 0.5, say: [1, 5] }, commercial: { f: 160, rate: 6.5, sing: 0.2, rough: 0, say: [3, 11] },
  oldtown: { f: 138, rate: 5, sing: 0.38, rough: 0.25, say: [2, 7] }, residential: { f: 168, rate: 5, sing: 0.28, rough: 0, say: [3, 7] }, downtown: { f: 132, rate: 4.6, sing: 0.1, rough: 0, say: [2, 6] },
  campus: { f: 165, rate: 6.8, sing: 0.3, rough: 0, say: [4, 10] }, capital: { f: 118, rate: 4, sing: 0.22, rough: 0.15, say: [3, 8] }, league: { f: 156, rate: 5.8, sing: 0.36, rough: 0.1, say: [2, 8] }, exchange: { f: 108, rate: 3.8, sing: 0.08, rough: 0.1, say: [2, 5] },
  hardware: { f: 110, rate: 4.4, sing: 0.1, rough: 0.5, say: [2, 4] }, clinic: { f: 170, rate: 4.4, sing: 0.18, rough: 0, say: [2, 6] }, motel: { f: 124, rate: 3.4, sing: 0.05, rough: 0.1, say: [3] }, dealer: { f: 150, rate: 6.2, sing: 0.34, rough: 0, say: [3, 9] },
  garage: { f: 118, rate: 5, sing: 0.14, rough: 0.4, say: [4] }, modshop: { f: 140, rate: 5.6, sing: 0.22, rough: 0.2, say: [2, 4] }, chop: { f: 104, rate: 4.6, sing: 0.07, rough: 0.6, say: [3] },
  race: { f: 150, rate: 5.6, sing: 0.3, rough: 0.1, say: [3, 6], horn: true }, event: { f: 158, rate: 5.2, sing: 0.3, rough: 0, say: [3, 7], horn: true },
};
const VOWELS = [[730, 1090, 2440], [530, 1840, 2480], [310, 2150, 2900], [570, 860, 2410], [340, 920, 2240], [640, 1190, 2390], [660, 1720, 2410]];
// The voice of a place: its kind's style, with a pitch, a mouth and a speed of its own from the seed. Null: nobody there.
function voiceOf(p) {
  const d = W.districts[p.d], own = p.type === 'contact' || p.type === 'phone', st = STYLE[own && d ? d.campaign || d.key : p.type] || (own ? STYLE.residential : null);
  if (!st) return null;
  const R = makeRng(thash(W.seed, p.type === 'contact' ? p.d * 97 + 3 : p.id * 31 + 11)), beard = p.type === 'contact' && ['full', 'tache'].includes(contactLook(d).beard), k = R.range(0.82, 1.3) * (beard ? 0.8 : 1);
  return { ...st, f: st.f * k, size: Math.pow(k, 0.3) * R.range(0.95, 1.06), rate: st.rate * R.range(0.92, 1.1), phone: p.type === 'phone' };
}
function placeVoice(p) {
  hushVoice(); ringOver(p); RING.p = null;
  if (!AU.ctx || !S.sound || G.state !== 'play') return;
  const v = voiceOf(p), out = v && placeOut();
  if (out) RING.voice = babble(v, out);
}
function hushVoice() {
  const b = RING.voice; RING.voice = null;
  if (b) try { b.out.gain.cancelScheduledValues(b.a.currentTime); b.out.gain.setTargetAtTime(0, b.a.currentTime, 0.03); for (const s of b.src) s.stop(b.a.currentTime + 0.2); } catch (e) { /* it has ended, or its speaker is gone */ }
}
const BABBLE = 0.2;   // the level: a little under the hosts of Bay Talk (tools/levels.mjs)
function babble(v, dest) {
  const { ctx: a, fx } = dest, t0 = a.currentTime + (v.phone ? 0.3 : 0.12), out = a.createGain(), saw = a.createOscillator(), low = a.createOscillator(), lowG = a.createGain(), wob = a.createOscillator(), wobG = a.createGain(), buzz = a.createGain(), env = a.createGain(), src = [saw, low, wob], r = Math.random;
  // the way out: open air, a telephone's narrow band, or a loudhailer with the street behind it
  let end = out; out.gain.value = BABBLE;
  const chain = n => { end.connect(n); end = n; }, filt = (type, f, q) => { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; chain(b); };
  if (v.phone || v.horn) {
    const ws = a.createWaveShaper(), c = new Float32Array(257), k = v.horn ? 5 : 2.5; for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * k) / Math.tanh(k); ws.curve = c;
    filt('highpass', v.horn ? 520 : 420); chain(ws); filt('highpass', v.horn ? 520 : 420); filt('lowpass', v.horn ? 3400 : 2700); if (v.horn) filt('peaking', 1500, 1.2);
    const g = a.createGain(); g.gain.value = v.horn ? 0.28 : 0.4; chain(g);
    if (v.horn) { const dl = a.createDelay(0.5), dg = a.createGain(); dl.delayTime.value = 0.17; dg.gain.value = 0.22; end.connect(dl); dl.connect(dg); dg.connect(fx); }
  }
  end.connect(fx);
  saw.type = low.type = 'sawtooth'; wob.frequency.value = 5.2 + r(); wob.connect(wobG); wobG.gain.value = v.f * 0.014; wobG.connect(saw.frequency); lowG.gain.value = v.rough * 0.55; saw.connect(buzz); low.connect(lowG); lowG.connect(buzz);
  const F = [0, 1, 2].map(i => { const f = a.createBiquadFilter(), g = a.createGain(); f.type = 'bandpass'; f.frequency.value = [500, 1500, 2400][i] * v.size; f.Q.value = [6, 9, 11][i]; g.gain.value = [1.5, 1.05, 0.6][i]; buzz.connect(f); f.connect(g); g.connect(env); return f; });
  const body = a.createBiquadFilter(), bodyG = a.createGain(); body.type = 'lowpass'; body.frequency.value = 420; bodyG.gain.value = 0.22; buzz.connect(body); body.connect(bodyG); bodyG.connect(env);
  env.gain.setValueAtTime(0, t0); env.connect(out);
  const hiss = (t, dur, f, q, vol) => { const n = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); n.buffer = AU.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur); n.connect(b); b.connect(g); g.connect(out); n.start(t, r() * 0.4, dur + 0.02); src.push(n); };
  const pitch = (f, t) => { saw.frequency.linearRampToValueAtTime(f, t); low.frequency.linearRampToValueAtTime(f / 2, t); };
  saw.frequency.setValueAtTime(v.f, t0); low.frequency.setValueAtTime(v.f / 2, t0);
  if (v.phone) { hiss(t0 - 0.24, 0.03, 1800, 1, 0.5); hiss(t0 - 0.17, 0.02, 900, 1, 0.4); }   // the receiver comes off the hook
  let t = t0, was = -1;
  v.say.forEach((n, pi) => {
    const ask = pi === v.say.length - 1 && r() < 0.3;   // the last phrase may be a question
    n = Math.max(1, n + Math.round(r() * 2 - 1));
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, d = (0.72 + r() * 0.5) / v.rate * (last ? 1.55 : 1), kind = r(), c = kind < 0.22 ? 0 : kind < 0.5 ? 0.05 : kind < 0.72 ? 0.075 : 0.06;
      let w = Math.floor(r() * VOWELS.length); if (w === was) w = (w + 1) % VOWELS.length; was = w;
      if (c === 0.05) hiss(t + 0.03, 0.022, 1400 + r() * 2600, 1.2, 0.32); else if (c === 0.075) hiss(t, 0.09, 3200 + r() * 2400, 1.4, 0.14);   // t, k, p; s, sh, f; the rest hum into the vowel: m, n, l
      const V = VOWELS[w], tv = t + c, amp = (0.75 + r() * 0.25) * (last ? 0.85 : 1);
      F.forEach((f, k) => { f.frequency.setTargetAtTime((c === 0.06 ? [260, 1100, 2300][k] : V[k]) * v.size, t, 0.012); f.frequency.setTargetAtTime(V[k] * v.size, tv, 0.028); });
      env.gain.setTargetAtTime(c === 0.06 ? amp * 0.4 : c ? 0 : amp * 0.6, t, 0.012); env.gain.setTargetAtTime(amp, tv, 0.018); env.gain.setTargetAtTime(last ? 0 : amp * 0.35, tv + (d - c) * 0.72, last ? 0.045 : 0.03);
      const fall = 1 + v.sing * (0.5 - (i + 0.5) / n), top = v.f * fall * (1 + v.sing * (r() * 1.1 - 0.35));
      pitch(top, tv + (d - c) * 0.35); pitch(last ? v.f * (ask ? 1 + v.sing * 1.3 + 0.12 : 0.84 - v.sing * 0.2) : top * 0.94, t + d);
      t += d;
    }
    env.gain.setTargetAtTime(0, t, 0.03); t += pi < v.say.length - 1 ? 0.2 + r() * 0.16 : 0;
  });
  for (const s of [saw, low, wob]) { s.start(t0 - 0.02); s.stop(t + 0.25); }
  return { a, out, src, dur: t - a.currentTime };
}
