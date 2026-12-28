'use strict';
// ---------------------------------------------------------------------------
// Sound: everything is synthesised with WebAudio, except the car radio's
// recorded songs, which play from radio/, and the voices of its talk station,
// rendered with Kokoro into radio/talk/ (15-talk.js). The radio's instrumental
// pieces and the talk station's jingles are musicbox scores, synthesised too
// (vendor/musicbox/musicbox.js).
// ---------------------------------------------------------------------------
// MASTER: the level of everything. The songs and Bay Talk's voices are mastered at -16 LUFS and leave the game at
// about -21 LUFS (tools/levels.mjs measures each sound), near the browser's speech voice at its normal level, which
// the station computer of Bay Talk speaks in outside WebAudio. `lim`: a limiter on the end, which keeps the peaks of a
// loud moment (a boom over the radio and a siren) under full scale.
const MASTER = 2;
// The player's two levels, set in the pause menu: the car radio (S.radioVol, 1 to 4, with S.music its switch) and
// the sound effects (S.fxVol, 0 to 4), each a step of VOL, about 5 dB apart. Full, the default, is the mix as
// measured above, so a step only turns its side down. The radio's level is AU.rv, under the radio bus (radioBus),
// and the effects' is AU.fx, which the engine, the rain, the siren and every sfx go through. The sat-nav goes past
// both: it has its own switch. Two radio paths are outside WebAudio and take radioVol() themselves: a song played
// from its element (stepRec) and the station computer, the browser's speech (15-talk.js).
const VOL = [0, 0.18, 0.33, 0.56, 1], VOL_NAMES = ['Off', 'Low', 'Mid', 'High', 'Full'];
const radioVol = () => VOL[S.radioVol] != null ? VOL[S.radioVol] : 1, fxVol = () => VOL[S.fxVol] != null ? VOL[S.fxVol] : 1;
// The engine of a combustion vehicle: its gain at idle, what the revs add at the red line and what the throttle adds.
// The user found it too loud against the radio, most of all standing still, and then, at 0.011, a little too quiet at
// idle: idle is 9 dB under what it was at first (about 12 under a song, tools/levels.mjs), flat out 4 dB under what
// it was (about 3 under a song).
const ENG_IDLE = 0.017, ENG_REV = 0.016, ENG_THR = 0.022;
const AU = { to: null, ctx: null, out: null, lim: null, fx: null, rv: null, radio: null, duck: 1, music: null, noise: null, eng: null, engG: null, engLp: null, engKind: '', sir: null, sirG: null, rainG: null, rainLp: null, last: {} };
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext, a = AU.ctx = new C();
    const lim = AU.lim = a.createDynamicsCompressor();
    lim.threshold.value = -1.5; lim.knee.value = 1; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15; lim.connect(a.destination);
    AU.out = a.createGain(); AU.out.gain.value = soundOn() ? MASTER : 0; AU.out.connect(lim);
    AU.fx = a.createGain(); AU.fx.gain.value = fxVol(); AU.fx.connect(AU.out);
    AU.rv = a.createGain(); AU.rv.gain.value = radioVol(); AU.rv.connect(AU.out);
    const buf = a.createBuffer(1, a.sampleRate, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf;
    const lp = AU.engLp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    AU.eng = a.createOscillator(); AU.eng.type = 'sawtooth'; AU.eng.frequency.value = 50;
    AU.engG = a.createGain(); AU.engG.gain.value = 0; AU.eng.connect(lp); lp.connect(AU.engG); AU.engG.connect(AU.fx); AU.eng.start();
    const mf = a.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 3400;      // the radio is a small speaker in a door
    AU.music = a.createGain(); AU.music.gain.value = 0.26; AU.music.connect(mf); mf.connect(AU.fx);
    // rain: the noise buffer on a loop, through a filter that closes when you are under a roof
    const rn = a.createBufferSource(), rh = a.createBiquadFilter(); rn.buffer = buf; rn.loop = true; rh.type = 'highpass'; rh.frequency.value = 500;
    AU.rainLp = a.createBiquadFilter(); AU.rainLp.type = 'lowpass'; AU.rainLp.frequency.value = 5200;
    AU.rainG = a.createGain(); AU.rainG.gain.value = 0; rn.connect(rh); rh.connect(AU.rainLp); AU.rainLp.connect(AU.rainG); AU.rainG.connect(AU.fx); rn.start();
    AU.sir = a.createOscillator(); AU.sir.type = 'triangle'; AU.sirG = a.createGain(); AU.sirG.gain.value = 0; AU.sir.connect(AU.sirG); AU.sirG.connect(AU.fx); AU.sir.start();
  } catch (e) { AU.ctx = null; }
  radioUnlock();
}
// The sound switch and the two levels, from S: on a change in the pause menu, when a game starts or loads and on the
// title card, whose radio, switched on, plays whatever the switch says.
const soundOn = () => S.sound || (G.state === 'title' && TR.on);
function auMute() {
  if (!AU.out) return;
  const t = AU.ctx.currentTime;
  AU.out.gain.value = soundOn() ? MASTER : 0;
  AU.fx.gain.setTargetAtTime(fxVol(), t, 0.03); AU.rv.gain.setTargetAtTime(radioVol(), t, 0.03);
}
// AU.to: for the length of one sfx, the speaker of a PS5 controller (dsHand in 11-ps5.js) in place of the game's mix.
function tone(freq, dur, type, vol, slide, delay) {
  const { ctx: a, fx } = AU.to || AU, t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(fx); o.start(t); o.stop(t + dur + 0.02);
}
function burst(dur, vol, freq, q, type) {
  const { ctx: a, fx } = AU.to || AU, t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = AU.noise; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(fx); s.start(t, Math.random() * 0.5, dur + 0.05);
}
function sfx(name, vol) {
  if (!AU.ctx || !S.sound || G.state !== 'play') return;
  const now = AU.ctx.currentTime, gap = { shot: 0.03, crash: 0.08, skid: 0.25, thud: 0.06, tink: 0.04, horn: 0.3, shift: 0.05, buoy: 0.5, lock: 0.03 }[name] || 0;
  if (gap && now - (AU.last[name] || 0) < gap) return;
  AU.last[name] = now;
  const v = vol == null ? 1 : vol;
  AU.to = dsHand(name);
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
    case 'alarm': tone(760, 0.22, 'square', 0.06 * v, 1.8); tone(1370, 0.22, 'square', 0.06 * v, 0.55, 0.25); break;
    case 'horn': tone(392, 0.32, 'square', 0.11 * v, 1); tone(494, 0.32, 'square', 0.09 * v, 1); break;
    case 'bell': tone(2350, 0.3, 'sine', 0.1 * v, 1); tone(3140, 0.22, 'sine', 0.05 * v, 1); tone(2350, 0.3, 'sine', 0.09 * v, 1, 0.16); break;
    case 'buoy': burst(0.05, 0.07 * v, 2600, 2); [[0.5, 3.2, 0.05], [1, 2.6, 0.075], [1.19, 1.5, 0.045], [1.5, 1.1, 0.03], [2, 1.9, 0.05], [2.66, 0.7, 0.025]].forEach(([m, d, g]) => tone(196 * m, d, 'sine', g * v, 1)); break;   // Saltmere's bell-buoy
    case 'pick': tone(660, 0.08, 'square', 0.1); tone(990, 0.12, 'square', 0.1, 1, 0.08); break;
    case 'cash': tone(1320, 0.06, 'square', 0.09); tone(1760, 0.14, 'square', 0.09, 1, 0.06); break;
    case 'ui': tone(520, 0.04, 'square', 0.05); break;
    case 'accept': tone(392, 0.09, 'square', 0.1); tone(523, 0.09, 'square', 0.1, 1, 0.09); tone(659, 0.16, 'square', 0.1, 1, 0.18); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.11, 1, i * 0.11)); break;
    case 'rank': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.16, 1, i * 0.09)); break;
    case 'fail': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.2, 'sawtooth', 0.09, 1, i * 0.14)); break;
    case 'heat': tone(880, 0.1, 'square', 0.09); tone(660, 0.16, 'square', 0.09, 1, 0.1); break;
    // the engine (engineStart, engineStop in 08-vehicles.js) and the lock of a parked car (pickLock in 11-player.js)
    case 'catch': burst(0.22, 0.2, 170, 0.8, 'lowpass'); tone(52, 0.3, 'sawtooth', 0.035, 2.4); break;
    case 'engoff': burst(0.3, 0.06, 150, 0.7, 'lowpass'); tone(64, 0.45, 'triangle', 0.07, 0.45); break;
    case 'key': burst(0.035, 0.11, 1500, 2); tone(988, 0.09, 'sine', 0.035, 1, 0.06); break;   // the key to its first position: a click and the dash chime
    case 'ready': tone(784, 0.12, 'sine', 0.05); tone(1175, 0.2, 'sine', 0.05, 1, 0.1); break;
    case 'evoff': tone(1175, 0.1, 'sine', 0.04); tone(784, 0.18, 'sine', 0.04, 1, 0.09); break;
    case 'lock': burst(0.03, 0.09 * v, 2600 + Math.random() * 1400, 3); tone(1900 + Math.random() * 900, 0.025, 'square', 0.03 * v, 0.8); break;
    case 'unlock': burst(0.08, 0.28, 420, 1, 'lowpass'); tone(190, 0.06, 'square', 0.06, 0.6); tone(1500, 0.04, 'square', 0.04, 1, 0.07); break;
    case 'shutter': burst(0.025, 0.3, 3400, 1.5); tone(2100, 0.02, 'square', 0.04, 0.6); burst(0.05, 0.22, 700, 1, 'lowpass'); ejectSound(0.14); break;   // an instant camera (takePhoto)
    case 'ratchet': for (let i = 0; i < 4; i++) tone(2100 + i * 160, 0.02, 'square', 0.05 * v, 0.6, i * 0.045); break;   // the handbrake, from a PS5 controller only (dsRoad)
  }
  AU.to = null;
}
// An instant camera pushing its print out: a small motor that whirrs for most of a second, from `delay` s on.
function ejectSound(delay) {
  const { ctx: a, fx } = AU.to || AU, t = a.currentTime + delay, o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.linearRampToValueAtTime(172, t + 0.14); o.frequency.linearRampToValueAtTime(158, t + 0.8);
  f.type = 'bandpass'; f.frequency.value = 950; f.Q.value = 0.9;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 0.04); g.gain.setValueAtTime(0.045, t + 0.72); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.88);
  lfo.frequency.value = 29; lg.gain.value = 0.012; lfo.connect(lg); lg.connect(g.gain);
  o.connect(f); f.connect(g); g.connect(fx); o.start(t); o.stop(t + 0.92); lfo.start(t); lfo.stop(t + 0.92);
}
// A starter motor turning an engine over for dur seconds: a whirr through a low pass, pulsing once for each
// compression, about nine times a second and a little quicker as it spins up.
function crankSound(dur) {
  if (!AU.ctx || !S.sound || G.state !== 'play') return;
  const a = AU.ctx, t0 = a.currentTime + 0.02, o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(118, t0); o.frequency.linearRampToValueAtTime(150, t0 + dur);
  f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0, t0);
  for (let t = 0, i = 0; t < dur; i++) {
    g.gain.setValueAtTime(0.05, t0 + t); g.gain.setTargetAtTime(0.014, t0 + t + 0.015, 0.03);
    t += 1 / (8.5 + 3 * t / dur);
  }
  g.gain.setTargetAtTime(0, t0 + dur, 0.02);
  o.connect(f); f.connect(g); g.connect(AU.fx); o.start(t0); o.stop(t0 + dur + 0.15);
}
// reach: how far it is heard, in px. A bell over the water carries further than the usual 720.
function sfxAt(name, x, y, vol, reach) { const k = clamp(1 - dist(x, y, P.x, P.y) / (reach || 720), 0, 1); if (k > 0.02) sfx(name, k * k * (vol == null ? 1 : vol)); }
function stepAudio() {
  if (!AU.ctx) return;
  const t = AU.ctx.currentTime, v = P.veh, live = G.state === 'play' && !G.paused && !document.hidden && S.sound;
  // One voice for whatever you are in: a saw that follows the revs and drops at each gear change, a thin whine
  // that follows the speed for an electric motor, the old speed-bound drone for a boat, nothing for a bicycle.
  const kind = !v ? '' : v.t.boat ? 'boat' : v.t.pedal ? 'pedal' : v.t.ev ? 'ev' : v.t.bike ? 'moto' : 'car';
  if (kind && kind !== AU.engKind) { AU.engKind = kind; AU.eng.type = kind === 'ev' ? 'triangle' : 'sawtooth'; AU.engLp.frequency.setTargetAtTime(kind === 'ev' ? 2600 : kind === 'moto' ? 820 : 520, t, 0.04); }
  // The engine sits well under the radio: quiet at idle, louder with the revs and the throttle (ENG_IDLE, ENG_REV,
  // ENG_THR). Off, or turning over on the starter (engineStart in 08-vehicles.js), it is silent here: the starter
  // has a sound of its own (crankSound). blip: the rev as it catches.
  const thr = v ? Math.abs(v.in.thr) : 0, on = !!v && v.eng === 1, blip = v && v.blipT > 0 ? v.blipT / ENG_BLIP : 0;
  const revs = !v ? 0 : kind === 'boat' ? clamp(Math.abs(v.speed) / v.t.max, 0, 1) : v.rpm;
  AU.engG.gain.setTargetAtTime(!live || !on || kind === 'pedal' ? 0 : kind === 'ev' ? 0.006 + 0.022 * thr * clamp(Math.abs(v.speed) / 120, 0.3, 1) + 0.01 * clamp(Math.abs(v.speed) / 300, 0, 1)
    : ENG_IDLE + ENG_REV * revs + ENG_THR * thr * (v.shiftT > 0 ? 0.2 : 1) + (v.boost ? 0.02 : 0) + 0.035 * blip, t, v && v.shiftT > 0 ? 0.03 : 0.08);
  if (v) AU.eng.frequency.setTargetAtTime(kind === 'boat' ? 38 + Math.abs(v.speed) * 0.3 + blip * 30 : kind === 'ev' ? 170 + Math.abs(v.speed) * 1.25 + thr * 40
    : (kind === 'moto' ? 62 : 38) + v.rpm * (78 + v.t.acc * 0.09) + Math.max(0, v.gear) * 5 + v.slip * 0.05 + (v.boost ? 34 : 0) + blip * 70, t, 0.05);
  const roof = !!v && !v.t.bike && !v.t.boat;
  AU.rainG.gain.setTargetAtTime(live ? G.rain * (roof ? 0.05 : 0.04) : 0, t, 0.5); AU.rainLp.frequency.setTargetAtTime(roof ? 1300 : 5200, t, 0.2);
  let near = 0;
  if (live) for (const c of G.vehicles) if (c.siren && !c.wreck) near = Math.max(near, clamp(1 - dist(c.x, c.y, P.x, P.y) / 900, 0, 1));
  AU.sirG.gain.setTargetAtTime(near * near * 0.07, t, 0.15);
  AU.sir.frequency.setTargetAtTime(Math.sin(G.time * 4.2) > 0 ? 930 : 690, t, 0.05);
  dsRoad(live); stepRing(live); talkWatch(); navUnduck();
  // The radio plays on behind the pause menu, a panel or a hidden tab, like a car radio left on: only the game waits.
  // On the title card, the radio there (TR).
  stepRadio(t, G.state === 'title' ? (TR.on ? STATION[TR.key] || null : null) : RADIO.on && G.state === 'play' && S.sound && S.music && v && !v.t.pedal && keyOn(v) ? STATION[v.radio] || null : null);
}
// A hidden tab gets no frames, so a timer steps the sound there (a tab that plays sound is not slowed down).
setInterval(() => { if (document.hidden && AU.ctx) stepAudio(); }, 200);

// ---- car radio ---------------------------------------------------------------
// Nine stations, in the order of the dial. A music station plays a shuffled list of pieces, musicbox scores
// (SCORES, in 15-scores.js, from music/<key>/<id>.scrim, all of them on Patch Bay) or recorded songs (TRACKS,
// radio/<key>/<id>.mp3, listed in 15-tracks.js), one after another on the game clock, whether anybody listens or
// not, so you tune in partway through. Bay Talk puts a show together from recorded voices and the browser's speech instead (15-talk.js), and
// plays a song of the other stations on request. A station with nothing to play is off the air.
const STATIONS = [
  { key: 'classical', name: 'Overture 87.7', genre: 'Classics, played for laughs' },
  { key: 'neon', name: 'Neon 88.1', genre: 'Synthwave and the eighties' },
  { key: 'synth', name: 'Patch Bay 92.1', genre: 'Synthesised instrumentals' },
  { key: 'reggae', name: 'Swell 94.5', genre: 'Reggae, ska and Afrobeat' },
  { key: 'country', name: 'Gravel 97.3', genre: 'Country and blues' },
  { key: 'hiphop', name: 'Curbside 99.1', genre: 'Hip-hop and pop' },
  { key: 'fusion', name: 'Odd Meter 103.3', genre: 'Jazz fusion' },
  { key: 'rock', name: 'Redline 105.9', genre: 'Rock and metal' },
  { key: 'talk', name: 'Bay Talk 1090 AM', genre: 'News, traffic, sports and your calls', talk: true },
];
const STATION = {};
for (const s of STATIONS) STATION[s.key] = s;
// What each kind of vehicle tends to have on, as weights. Every station on the air gets 0.15 besides, so any car
// can surprise you. A vehicle picks its station the first time you get in (`v.radio`) and keeps it, also in the
// garage.
const RADIO_MIX = {
  compact:   { hiphop: 3, neon: 1.5, rock: 1.5, reggae: 1.5, talk: 1, country: 0.5 },
  sedan:     { rock: 2, talk: 2, hiphop: 1.5, classical: 1, country: 1, fusion: 1, neon: 1, reggae: 1 },
  taxi:      { fusion: 4, talk: 2, classical: 1.5, reggae: 1.5, synth: 1 },
  sports:    { neon: 3.5, hiphop: 2, rock: 2, synth: 1.5 },
  muscle:    { rock: 5, country: 1, hiphop: 1 },
  super:     { neon: 3, hiphop: 3, classical: 1.5, synth: 1 },
  suv:       { rock: 2, country: 2, hiphop: 1.5, reggae: 1, talk: 1 },
  buggy:     { rock: 3, neon: 2, reggae: 2, hiphop: 1.5 },
  pickup:    { country: 5, rock: 1.5, reggae: 1, talk: 1 },
  van:       { talk: 2.5, reggae: 2.5, country: 2, rock: 2, hiphop: 1 },
  truck:     { country: 6, talk: 2, rock: 1 },
  bus:       { talk: 2, classical: 2, reggae: 2, fusion: 1.5, hiphop: 1, synth: 1 },
  tractor:   { country: 8, talk: 1.5, classical: 0.5 },
  police:    { talk: 2, classical: 2, rock: 1.5, country: 1 },
  pursuit:   { rock: 2, neon: 2, classical: 2, synth: 1.5 },
  swat:      { rock: 3, classical: 1.5, neon: 1 },
  ecity:     { hiphop: 3, neon: 2, synth: 2, reggae: 1.5, fusion: 1, talk: 1 },
  esedan:    { neon: 3, synth: 2.5, fusion: 2, classical: 1, hiphop: 1 },
  epickup:   { country: 2, reggae: 2, hiphop: 1.5, rock: 1, talk: 1 },
  bike:      { neon: 3, rock: 2, hiphop: 2, synth: 1 },
  cruiser:   { rock: 3, country: 3, reggae: 1 },
  dirtbike:  { rock: 3, hiphop: 2, neon: 1 },
  scooter:   { hiphop: 3, neon: 2, reggae: 2 },
  escooter:  { hiphop: 3, neon: 2, synth: 2, reggae: 1.5 },
  skiff:     { reggae: 3, country: 3, talk: 2 },
  speedboat: { rock: 2, hiphop: 2, neon: 2, reggae: 2 },
  jetski:    { hiphop: 3, reggae: 2.5, neon: 1.5 },
  pboat:     { talk: 2, classical: 2, country: 1, reggae: 1 },
};
// `vid`: the vehicle the radio last played in. `slot`: the station, schedule and turn of what is playing (a station
// can play the same piece twice in a row, and a new game starts every schedule again). `gen` numbers the schedules. `el`: the media element of the recorded songs, `out` its gain when it goes
// through WebAudio. `mb`: the musicbox player of the scores, `mbSlot` the slot it plays, `mbOut` its gain.
// `sched`: where each station is.
const RADIO = { on: false, vid: 0, slot: '', gen: 0, cur: null, el: null, out: null, seek: -1, tryT: 0, mb: null, mbSlot: '', mbOut: null, lvl: 1, sched: {} };
// The car radio on the title card (14-ui.js), with no car: every station on the air, Bay Talk too (about the county
// behind the card, 15-talk.js). `key`: its station, kept outside the save (TR_KEY). `on`: switched on, which it is
// unless the player switched it off there (TR_ON, outside the save too) or, before that, switched the sound or the
// radio off in their game (trChoice). It plays only on the title: a game has the car's radio. A browser lets sound
// start only from a click, a tap or a key, so it sounds from the first one anywhere on the title (trWake).
// `played`: heard on this visit, so the first car of a new game has the same station on. `last`: the station last on
// each band, which the band key (trBandKey) goes back to.
const TR_KEY = 'hotwire-bay-2-title-radio', TR_ON = 'hotwire-bay-2-title-radio-on';
const TR = { on: true, key: (() => { try { return localStorage.getItem(TR_KEY) || ''; } catch { return ''; } })(), played: false, last: {} };
// REC_GAP: seconds of air between two pieces. REC_GAIN: the level of the songs (at -16 LUFS) and MB_GAIN that of the
// scores, measured in the browser.
const REC_GAP = 1.5, REC_GAIN = 0.28, MB_GAIN = 0.15;
// The radio's clock: the AudioContext's, which runs on while the game is paused or the tab is hidden, so the stations
// play on there (the game itself waits). Every station's schedule, and Bay Talk's requests, run on it.
const radioNow = () => (AU.ctx ? AU.ctx.currentTime : 0);
const playlist = key => SCORES.filter(p => p.st === key && !p.bad).concat(TRACKS.filter(t => t.st === key && !t.bad));
const onAir = () => STATIONS.filter(s => (s.talk ? !TALK.dead : playlist(s.key).length > 0));
function carStation(v) {
  const air = onAir();
  if (!air.some(s => s.key === v.radio)) {
    const mix = RADIO_MIX[v.type] || {}, w = air.map(s => (mix[s.key] || 0) + 0.15);
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < air.length - 1 && (r -= w[i]) >= 0) i++;
    v.radio = air.length ? air[i].key : '';
  }
  return STATION[v.radio] || null;
}

// Where a music station is now: its piece (`t`), how far into it (`pos`), and the turn (`n`). `t0` is when the
// current piece began, on radioNow. While you listen, the song or the score itself keeps the clock.
const trackUrl = t => 'radio/' + t.st + '/' + t.id + '.mp3';
// Brinelight's songs (FROM_BRINELIGHT) are very occasional bonus songs, which the user asked for. A turn of a station
// is its own pieces, shuffled, and after each one a Brinelight song of that station follows BRINE_ODDS of the time:
// about one song in twenty, however many it has. A station with none of its own plays them as they are. The Request
// Line asks for one of them as often (bonusOrOwn).
const BRINE_ODDS = 0.05;
const isBrine = t => FROM_BRINELIGHT.includes(t.id);
function stationRound(list, last) {
  const own = list.filter(t => !isBrine(t)), bonus = shuffled(list.filter(isBrine)), out = [];
  if (!own.length) return shuffled(list, last);
  for (const t of shuffled(own, last)) { out.push(t); if (bonus.length && Math.random() < BRINE_ODDS) out.push(bonus.pop()); }
  return out;
}
// The songs a request picks from: one of Brinelight's, BRINE_ODDS of the time, else the game's own.
function bonusOrOwn(list) {
  const b = list.filter(isBrine), own = list.filter(t => !isBrine(t));
  return b.length && (!own.length || Math.random() < BRINE_ODDS) ? b : own;
}
function shuffled(list, last) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.length > 1 && a[0] === last) [a[0], a[a.length - 1]] = [a[a.length - 1], a[0]];
  return a;
}
function nowOn(key) {
  const list = playlist(key);
  if (!list.length) return null;
  const now = radioNow();
  let s = RADIO.sched[key];
  if (!s) { s = RADIO.sched[key] = { order: stationRound(list), i: 0, n: 0, t0: 0, g: ++RADIO.gen }; s.t0 = now - Math.random() * s.order[0].d * 0.7; }   // the first time: tune in partway through
  let t = s.order[s.i];
  while (t.bad || now - s.t0 > t.d + REC_GAP) {
    if (!t.bad) s.t0 += t.d + REC_GAP;
    s.n++;
    if (++s.i >= s.order.length) { s.order = stationRound(list, t); s.i = 0; }
    t = s.order[s.i];
  }
  return { s, t, pos: now - s.t0, slot: key + ':' + s.g + ':' + s.n };
}
// What a station has on now, for the car box and the toasts.
function onNow(st) { if (st.talk) return TALK.song ? TALK.song.t.title : TALK.show || st.genre; const a = nowOn(st.key); return a ? a.t.title : ''; }

// Each frame, with the station to play, or null for quiet.
function stepRadio(now, st) {
  stepTalk(st && st.talk ? st : null);
  const a = st ? (st.talk ? talkSong() : nowOn(st.key)) : null, t = a && a.t, el = RADIO.el;   // the talk station plays a song on request
  const playing = !!t && RADIO.slot === a.slot && (t.score ? !!RADIO.mb && RADIO.mb.state.playing : !!el && !el.paused);
  const gap = !a || a.pos < 0 || (a.pos > t.d - 0.3 && !playing);   // between two pieces: nothing to start
  if (a && !gap && RADIO.slot !== a.slot) {   // a piece begins, or you tune in to one
    if (G.state === 'play' && RADIO.slot.split(':')[0] === st.key && RADIO.cur !== t && !(G.quest && missionBusy())) toast('♪ ' + t.title + ' · ' + t.by);   // the next one on the station you have on (the title card shows it itself)
    RADIO.slot = a.slot; RADIO.cur = t;
    if (!t.score) { const e = recEl(); RADIO.seek = a.pos; RADIO.tryT = 0; e.src = trackUrl(t); }
    if ('mediaSession' in navigator && window.MediaMetadata) try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.by, album: st.name }); } catch (err) { /* no lock-screen title, then */ }
  }
  const mine = a && !gap && RADIO.slot === a.slot;
  if (mine) radioLevel(a.fade != null ? a.fade : 1);
  stepScore(mine && t.score ? a : null);
  stepRec(mine && !t.score ? a : null);
}
// The musicbox piece of this frame, or null to stop it. One player, on the game's AudioContext, through the same
// door speaker as the songs. A piece starts where the station is, so tuning in late starts it partway.
function stepScore(a) {
  const mb = RADIO.mb;
  if (!a) { if (RADIO.mbSlot) { RADIO.mbSlot = ''; if (mb) mb.stop(0.25); } return; }
  if (!mb && !mbPlayer()) return;
  if (RADIO.mbSlot !== a.slot) {
    RADIO.mbSlot = a.slot;
    try {
      if (!a.t.song) a.t.song = Musicbox.compile(a.t.score);
      RADIO.mb.load(a.t.song);
      RADIO.mb.play('song', { part: 'intro', time: a.pos });
    } catch (err) { a.t.bad = true; RADIO.slot = ''; RADIO.mbSlot = ''; }   // a score that does not compile: skip it
    return;
  }
  const s = RADIO.mb.state;
  if (s.playing) a.s.t0 = radioNow() - s.time;
}
// Every station plays through one bus (musicbox, the songs, Bay Talk), so the sat-nav can duck the radio under its
// voice (radioDuck). A song played straight from its element (from file://) follows AU.duck in stepRec.
function radioBus() { if (!AU.radio) { AU.radio = AU.ctx.createGain(); AU.radio.gain.value = AU.duck; AU.radio.connect(AU.rv); } return AU.radio; }
function radioDuck(k) { AU.duck = k; if (AU.radio) AU.radio.gain.setTargetAtTime(k, AU.ctx.currentTime, k < 1 ? 0.06 : 0.3); }
// The level of the piece on, under REC_GAIN and MB_GAIN: 1, but Bay Talk fades the end of a request (talkSong).
function radioLevel(k) {
  if (RADIO.lvl === k) return;
  RADIO.lvl = k;
  if (RADIO.out) RADIO.out.gain.setTargetAtTime(REC_GAIN * k, AU.ctx.currentTime, 0.05);
  if (RADIO.mbOut) RADIO.mbOut.gain.setTargetAtTime(MB_GAIN * k, AU.ctx.currentTime, 0.05);
}
function mbPlayer() {
  if (!AU.ctx || !window.Musicbox) return null;
  const a = AU.ctx, hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), g = RADIO.mbOut = a.createGain();
  hp.type = 'highpass'; hp.frequency.value = 90; lp.type = 'lowpass'; lp.frequency.value = 6500; g.gain.value = MB_GAIN;
  hp.connect(lp); lp.connect(g); g.connect(radioBus());
  return (RADIO.mb = new Musicbox.MusicPlayer({ context: a, destination: hp }));
}
function recEl() {
  if (RADIO.el) return RADIO.el;
  const e = RADIO.el = new Audio();
  e.preload = 'auto';
  e.addEventListener('loadedmetadata', () => { if (RADIO.seek >= 0) { e.currentTime = Math.max(0, Math.min(RADIO.seek, e.duration - 1)); RADIO.seek = -1; } });
  e.addEventListener('error', () => { const t = RADIO.cur; if (t && !t.score && e.src.endsWith(trackUrl(t))) { t.bad = true; RADIO.slot = ''; } });   // a missing file: skip it
  // Through the door speaker, like the synthesised pieces, but less muffled. A page opened from a file cannot route
  // a media element through WebAudio (the browser silences it), so there it plays straight, at the same level.
  if (AU.ctx && location.protocol !== 'file:') try {
    const a = AU.ctx, src = a.createMediaElementSource(e), hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), g = a.createGain();
    hp.type = 'highpass'; hp.frequency.value = 90; lp.type = 'lowpass'; lp.frequency.value = 6500; g.gain.value = REC_GAIN;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(radioBus()); RADIO.out = g;
  } catch (err) { RADIO.out = null; }
  return e;
}
// The recorded song of this frame, or null to stop it.
function stepRec(a) {
  const el = RADIO.el;
  if (!a) { if (el && !el.paused) el.pause(); return; }
  if (!RADIO.out) { const vol = soundOn() ? Math.min(1, MASTER * REC_GAIN * AU.duck * RADIO.lvl * radioVol()) : 0; if (el.volume !== vol) el.volume = vol; }
  if (!el.paused) { if (el.readyState >= 1 && RADIO.seek < 0) a.s.t0 = radioNow() - el.currentTime; return; }
  if (el.ended) return;   // over: wait for the next turn
  if (RADIO.seek < 0 && Math.abs(el.currentTime - a.pos) > 1.5) el.currentTime = a.pos;
  const now = performance.now();
  if (now < RADIO.tryT) return;
  RADIO.tryT = now + 1500;   // a refused play (no tap yet) is tried again now and then, not every frame
  const p = el.play();
  if (p && p.catch) p.catch(() => {});
}
// Safari lets a media element play, or the page speak, from code only after it has done so in answer to a tap or
// a key, so the first click (New game or Continue) plays a moment of silence and says nothing.
function radioUnlock() {
  if (!AU.ctx || RADIO.el) return;
  const e = recEl(), n = 400, b = new Uint8Array(44 + n), d = new DataView(b.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44);
  const url = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  e.src = url;
  const p = e.play();
  if (p && p.then) p.then(() => { if (e.src === url) e.pause(); }, () => {});
  if (window.speechSynthesis && window.SpeechSynthesisUtterance) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
}

// Getting in. `say`: name the station, the first time in this vehicle, unless the tips of getting in fill the
// toasts already (the car box names it too).
function startRadio(say) {
  const v = P.veh;
  if (!AU.ctx || !S.music || !v || v.t.pedal || !keyOn(v)) return;   // no key, no radio
  const st = carStation(v);
  if (!st) return;
  if (say && RADIO.vid !== v.id && $('toasts').children.length < 2) toast('♪ ' + st.name + ' · ' + onNow(st));
  RADIO.on = true; RADIO.vid = v.id;
}
function stopRadio() { RADIO.on = false; }
// R, the radio row in the car box, or the pause menu (`quiet`: no toast behind the panel). It moves the vehicle up
// the dial (`step` -1, on a controller's d-pad, down it). With the radio switched off, it switches it on instead.
function nextStation(quiet, step = 1) {
  const v = P.veh, plays = !!v && !v.t.pedal;
  if (!plays) return;
  if (!keyOn(v)) { turnKey(v); return; }   // R in a car that is off turns the key
  if (!S.music) S.music = true;
  else { const air = onAir(), i = air.indexOf(carStation(v)); if (air.length) v.radio = air[(i < 0 ? 0 : i + step + air.length) % air.length].key; }
  startRadio();
  if (!quiet) { const st = carStation(v); if (st) toast('♪ ' + st.name + ' · ' + onNow(st)); }
  sfx('ui'); saveGame();
}
