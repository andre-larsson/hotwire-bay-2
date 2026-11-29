'use strict';
// ---------------------------------------------------------------------------
// Sound: everything is synthesised with WebAudio, nothing is loaded. That
// includes the car radio: three stations played by a small step sequencer.
// ---------------------------------------------------------------------------
const AU = { ctx: null, out: null, music: null, noise: null, eng: null, engG: null, engLp: null, engKind: '', sir: null, sirG: null, rainG: null, rainLp: null, last: {} };
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext, a = AU.ctx = new C();
    AU.out = a.createGain(); AU.out.gain.value = S.sound ? 0.5 : 0; AU.out.connect(a.destination);
    const buf = a.createBuffer(1, a.sampleRate, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf;
    const lp = AU.engLp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    AU.eng = a.createOscillator(); AU.eng.type = 'sawtooth'; AU.eng.frequency.value = 50;
    AU.engG = a.createGain(); AU.engG.gain.value = 0; AU.eng.connect(lp); lp.connect(AU.engG); AU.engG.connect(AU.out); AU.eng.start();
    const mf = a.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 3400;      // the radio is a small speaker in a door
    AU.music = a.createGain(); AU.music.gain.value = 0.26; AU.music.connect(mf); mf.connect(AU.out);
    // rain: the noise buffer on a loop, through a filter that closes when you are under a roof
    const rn = a.createBufferSource(), rh = a.createBiquadFilter(); rn.buffer = buf; rn.loop = true; rh.type = 'highpass'; rh.frequency.value = 500;
    AU.rainLp = a.createBiquadFilter(); AU.rainLp.type = 'lowpass'; AU.rainLp.frequency.value = 5200;
    AU.rainG = a.createGain(); AU.rainG.gain.value = 0; rn.connect(rh); rh.connect(AU.rainLp); AU.rainLp.connect(AU.rainG); AU.rainG.connect(AU.out); rn.start();
    AU.sir = a.createOscillator(); AU.sir.type = 'triangle'; AU.sirG = a.createGain(); AU.sirG.gain.value = 0; AU.sir.connect(AU.sirG); AU.sirG.connect(AU.out); AU.sir.start();
  } catch (e) { AU.ctx = null; }
}
function auMute() { if (AU.out) AU.out.gain.value = S.sound ? 0.5 : 0; }
function tone(freq, dur, type, vol, slide, delay) {
  const a = AU.ctx, t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(AU.out); o.start(t); o.stop(t + dur + 0.02);
}
function burst(dur, vol, freq, q, type) {
  const a = AU.ctx, t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = AU.noise; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.out); s.start(t, Math.random() * 0.5, dur + 0.05);
}
function sfx(name, vol) {
  if (!AU.ctx || !S.sound || G.state !== 'play') return;
  const now = AU.ctx.currentTime, gap = { shot: 0.03, crash: 0.08, skid: 0.25, thud: 0.06, tink: 0.04, horn: 0.3, shift: 0.05 }[name] || 0;
  if (gap && now - (AU.last[name] || 0) < gap) return;
  AU.last[name] = now;
  const v = vol == null ? 1 : vol;
  switch (name) {
    case 'shot': burst(0.09, 0.5 * v, 1800, 0.8); tone(160, 0.07, 'square', 0.18 * v, 0.4); break;
    case 'shotgun': burst(0.22, 0.7 * v, 900, 0.6); tone(90, 0.16, 'square', 0.25 * v, 0.4); break;
    case 'rocket': burst(0.4, 0.4 * v, 600, 0.5); tone(220, 0.35, 'sawtooth', 0.15 * v, 0.3); break;
    case 'boom': burst(0.8, 0.9 * v, 220, 0.4, 'lowpass'); tone(70, 0.6, 'sine', 0.6 * v, 0.3); break;
    case 'crash': burst(0.2, 0.55 * v, 500, 0.5, 'lowpass'); tone(110, 0.1, 'square', 0.12 * v, 0.5); break;
    case 'thud': burst(0.1, 0.4 * v, 240, 0.7, 'lowpass'); break;
    case 'tink': tone(1900, 0.04, 'square', 0.07 * v, 0.7); break;
    case 'punch': burst(0.07, 0.4 * v, 380, 1, 'lowpass'); break;
    case 'swing': burst(0.08, 0.14 * v, 1400, 2); break;
    case 'dry': tone(900, 0.03, 'square', 0.08, 1); break;
    case 'shift': burst(0.05, 0.16 * v, 420, 1.2, 'lowpass'); tone(96, 0.035, 'square', 0.035 * v, 0.7); break;
    case 'door': burst(0.06, 0.3 * v, 300, 1, 'lowpass'); tone(140, 0.05, 'square', 0.08 * v, 0.6); break;
    case 'splash': burst(0.6, 0.5 * v, 1200, 0.4); break;
    case 'skid': burst(0.25, 0.1 * v, 2400, 3); break;
    case 'horn': tone(392, 0.32, 'square', 0.11 * v, 1); tone(494, 0.32, 'square', 0.09 * v, 1); break;
    case 'bell': tone(2350, 0.3, 'sine', 0.1 * v, 1); tone(3140, 0.22, 'sine', 0.05 * v, 1); tone(2350, 0.3, 'sine', 0.09 * v, 1, 0.16); break;
    case 'pick': tone(660, 0.08, 'square', 0.1); tone(990, 0.12, 'square', 0.1, 1, 0.08); break;
    case 'cash': tone(1320, 0.06, 'square', 0.09); tone(1760, 0.14, 'square', 0.09, 1, 0.06); break;
    case 'ui': tone(520, 0.04, 'square', 0.05); break;
    case 'accept': tone(392, 0.09, 'square', 0.1); tone(523, 0.09, 'square', 0.1, 1, 0.09); tone(659, 0.16, 'square', 0.1, 1, 0.18); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.11, 1, i * 0.11)); break;
    case 'rank': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.16, 1, i * 0.09)); break;
    case 'fail': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.2, 'sawtooth', 0.09, 1, i * 0.14)); break;
    case 'heat': tone(880, 0.1, 'square', 0.09); tone(660, 0.16, 'square', 0.09, 1, 0.1); break;
  }
}
function sfxAt(name, x, y, vol) { const k = clamp(1 - dist(x, y, P.x, P.y) / 720, 0, 1); if (k > 0.02) sfx(name, k * k * (vol == null ? 1 : vol)); }
function stepAudio() {
  if (!AU.ctx) return;
  const t = AU.ctx.currentTime, v = P.veh, live = G.state === 'play' && !G.paused && S.sound;
  // One voice for whatever you are in: a saw that follows the revs and drops at each gear change, a thin whine
  // that follows the speed for an electric motor, the old speed-bound drone for a boat, nothing for a bicycle.
  const kind = !v ? '' : v.t.boat ? 'boat' : v.t.pedal ? 'pedal' : v.t.ev ? 'ev' : v.t.bike ? 'moto' : 'car';
  if (kind && kind !== AU.engKind) { AU.engKind = kind; AU.eng.type = kind === 'ev' ? 'triangle' : 'sawtooth'; AU.engLp.frequency.setTargetAtTime(kind === 'ev' ? 2600 : kind === 'moto' ? 820 : 520, t, 0.04); }
  const thr = v ? Math.abs(v.in.thr) : 0;
  AU.engG.gain.setTargetAtTime(!live || !v || kind === 'pedal' ? 0 : kind === 'ev' ? 0.006 + 0.028 * thr * clamp(Math.abs(v.speed) / 120, 0.3, 1) + 0.012 * clamp(Math.abs(v.speed) / 300, 0, 1) : 0.05 + 0.04 * thr * (v.shiftT > 0 ? 0.2 : 1) + (v.boost ? 0.04 : 0), t, v && v.shiftT > 0 ? 0.03 : 0.08);
  if (v) AU.eng.frequency.setTargetAtTime(kind === 'boat' ? 38 + Math.abs(v.speed) * 0.3 : kind === 'ev' ? 170 + Math.abs(v.speed) * 1.25 + thr * 40
    : (kind === 'moto' ? 62 : 38) + v.rpm * (78 + v.t.acc * 0.09) + Math.max(0, v.gear) * 5 + v.slip * 0.05 + (v.boost ? 34 : 0), t, 0.05);
  const roof = !!v && !v.t.bike && !v.t.boat;
  AU.rainG.gain.setTargetAtTime(live ? G.rain * (roof ? 0.05 : 0.04) : 0, t, 0.5); AU.rainLp.frequency.setTargetAtTime(roof ? 1300 : 5200, t, 0.2);
  let near = 0;
  if (live) for (const c of G.vehicles) if (c.siren && !c.wreck) near = Math.max(near, clamp(1 - dist(c.x, c.y, P.x, P.y) / 900, 0, 1));
  AU.sirG.gain.setTargetAtTime(near * near * 0.07, t, 0.15);
  AU.sir.frequency.setTargetAtTime(Math.sin(G.time * 4.2) > 0 ? 930 : 690, t, 0.05);
  if (RADIO.on && live && S.music) stepRadio(t); else if (RADIO.on) RADIO.next = 0;
}

// ---- car radio ---------------------------------------------------------------
// A station is a tempo, four chords (one bar each) and a pattern per voice, in sixteenth notes.
const STATIONS = [
  { name: 'Neon 88.1', bpm: 104, chords: [[57, 0, 3, 7], [53, 0, 4, 7], [48, 0, 4, 7], [55, 0, 4, 7]], kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx', bass: 'x.x.x.x.x.x.x.xx', lead: '0.1.2.1.3.2.1.2.', bassW: 'sawtooth', leadW: 'square', pad: false },
  { name: 'KRUST 101', bpm: 128, chords: [[52, 0, 7, 12], [55, 0, 7, 12], [57, 0, 7, 12], [50, 0, 7, 12]], kick: 'x.....x.x.......', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.', bass: 'x..x..x.x..x.x..', lead: '0..0.2..0..3.2..', bassW: 'sawtooth', leadW: 'sawtooth', pad: false },
  { name: 'Low Tide 94', bpm: 80, chords: [[50, 0, 3, 7, 10], [55, 0, 4, 7, 10], [48, 0, 4, 7, 11], [57, 0, 3, 7, 10]], kick: 'x.........x.....', snare: '....x.......x...', hat: '..x...x...x...x.', bass: 'x.....x...x.....', lead: '?...?.?...?..?..', bassW: 'triangle', leadW: 'triangle', pad: true },
];
const RADIO = { on: false, next: 0, step: 0 };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function rTone(freq, t, dur, type, vol, slide) {
  const a = AU.ctx, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.music); o.start(t); o.stop(t + dur + 0.03);
}
function rNoise(t, dur, vol, freq, q, type) {
  const a = AU.ctx, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = AU.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.music); s.start(t, Math.random() * 0.5, dur + 0.05);
}
function stepRadio(now) {
  const st = STATIONS[S.station % STATIONS.length], sd = 60 / st.bpm / 4;
  if (RADIO.next < now) RADIO.next = now + 0.06;
  while (RADIO.next < now + 0.14) {
    const n = RADIO.step++, i = n % 16, bar = Math.floor(n / 16), ch = st.chords[bar % 4], t = RADIO.next, fill = bar % 4 === 3 && i >= 12;
    RADIO.next += sd;
    if (st.kick[i] === 'x') rTone(150, t, 0.16, 'sine', 0.9, 42);
    if (st.snare[i] === 'x' || (fill && i % 2 === 0)) { rNoise(t, 0.13, st.pad ? 0.25 : 0.45, 1900, 0.7, 'bandpass'); rTone(190, t, 0.06, 'triangle', 0.2, 120); }
    if (st.hat[i] === 'x') rNoise(t, 0.035, st.pad ? 0.1 : 0.16, 7000, 1.2, 'highpass');
    if (st.bass[i] === 'x') rTone(mtof(ch[0] - 12 + (i === 14 && !st.pad ? 12 : 0)), t, sd * (st.pad ? 3.5 : 1.7), st.bassW, st.pad ? 0.5 : 0.34);
    const l = st.lead[i];
    if (l !== '.') {
      const h = thash(n * 7 + 3, bar % 8 + S.station * 31), deg = l === '?' ? h % (ch.length - 1) : +l;
      if (l !== '?' || bar % 2 === 0 || h % 3) rTone(mtof(ch[0] + (deg + 1 < ch.length ? ch[deg + 1] : 12) + 12), t, sd * (st.pad ? 3 : 1.5), st.leadW, st.pad ? 0.2 : 0.11);
    }
    if (st.pad && i === 0) for (let k = 1; k < ch.length; k++) rTone(mtof(ch[0] + ch[k]), t, sd * 15, 'sine', 0.085);
    if (!st.pad && i === 0 && bar % 2 === 0) for (let k = 1; k < 3; k++) rTone(mtof(ch[0] + ch[k]), t, sd * 7, 'triangle', 0.07);
  }
}
function startRadio() { if (AU.ctx && S.music) { RADIO.on = true; RADIO.next = 0; RADIO.step = 0; } }
function stopRadio() { RADIO.on = false; }
// R, the radio row in the car box, or the pause menu (`quiet`: no toast behind the panel). With the radio
// switched off, it switches it on instead.
function nextStation(quiet) {
  const v = P.veh, plays = !!v && !v.t.pedal;
  if (!S.music) { S.music = true; if (plays) startRadio(); }
  else { S.station = (S.station + 1) % STATIONS.length; RADIO.step = 0; if (plays) RADIO.on = true; }
  if (!quiet) toast('♪ ' + STATIONS[S.station].name);
  sfx('ui'); saveGame();
}
