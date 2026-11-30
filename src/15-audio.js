'use strict';
// ---------------------------------------------------------------------------
// Sound: everything is synthesised with WebAudio, except the car radio's
// recorded songs, which play from radio/, and its talk station, which the
// browser speaks.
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
  radioUnlock();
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
  stepRadio(t, RADIO.on && live && S.music && v && !v.t.pedal && !document.hidden ? STATION[v.radio] || null : null);
}

// ---- car radio ---------------------------------------------------------------
// Seven stations, in the order of the dial. A music station plays a shuffled list of pieces, synthesised ones
// (PIECES) and recorded songs (TRACKS, radio/<key>/<id>.mp3, listed in 15-tracks.js), one after another on the
// game clock, whether anybody listens or not, so you tune in partway through. Bay Talk reads a script with the
// browser's speech instead. A station with nothing to play is off the air.
const STATIONS = [
  { key: 'classical', name: 'Overture 87.7', genre: 'Classics, with words' },
  { key: 'neon', name: 'Neon 88.1', genre: 'Synthwave and the eighties' },
  { key: 'country', name: 'Gravel 97.3', genre: 'Country and blues' },
  { key: 'hiphop', name: 'Curbside 99.1', genre: 'Hip-hop and pop' },
  { key: 'fusion', name: 'Odd Meter 103.3', genre: 'Jazz fusion' },
  { key: 'rock', name: 'Redline 105.9', genre: 'Rock and metal' },
  { key: 'talk', name: 'Bay Talk 1090 AM', genre: 'News, calls and adverts', talk: true },
];
const STATION = {};
for (const s of STATIONS) STATION[s.key] = s;
// Synthesised pieces, played by a small step sequencer for `bars` bars: a tempo, four chords (one bar each) and a
// pattern per voice, in sixteenth notes. `seed` varies the notes that a '?' picks.
const PIECES = [
  { st: 'neon', id: 'neon-mile', title: 'Neon Mile', by: 'The Night Shift', seed: 0, bpm: 104, bars: 48, chords: [[57, 0, 3, 7], [53, 0, 4, 7], [48, 0, 4, 7], [55, 0, 4, 7]], kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx', bass: 'x.x.x.x.x.x.x.xx', lead: '0.1.2.1.3.2.1.2.', bassW: 'sawtooth', leadW: 'square', pad: false },
  { st: 'neon', id: 'krust', title: 'Krust', by: 'The Night Shift', seed: 1, bpm: 128, bars: 64, chords: [[52, 0, 7, 12], [55, 0, 7, 12], [57, 0, 7, 12], [50, 0, 7, 12]], kick: 'x.....x.x.......', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.', bass: 'x..x..x.x..x.x..', lead: '0..0.2..0..3.2..', bassW: 'sawtooth', leadW: 'sawtooth', pad: false },
  { st: 'neon', id: 'low-tide', title: 'Low Tide', by: 'The Night Shift', seed: 2, bpm: 80, bars: 32, chords: [[50, 0, 3, 7, 10], [55, 0, 4, 7, 10], [48, 0, 4, 7, 11], [57, 0, 3, 7, 10]], kick: 'x.........x.....', snare: '....x.......x...', hat: '..x...x...x...x.', bass: 'x.....x...x.....', lead: '?...?.?...?..?..', bassW: 'triangle', leadW: 'triangle', pad: true },
];
for (const p of PIECES) p.d = p.bars * 240 / p.bpm;   // seconds, at four beats a bar
// What each kind of vehicle tends to have on, as weights. Every station on the air gets 0.15 besides, so any car
// can surprise you. A vehicle picks its station the first time you get in (`v.radio`) and keeps it, also in the
// garage.
const RADIO_MIX = {
  compact:   { hiphop: 3, neon: 1.5, rock: 1.5, talk: 1, country: 0.5 },
  sedan:     { rock: 2, talk: 2, hiphop: 1.5, classical: 1, country: 1, fusion: 1, neon: 1 },
  taxi:      { fusion: 4, talk: 2, classical: 1.5 },
  sports:    { neon: 3.5, hiphop: 2, rock: 2 },
  muscle:    { rock: 5, country: 1, hiphop: 1 },
  super:     { neon: 3, hiphop: 3, classical: 1.5 },
  suv:       { rock: 2, country: 2, hiphop: 1.5, talk: 1 },
  buggy:     { rock: 3, neon: 2, hiphop: 1.5 },
  pickup:    { country: 5, rock: 1.5, talk: 1 },
  van:       { talk: 2.5, country: 2, rock: 2, hiphop: 1 },
  truck:     { country: 6, talk: 2, rock: 1 },
  bus:       { talk: 2, classical: 2, fusion: 1.5, hiphop: 1 },
  tractor:   { country: 8, talk: 1.5, classical: 0.5 },
  police:    { talk: 2, classical: 2, rock: 1.5, country: 1 },
  pursuit:   { rock: 2, neon: 2, classical: 2 },
  swat:      { rock: 3, classical: 1.5, neon: 1 },
  ecity:     { hiphop: 3, neon: 2, fusion: 1, talk: 1 },
  esedan:    { neon: 3, fusion: 2, classical: 1, hiphop: 1 },
  epickup:   { country: 2, hiphop: 1.5, rock: 1, talk: 1 },
  bike:      { neon: 3, rock: 2, hiphop: 2 },
  cruiser:   { rock: 3, country: 3 },
  dirtbike:  { rock: 3, hiphop: 2, neon: 1 },
  scooter:   { hiphop: 3, neon: 2 },
  escooter:  { hiphop: 3, neon: 2 },
  skiff:     { country: 3, talk: 2 },
  speedboat: { rock: 2, hiphop: 2, neon: 2 },
  jetski:    { hiphop: 3, neon: 1.5 },
  pboat:     { talk: 2, classical: 2, country: 1 },
};
// `vid`: the vehicle the radio last played in. `slot`: the station and turn of what is playing (a station can play
// the same piece twice in a row). `el`: the media element of the recorded songs, `out` its gain when it goes
// through WebAudio. `sched`: where each station is.
const RADIO = { on: false, next: 0, step: 0, vid: 0, slot: '', cur: null, el: null, out: null, seek: -1, tryT: 0, sched: {} };
// REC_GAIN: the songs (at -16 LUFS) a little above the synthesised pieces, measured in the browser: 0.6 put them
// some 9 dB louder.
const REC_GAP = 1.5, REC_GAIN = 0.28;   // seconds of air between two pieces
const playlist = key => PIECES.filter(p => p.st === key).concat(TRACKS.filter(t => t.st === key && !t.bad));
const onAir = () => STATIONS.filter(s => (s.talk ? !!talkCast() : playlist(s.key).length > 0));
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
function stepSynth(now, st) {
  const sd = 60 / st.bpm / 4;
  if (RADIO.next < now) RADIO.next = now + 0.06;
  while (RADIO.next < now + 0.14) {
    const n = RADIO.step++, i = n % 16, bar = Math.floor(n / 16), ch = st.chords[bar % 4], t = RADIO.next, fill = bar % 4 === 3 && i >= 12;
    RADIO.next += sd;
    if (bar >= st.bars) continue;   // the piece is over: the station is quiet until the next one
    if (st.kick[i] === 'x') rTone(150, t, 0.16, 'sine', 0.9, 42);
    if (st.snare[i] === 'x' || (fill && i % 2 === 0)) { rNoise(t, 0.13, st.pad ? 0.25 : 0.45, 1900, 0.7, 'bandpass'); rTone(190, t, 0.06, 'triangle', 0.2, 120); }
    if (st.hat[i] === 'x') rNoise(t, 0.035, st.pad ? 0.1 : 0.16, 7000, 1.2, 'highpass');
    if (st.bass[i] === 'x') rTone(mtof(ch[0] - 12 + (i === 14 && !st.pad ? 12 : 0)), t, sd * (st.pad ? 3.5 : 1.7), st.bassW, st.pad ? 0.5 : 0.34);
    const l = st.lead[i];
    if (l !== '.') {
      const h = thash(n * 7 + 3, bar % 8 + st.seed * 31), deg = l === '?' ? h % (ch.length - 1) : +l;
      if (l !== '?' || bar % 2 === 0 || h % 3) rTone(mtof(ch[0] + (deg + 1 < ch.length ? ch[deg + 1] : 12) + 12), t, sd * (st.pad ? 3 : 1.5), st.leadW, st.pad ? 0.2 : 0.11);
    }
    if (st.pad && i === 0) for (let k = 1; k < ch.length; k++) rTone(mtof(ch[0] + ch[k]), t, sd * 15, 'sine', 0.085);
    if (!st.pad && i === 0 && bar % 2 === 0) for (let k = 1; k < 3; k++) rTone(mtof(ch[0] + ch[k]), t, sd * 7, 'triangle', 0.07);
  }
}

// Where a music station is now: its piece (`t`), how far into it (`pos`), and the turn (`n`). `t0` is when the
// current piece began. While you listen to a recorded song, the song itself keeps the clock.
const trackUrl = t => 'radio/' + t.st + '/' + t.id + '.mp3';
function shuffled(list, last) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.length > 1 && a[0] === last) [a[0], a[a.length - 1]] = [a[a.length - 1], a[0]];
  return a;
}
function nowOn(key) {
  const list = playlist(key);
  if (!list.length) return null;
  let s = RADIO.sched[key];
  if (!s || s.t0 > G.time + 1) { s = RADIO.sched[key] = { order: shuffled(list), i: 0, n: 0, t0: 0 }; s.t0 = G.time - Math.random() * s.order[0].d * 0.7; }   // first time, or a new game
  let t = s.order[s.i];
  while (t.bad || G.time - s.t0 > t.d + REC_GAP) {
    if (!t.bad) s.t0 += t.d + REC_GAP;
    s.n++;
    if (++s.i >= s.order.length) { s.order = shuffled(list, t); s.i = 0; }
    t = s.order[s.i];
  }
  return { s, t, pos: G.time - s.t0, slot: key + ':' + s.n };
}
// What a station has on now, for the car box and the toasts.
function onNow(st) { if (st.talk) return TALK.show || st.genre; const a = nowOn(st.key); return a ? a.t.title : ''; }

// Each frame, with the station to play, or null for quiet.
function stepRadio(now, st) {
  stepTalk(st && st.talk ? st : null);
  const a = st && !st.talk ? nowOn(st.key) : null, t = a && a.t, el = RADIO.el;
  const playing = !!t && !t.bpm && RADIO.slot === a.slot && !!el && !el.paused;
  const gap = !a || a.pos < 0 || (a.pos > t.d - 0.3 && !playing);   // between two pieces: nothing to start
  if (a && !gap && RADIO.slot !== a.slot) {   // a piece begins, or you tune in to one
    if (RADIO.slot.split(':')[0] === st.key && RADIO.cur !== t) toast('♪ ' + t.title + ' · ' + t.by);   // the next one on the station you have on
    RADIO.slot = a.slot; RADIO.cur = t; RADIO.next = 0;
    if (!t.bpm) { const e = recEl(); RADIO.seek = a.pos; RADIO.tryT = 0; e.src = trackUrl(t); }
    if ('mediaSession' in navigator && window.MediaMetadata) try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.by, album: st.name }); } catch (err) { /* no lock-screen title, then */ }
  }
  const mine = a && !gap && RADIO.slot === a.slot;
  if (mine && t.bpm) { if (!RADIO.next) RADIO.step = Math.floor(a.pos * t.bpm / 15); stepSynth(now, t); } else RADIO.next = 0;
  stepRec(mine && !t.bpm ? a : null);
}
function recEl() {
  if (RADIO.el) return RADIO.el;
  const e = RADIO.el = new Audio();
  e.preload = 'auto';
  e.addEventListener('loadedmetadata', () => { if (RADIO.seek >= 0) { e.currentTime = Math.max(0, Math.min(RADIO.seek, e.duration - 1)); RADIO.seek = -1; } });
  e.addEventListener('error', () => { const t = RADIO.cur; if (t && !t.bpm && e.src.endsWith(trackUrl(t))) { t.bad = true; RADIO.slot = ''; } });   // a missing file: skip it
  // Through the door speaker, like the synthesised pieces, but less muffled. A page opened from a file cannot route
  // a media element through WebAudio (the browser silences it), so there it plays straight, at the same level.
  if (AU.ctx && location.protocol !== 'file:') try {
    const a = AU.ctx, src = a.createMediaElementSource(e), hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), g = a.createGain();
    hp.type = 'highpass'; hp.frequency.value = 90; lp.type = 'lowpass'; lp.frequency.value = 6500; g.gain.value = REC_GAIN;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(AU.out); RADIO.out = g;
  } catch (err) { RADIO.out = null; }
  return e;
}
// The recorded song of this frame, or null to stop it.
function stepRec(a) {
  const el = RADIO.el;
  if (!a) { if (el && !el.paused) el.pause(); return; }
  if (!RADIO.out) { const vol = S.sound ? 0.5 * REC_GAIN : 0; if (el.volume !== vol) el.volume = vol; }
  if (!el.paused) { if (el.readyState >= 1 && RADIO.seek < 0) a.s.t0 = G.time - el.currentTime; return; }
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
function radioHush() { if (RADIO.el && !RADIO.el.paused) RADIO.el.pause(); stepTalk(null); }   // the tab is hidden, and no frame runs to stop it

// ---- Bay Talk ----------------------------------------------------------------
// A talk station, read by the browser's own speech from a script filled in from the county and what you do in
// it. A provisional test of how the voices sound: they differ between browsers and devices, they skip the door
// speaker (speech does not go through WebAudio), and a browser with no English voice has no Bay Talk. The browser
// speaks one line at a time: `u` is the line being spoken, `until` a limit in case its end never reports.
const TALK = { on: false, lines: [], i: 0, show: '', seg: 0, u: null, until: 0, waitT: 0, cast: null };
function talkCast() {
  const ss = window.speechSynthesis;
  if (!ss || !window.SpeechSynthesisUtterance) return null;
  if (TALK.cast) return TALK.cast;
  const en = ss.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang));
  if (!en.length) return null;
  const good = v => (/natural|neural|online|google|samantha|daniel|karen|moira|serena|aria|jenny|guy|libby|ryan/i.test(v.name) ? 0 : 2) + (/en[-_](US|GB)/i.test(v.lang) ? 0 : 1);
  en.sort((a, b) => good(a) - good(b));
  const host = en[0], caller = en.find(v => v.name !== host.name) || host, ad = en.find(v => v.name !== host.name && v.name !== caller.name) || caller;
  return (TALK.cast = { host: { voice: host, pitch: 0.95, rate: 1 }, caller: { voice: caller, pitch: caller === host ? 1.25 : 1.05, rate: 1.06 }, ad: { voice: ad, pitch: 1.15, rate: 1.12 } });
}
if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => { TALK.cast = null; });
function stepTalk(st) {
  const ss = window.speechSynthesis;
  if (!st) {   // tuned away, out of the car or paused: stop mid-line, and say that line again next time
    if (TALK.on) { TALK.on = false; if (TALK.u) { TALK.u = null; TALK.i = Math.max(0, TALK.i - 1); } ss.cancel(); }
    return;
  }
  const cast = talkCast();
  if (!cast) return;
  TALK.on = true;
  if (TALK.u) { if (G.time < TALK.until) return; TALK.u = null; }
  if (G.time < TALK.waitT) return;
  if (TALK.i >= TALK.lines.length) { const seg = talkSegment(TALK.seg++); TALK.show = seg.show; TALK.lines = seg.lines; TALK.i = 0; }
  const l = TALK.lines[TALK.i++], who = cast[l.who], u = new SpeechSynthesisUtterance(l.text);
  u.voice = who.voice; u.lang = who.voice.lang; u.pitch = who.pitch; u.rate = who.rate; u.volume = 0.9;
  const done = () => { if (TALK.u !== u) return; TALK.u = null; TALK.waitT = G.time + (TALK.i >= TALK.lines.length ? 1.6 : 0.3); };
  u.onend = done; u.onerror = done;
  TALK.u = u; TALK.until = G.time + 5 + l.text.length / 8;
  ss.speak(u);
}
// The show goes round news, an advert, the call-in and another advert, each made up when it comes on.
function talkSegment(n) {
  const pick = a => a[Math.floor(Math.random() * a.length)], cap = t => t[0].toUpperCase() + t.slice(1);
  const H = text => ({ who: 'host', text }), C = text => ({ who: 'caller', text }), A = text => ({ who: 'ad', text });
  const kind = ['news', 'ad', 'calls', 'ad'][n % 4], D = W.districts, city = W.towns[0].name, v = P.veh;
  const cars = Object.values(VTYPES).filter(t => t.value > 0 && !t.boat && !t.pedal).map(t => t.name);
  const spots = W.pois.filter(p => p.name && p.d >= 0 && ['motel', 'clinic', 'hardware', 'dealer', 'modshop', 'garage', 'chop'].includes(p.type));
  if (kind === 'news') {
    const mins = Math.floor(G.clock) % 1440, held = D.filter(d => S.districts[d.id].owned), d = pick(D);
    const lines = [H('Bay Talk, ten ninety AM. It is ' + Math.floor(mins / 60) + ':' + String(mins % 60).padStart(2, '0') + ' in ' + city + ', and this is the news.')];
    if (G.heat.level && v) lines.push(H('Police are looking for a ' + (COLOR_NAME[v.color] ? COLOR_NAME[v.color] + ' ' : '') + v.t.name + ', last seen around ' + placeName(P.x, P.y) + '. If you see it, do not try to stop it. Nobody else has managed.'));
    else lines.push(H('Police say ' + Math.max(3, S.stats.stolen + S.stats.jacked) + ' cars have gone missing in the county this year. They are following several leads. The leads have also gone missing.'));
    lines.push(held.length && Math.random() < 0.6 ? H('Shop owners in ' + pick(held).name + ' say a new crew is collecting at their doors, and nobody has seen the old one for days.') : H(cap(d.gang.name) + ' still run ' + d.name + ', and they would like everyone to know it.'));
    lines.push(G.rain > 0.3 ? H('Rain over the county. The roads are slick, so leave room to stop.') : H('Dry roads and sunshine on the coast. Drive safely, or at least drive.'));
    lines.push(H('That was the news. Stay with us.'));
    return { show: 'The news', lines };
  }
  if (kind === 'calls') {
    const car = pick(cars), p = pick(spots), lines = [H('You are on Lost and Found, the show about things that go missing. Caller, go ahead.')];
    if (Math.random() < 0.5) lines.push(C('Hi. Long time listener. Somebody took my ' + car + ' from outside ' + (p ? p.name + ' in ' + dn(p.d) : 'my house') + '.'), H('I am sorry to hear that. Did you leave the keys in it?'), C('No! That is the thing. There were no keys!'), H('Two wires and a smile. We hear it every day. Next caller.'));
    else lines.push(C('My cousin says he saw my ' + car + ' go past him on the highway, doing two hundred, in a different colour.'), H('Are you sure it was yours?'), C('It had my fluffy dice in it.'), H('Then I am afraid it was. The lines are open.'));
    return { show: 'Lost and Found', lines };
  }
  const motel = W.pois.find(p => p.type === 'motel');
  return { show: 'Adverts', lines: [A(pick([
    'Tired of the colour of your car? So are the police. Paint and Plates. A new colour while you wait, and no questions.',
    'The speed shop. Engine, tires, plating and nitro, fitted while you wait. The upgrades stay with the car, so keep the car.',
    'Bay Cab. We know the way, and we drive it at a reasonable speed. Most of the time.',
    (motel ? motel.name : 'The motel') + '. Clean sheets, quiet rooms, and a car park nobody can see from the road.',
  ]))] };
}

// Getting in. `say`: name the station, the first time in this vehicle, unless the tips of getting in fill the
// toasts already (the car box names it too).
function startRadio(say) {
  const v = P.veh;
  if (!AU.ctx || !S.music || !v || v.t.pedal) return;
  const st = carStation(v);
  if (!st) return;
  if (say && RADIO.vid !== v.id && $('toasts').children.length < 2) toast('♪ ' + st.name + ' · ' + onNow(st));
  RADIO.on = true; RADIO.vid = v.id;
}
function stopRadio() { RADIO.on = false; }
// R, the radio row in the car box, or the pause menu (`quiet`: no toast behind the panel). It moves the vehicle up
// the dial. With the radio switched off, it switches it on instead.
function nextStation(quiet) {
  const v = P.veh, plays = !!v && !v.t.pedal;
  if (!plays) return;
  if (!S.music) S.music = true;
  else { const air = onAir(), i = air.indexOf(carStation(v)); if (air.length) v.radio = air[(i + 1) % air.length].key; }
  startRadio();
  if (!quiet) { const st = carStation(v); if (st) toast('♪ ' + st.name + ' · ' + onNow(st)); }
  sfx('ui'); saveGame();
}
