'use strict';
// ---------------------------------------------------------------------------
// A PS5 controller (DualSense) past what the Gamepad API gives: the triggers that push back, the light bar and the
// five small lights, the touchpad, tilting it to steer, and its speaker: the sat-nav's voice, small sounds and the road.
//
// The player connects it once, in the panel of kind `ps5` (from the pause menu). The browser's WebHID opens it, in
// Chrome, Edge and Opera on a computer. From then on this file reads all of it (dsInput) and stands in for the
// browser's own reading (dsPad, which padFind in 11-pad.js asks first): over Bluetooth it has to switch the controller
// to its full reports, which the Gamepad API of some systems cannot read. Everything sent goes out in one report
// (dsSend), the vibration too, since a report without it stops a vibration that is running.
//
// The layout of the reports is that of the Linux driver (hid-playstation.c) and the codes of the trigger effects
// those of Nielk1's notes. Only the report for lights, motors, triggers and sound is ever sent, never a setting that
// the controller would keep.
// ---------------------------------------------------------------------------
const DS_INDEX = 99, DS_FILTERS = [{ vendorId: 0x054c, productId: 0x0ce6 }, { vendorId: 0x054c, productId: 0x0df2 }];   // the DualSense and the DualSense Edge
const DS_KEY = 'hotwire-bay-2-ps5';   // outside the save: whether to open it again by itself
const DS_REST = { r: 0, g: 0, b: 64, leds: 4 };   // a dim blue and the middle light, as the console and the Linux driver leave it
// dev: the open device; bt: over Bluetooth; live: when its last report came; err: why it did not connect; v2: its
// firmware has the finer vibration; tp: the touchpad; ax, ay, az: which way is down, smoothed; head: headphones are in it.
const DS = { dev: null, bt: false, v2: false, busy: false, err: '', live: -1e9, seq: 0, batt: -1, head: false, ax: 0, ay: 1, az: 0, at: 0,
  tp: { on: false, id: -1, x: 0, y: 0, dx: 0, dy: 0, x0: 0, y0: 0, done: false, t: -1e9 }, rl: 0, rr: 0, was: '', sent: 0, sending: false, buzz: false, spk: '', first: false,
  glow: null, tryT: 0, voice: null, voiceErr: '', voiceBusy: false, gp: { index: DS_INDEX, id: 'DualSense (WebHID)', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) } };
const dsCan = () => !!navigator.hid;
const dsOffer = () => dsCan() && !dsPhone() && (!!DS.dev || PAD.ds);   // the line in the pause menu
const dsPad = () => (DS.dev && performance.now() - DS.live < 500 ? DS.gp : null);
const dsUsed = () => !!DS.dev && PAD.i === DS_INDEX;
const dsIs = d => DS_FILTERS.some(f => f.vendorId === d.vendorId && f.productId === d.productId);

// ---- opening and closing it ---------------------------------------------------------
async function dsConnect(ask) {
  if (!dsCan() || DS.busy || DS.dev) return;
  DS.busy = true; DS.err = '';
  let dev = null;
  try {
    dev = (await navigator.hid.getDevices()).find(dsIs) || null;                       // allowed before
    if (!dev && ask) { dev = (await navigator.hid.requestDevice({ filters: DS_FILTERS }))[0] || null; if (!dev) DS.err = 'none'; }
    if (dev) {
      if (!dev.opened) await dev.open();
      DS.bt = dev.collections.some(c => [...(c.inputReports || []), ...(c.outputReports || [])].some(r => r.reportId === 0x31));
      DS.v2 = false;
      try { const f = await dev.receiveFeatureReport(0x20), o = f.getUint8(0) === 0x20 ? 0 : -1; DS.v2 = f.getUint16(44 + o, true) >= 0x0215; } catch (e) { /* the older way works on all of them */ }
      if (DS.bt) try { await dev.receiveFeatureReport(0x05); } catch (e) { /* some systems have asked already */ }   // asking for this turns on the full reports
      dev.addEventListener('inputreport', dsInput);
      Object.assign(DS, { dev, was: '', spk: '', rl: 0, rr: 0, buzz: false, sending: false, first: true, at: 0, voiceErr: '', glow: null });
      dsKeep('1');
    }
  } catch (e) { DS.err = dev ? (dsOs() === 'linux' ? 'linux' : 'open') : e.name === 'SecurityError' ? 'hand' : 'none'; }
  DS.busy = false;
  if (DS.err && UI.panel && UI.panel.kind === 'ps5') UI.panel.tab = dsOs();   // what to do about it is there
  dsRedraw();
  if (DS.dev && IN.pad && UI.panel && UI.panel.kind === 'ps5') padFocus($('panel').querySelector('.seg .on, .go'));   // and not Disconnect
}
function dsKeep(v) { try { localStorage.setItem(DS_KEY, v); } catch (e) { /* no storage: it asks again next time */ } }
async function dsClose() {
  const dev = DS.dev;
  if (!dev) return;
  dsKeep('0'); await dsLeave(); dsGone();
  try { await dev.close(); } catch (e) { /* gone already */ }
  dsRedraw();
}
function dsGone() { if (DS.dev) DS.dev.removeEventListener('inputreport', dsInput); DS.dev = null; DS.live = -1e9; DS.batt = -1; DS.tp.on = false; dsVoiceOff(); }
// The triggers loose, the motors still and the lights as they were: when the window is left, the page closes or it is let go.
function dsLeave() { DS.rl = DS.rr = 0; DS.was = ''; return DS.dev ? dsSend(dsReport({ L: dsOff(), R: dsOff(), ...DS_REST })) : null; }
function dsRedraw() {
  if (!UI.panel || (UI.panel.kind !== 'ps5' && UI.panel.kind !== 'pause')) return;
  const f = document.activeElement, arg = f && f.dataset && f.dataset.arg;
  renderPanel();
  if (IN.pad) return;   // a controller finds its button again by itself (padFocused)
  const to = arg && $('panel').querySelector('[data-arg="' + arg + '"]'); if (to) to.focus({ preventScroll: true }); else focusPanel();
}
function bindPs5() {
  if (!dsCan()) return;
  navigator.hid.addEventListener('disconnect', e => { if (e.device === DS.dev) { dsGone(); dsRedraw(); } });
  const again = () => { let v = ''; try { v = localStorage.getItem(DS_KEY); } catch (e) { /* no storage */ } if (v === '1') dsConnect(false); };
  navigator.hid.addEventListener('connect', e => { if (dsIs(e.device)) again(); });
  addEventListener('blur', dsLeave); addEventListener('pagehide', dsLeave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) dsLeave(); });
  // Linux makes the touchpad a mouse as well. While a finger is on it, its clicks are the game's to read, not the page's.
  for (const ev of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick']) addEventListener(ev, e => { if (e.isTrusted && e.pointerType !== 'touch' && dsUsed() && performance.now() - DS.tp.t < 250) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  again();
}

// ---- what it says --------------------------------------------------------------------
// Report 1 over USB, and 0x31 over Bluetooth, which has one byte more in front. Before the full reports are on, a
// Bluetooth one sends a short report 1, with no use here.
const DS_HAT = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
function dsInput(e) {
  const d = e.data, o = e.reportId === 0x31 ? 1 : 0;
  if (!(e.reportId === 0x31 || e.reportId === 1) || d.byteLength < 55 + o) return;
  const now = performance.now(), u = i => d.getUint8(o + i), g = DS.gp, set = (i, on, v) => { const b = g.buttons[i]; b.pressed = !!on; b.value = v == null ? (on ? 1 : 0) : v; };
  DS.live = now;
  for (let i = 0; i < 4; i++) g.axes[i] = clamp((u(i) - 127.5) / 127.5, -1, 1);
  const b0 = u(7), b1 = u(8), b2 = u(9), hat = DS_HAT[b0 & 15] || [0, 0], l2 = u(4) / 255, r2 = u(5) / 255;
  set(0, b0 & 32); set(1, b0 & 64); set(2, b0 & 16); set(3, b0 & 128);
  set(4, b1 & 1); set(5, b1 & 2); set(6, l2 > 0.1, l2); set(7, r2 > 0.1, r2); set(8, b1 & 16); set(9, b1 & 32); set(10, b1 & 64); set(11, b1 & 128);
  set(12, hat[1] < 0); set(13, hat[1] > 0); set(14, hat[0] < 0); set(15, hat[0] > 0); set(16, b2 & 1); set(17, b2 & 2);
  // which way is up, from the pull of the ground: smoothed over some 60 ms, so that bumps and the motors stay out of it
  const k = DS.at ? 1 - Math.exp(-(now - DS.at) / 60) : 1, i16 = i => d.getInt16(o + i, true) / 8192;
  DS.at = now; DS.ax += (i16(21) - DS.ax) * k; DS.ay += (i16(23) - DS.ay) * k; DS.az += (i16(25) - DS.az) * k;
  // the touchpad, 1920 by 1080, the first finger on it: how far it went since the game last looked (dsTouch)
  const t = DS.tp, on = !(u(32) & 128), id = u(32) & 127, x = u(33) | (u(34) & 15) << 8, y = u(34) >> 4 | u(35) << 4;
  if (on) {
    if (!t.on || id !== t.id) { t.id = id; t.x0 = x; t.y0 = y; t.dx = t.dy = 0; t.done = false; } else { t.dx += x - t.x; t.dy += y - t.y; }
    t.x = x; t.y = y; t.t = now;
  }
  t.on = on;
  const first = DS.batt < 0;
  DS.batt = Math.min(100, (u(52) & 15) * 10 + 5); DS.head = !!(u(53) & 1);
  if (first) dsRedraw();   // its panel names the battery
}
// Tilted like a wheel: how far its right side is below its left, whatever way it leans towards you. Level is straight
// on, 3 degrees either way are too, and 32 are full lock.
function dsTilt() {
  const m = Math.hypot(DS.ax, DS.ay, DS.az) || 1, a = Math.asin(clamp(-DS.ax / m, -1, 1)) * 180 / Math.PI, k = clamp((Math.abs(a) - 3) / 29, 0, 1);
  return Math.sign(a) * Math.pow(k, 1.25);
}
// Tilting steers while the left stick is left alone (stepPad).
const dsSteers = () => S.tilt && dsUsed() && !!P.veh;
// The touchpad, once a frame (stepPad). On the street a swipe to the side is the d-pad's: the station, or the weapon on
// foot. On the big map it moves the pointer, and in another panel it scrolls. True while a finger moves.
function dsTouch(menu) {
  const t = DS.tp, dx = t.dx, dy = t.dy;
  t.dx = t.dy = 0;
  if (!dsUsed() || !IN.pad || !t.on) return false;
  if (menu) {
    const pn = UI.panel, big = pn && pn.kind === 'status' && pn.tab === 'map' ? $('bigmap') : null;
    if (big && (PAD.map.on || Math.hypot(t.x - t.x0, t.y - t.y0) > 60)) { if (dx || dy) padPointer(big, dx, dy, big.clientWidth / 1500); } else if (!big && dy) padScroll(padScroller(padRoot()), -dy * 0.7);
  } else if (!t.done && Math.abs(t.x - t.x0) > 380 && Math.abs(t.y - t.y0) < 260) { t.done = true; padSide(t.x > t.x0 ? 1 : -1); }
  return !!(dx || dy);
}

// ---- what it is told -------------------------------------------------------------------
// An effect of a trigger is eleven bytes. The travel has ten zones, 0 to 9, and a strength goes from 1 to 8.
const dsOff = () => [5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
function dsZones(mode, from, k, hz) {   // the same strength from a zone to the end of the travel
  let z = 0, on = 0;
  for (let i = from; i < 10; i++) { z |= (k - 1) << 3 * i; on |= 1 << i; }
  return [mode, on & 255, on >> 8, z & 255, z >> 8 & 255, z >> 16 & 255, z >>> 24, 0, 0, hz || 0, 0];
}
const dsStiff = (from, k) => dsZones(0x21, from, k), dsShake = (from, k, hz) => dsZones(0x26, from, k, hz);
const dsBreak = (from, to, k) => { const on = 1 << from | 1 << to; return [0x25, on & 255, on >> 8, k - 1, 0, 0, 0, 0, 0, 0, 0]; };   // stiff, and then it gives way: a gun's
const DS_TICK = 0.07;   // s, of a gear change
const DS_PULL = { pistol: 4, smg: 3, shotgun: 7, rifle: 5, launcher: 8 };
// What the triggers feel like now. In a car the brake is firmer the faster you go, and the throttle ticks, lightly and
// for a moment, as the gearbox changes up (the user found a strong buzz for the whole of the change too much). On foot R2 is the trigger of the gun in your hand, an automatic shakes it as it fires, and with no
// ammo it is loose.
function dsTriggers() {
  const k = n => clamp(Math.round(n * (S.trig === 1 ? 0.5 : 1)), 1, 8), v = P.veh;
  let L = dsOff(), R = dsOff();
  if (!S.trig || G.state !== 'play' || G.paused || UI.panel || P.dead) return { L, R };
  if (v) {
    if (v.t.pedal || v.wreck) return { L, R };
    L = dsStiff(2, k(v.t.boat ? 2 : 2 + Math.round(4 * clamp(Math.abs(v.speed) / 320, 0, 1))));
    R = v.eng === 1 && G.time - v.shiftUpT < DS_TICK ? dsShake(1, k(2), 38) : dsStiff(3, k(v.eng === 1 ? 2 : 1));
  } else if (dsBites()) {
    const w = WEAPONS[P.weapon];
    R = w.rate < 0.2 && IN.pd.fire ? dsShake(2, k(5), Math.round(1 / w.rate)) : dsBreak(2, 4, k(DS_PULL[P.weapon] || 3));
  }
  return { L, R };
}
// Whether R2 breaks like a gun's trigger now: the shot then goes off where it gives way (stepPad).
const dsBites = () => !!S.trig && dsUsed() && !P.veh && !P.swim && !WEAPONS[P.weapon].melee && !WEAPONS[P.weapon].nade && S.ammo[P.weapon] > 0;
// The light bar (r, g, b) and the five small lights (leds, a bit each). In a chase it is a police light, brighter while
// they see you, and the small ones are your heat; else it is as dsMood has it. While you pick a lock the small ones fill
// up as it gives. A big moment (dsGlow) covers the bar for a while. Nothing here may flash: the police light changes
// little more than once a second and the rest swells and fades, well under what can harm somebody who is sensitive to it.
const DS_NOW = 32;   // with the small lights: at once, not faded in
const DS_GLOW = {   // colour, small lights, how long it takes to come up and how long it lasts, ms
  open: [[255, 255, 255], 0, 40, 420], district: [[255, 96, 24], 31, 500, 4500],
  Bronze: [[210, 56, 6], 4, 400, 4500], Silver: [[190, 205, 235], 21, 400, 4500], Gold: [[255, 150, 0], 31, 400, 4500],
};
function dsGlow(kind) { if (DS.dev) DS.glow = { kind, t: performance.now() }; }
const dsMix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
// The colour of your car, dim with the key turned, wavering a little as the starter turns, and up to full as the engine
// catches; on foot the yellow of the route, which goes over to a slow, soft red as you get hurt. Golden while the sun is
// low, and dimmer at night.
function dsMood(t) {
  const play = G.state === 'play', v = play ? P.veh : null, c = v && /^#[0-9a-f]{6}/i.test(v.color) ? v.color : ROUTE, n = parseInt(c.slice(1, 7), 16), q = [n >> 16, n >> 8 & 255, n & 255], lo = Math.min(...q) * 0.75;   // paint is paler than light: take the white out
  const sun = play ? sunState() : { night: 0, gold: 0 }, low = v || !play ? 0 : P.dead ? 1 : clamp((0.7 - P.hp / P.maxHp) / 0.5, 0, 1);
  let k = 0.6;
  if (v && !v.t.pedal && v.eng !== 1) k = v.eng === 2 ? 0.1 + 0.04 * Math.sin(t * 0.0126) : keyOn(v) ? 0.12 : 0.03;
  else if (v && v.blipT > 0) k += 0.4 * v.blipT / ENG_BLIP;
  let o = dsMix(q.map(x => (x - lo) * k), [255 * k, 120 * k, 0], sun.gold * 0.8 * (1 - low));
  if (low) o = dsMix(o, [170 - (P.dead ? 60 : 35 * (1 - Math.cos(t / 3200 * TAU))), 0, 0], low);
  return o.map(x => x * (1 - 0.55 * sun.night * (1 - 0.5 * low)));
}
function dsLights(now) {
  if (!S.lights) return { r: 0, g: 0, b: 0, leds: 0 };
  const play = G.state === 'play', h = play ? G.heat.level : 0, gl = DS.glow, t = Math.floor(now / 50) * 50;   // no more than twenty changes a second
  let c, leds = 0;
  if (h > 0 && !P.dead) { const seen = G.heat.seen, k = seen ? 255 : 70, red = Math.floor(now / (seen ? 420 : 900)) % 2 === 0; c = [red ? k : 0, 0, red ? 0 : k]; leds = (1 << h) - 1; } else c = dsMood(t);
  if (gl && t >= gl.t && t - gl.t < DS_GLOW[gl.kind][3]) {
    const [col, l, up, ms] = DS_GLOW[gl.kind], age = t - gl.t;
    c = dsMix(c, col, Math.min(1, age / up, (ms - age) / (ms * 0.45)));
    if (l && !leds) leds = l;
  }
  if (play && G.pick) leds = DS_NOW | (1 << clamp(Math.floor(G.pick.k * 5 + 0.01), 1, 5)) - 1;
  return { r: Math.round(c[0]), g: Math.round(c[1]), b: Math.round(c[2]), leds };
}
// The part of the report that is the same over USB and Bluetooth: 47 bytes, each group with a flag that it counts.
function dsReport(o) {
  const c = new Uint8Array(47), spk = DS.voice ? (DS.head ? 'head' : 'spk') : '';
  c[0] = 0x04 | 0x08; c[1] = 0x04 | 0x10;                        // the triggers, the light bar, the small lights
  if (DS.rl || DS.rr || DS.buzz) { c[0] |= DS.v2 ? 0x02 : 0x03; if (DS.v2) c[38] |= 0x04; c[2] = DS.rr; c[3] = DS.rl; }   // the motors, and once more as they stop
  if (DS.first) { c[38] |= 0x02; c[41] = 0x02; }                 // takes over the light bar from the controller's own show
  if (spk && spk !== DS.spk) {                                   // the sound goes to its speaker, or to headphones that are plugged into it
    c[0] |= 0x80; c[7] = spk === 'spk' ? 0x30 : 0;
    if (spk === 'spk') { c[0] |= 0x20; c[5] = 0x64; c[1] |= 0x80; c[37] = 2; }
  }
  DS.spk = spk;
  c.set(o.R, 10); c.set(o.L, 21); c[43] = o.leds; c[44] = o.r; c[45] = o.g; c[46] = o.b;
  return c;
}
const DS_CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xedb88320 : c >>> 1; t[i] = c >>> 0; } return t; })();
function dsSeal(id, data, n) { let c = 0xffffffff; const add = b => { c = DS_CRC[(c ^ b) & 255] ^ c >>> 8; }; add(0xa2); add(id); for (let i = 0; i < n; i++) add(data[i]); return ~c >>> 0; }
// Over Bluetooth a report has a number that goes round, and a checksum, without which the controller drops it.
function dsPack(c) {
  if (!DS.bt) return [2, c];
  const d = new Uint8Array(77), n = 73;
  d[0] = DS.seq << 4; DS.seq = (DS.seq + 1) & 15; d[1] = 0x10; d.set(c, 2);
  new DataView(d.buffer).setUint32(n, dsSeal(0x31, d, n), true);
  return [0x31, d];
}
function dsSend(c) {
  const dev = DS.dev, [id, d] = dsPack(c);
  DS.sending = true; DS.sent = performance.now(); DS.first = false; DS.buzz = !!(DS.rl || DS.rr);
  return dev.sendReport(id, d).then(() => { DS.sending = false; }, () => { DS.sending = false; DS.was = ''; });   // lost: sent again with the next frame
}
// Once a frame (stepPad): sent when something is new, and every 50 ms while it vibrates.
function stepPs5(now) {
  if (!DS.dev || (DS.sending && now - DS.sent < 500) || !document.hasFocus()) return;
  if (dsWants() && G.state === 'play' && !DS.voice && !DS.voiceErr) dsVoiceOn(false);   // the save wants it, and the browser may still allow it
  const o = Object.assign(dsTriggers(), dsLights(now)), key = [o.L, o.R, o.r, o.g, o.b, o.leds, DS.rl, DS.rr, !!DS.voice, DS.head].join();
  if (key === DS.was && !((DS.rl || DS.rr) && now - DS.sent > 50)) return;
  DS.was = key; dsSend(dsReport(o));
}
// From stepRumble: the strong motor and the weak one, 0 to 1.
function dsRumble(s, w) { DS.rl = Math.round(s * 255); DS.rr = Math.round(w * 255); }

// ---- its speaker ------------------------------------------------------------------------------
// Over a USB cable the controller is a sound card, whose right channel is the speaker. (Its vibration motors play
// channels 3 and 4, but Chrome on Linux gives a page no more channels than the computer's own speakers have.) A browser
// names the sound outputs only to a page that may use the microphone, so it has to ask for that: the microphone is
// closed again at once and nothing is taken from it. The speaker has an AudioContext of its own (DS.voice: g for the
// sat-nav's voice, hand and way for the sounds), on that output. Not on a Mac: Sony says the speaker does not work there.
// S.navPad sends it the sat-nav, S.padFx the sounds: 1 what is in your hands (dsHand), 2 the road as well (dsRoad).
const DS_VOICE = 0.9, DS_FX = 5;
// Its own volume (S.padVol, 1 to 4, the steps of the pause menu's two), for the voice and the sounds alike.
const dsLevel = () => VOL[S.padVol] || 1;
function dsVol() { if (DS.voice) DS.voice.vol.gain.setTargetAtTime(dsLevel(), DS.voice.a.currentTime, 0.02); }
const dsWants = () => (S.navPad && S.satnav) || S.padFx > 0;
const dsVoiceCan = () => dsOs() !== 'mac' && !!(navigator.mediaDevices && window.AudioContext && AudioContext.prototype.setSinkId);
async function dsVoiceOn(ask) {
  if (DS.voice || DS.voiceBusy || !dsVoiceCan()) return;
  DS.voiceBusy = true;
  const md = navigator.mediaDevices, find = async () => (await md.enumerateDevices()).find(d => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications' && /dualsense|wireless controller/i.test(d.label));
  DS.voiceErr = '';
  try {
    let out = await find();
    if (!out && ask) { const s = await md.getUserMedia({ audio: true }); for (const t of s.getTracks()) t.stop(); out = await find(); }
    if (!out) DS.voiceErr = ask ? 'none' : 'ask';
    else {
      const a = new AudioContext(), hp = a.createBiquadFilter(), g = a.createGain(), hand = a.createGain(), way = a.createGain(), vol = a.createGain(), lim = a.createDynamicsCompressor();
      await a.setSinkId(out.deviceId);
      hp.type = 'highpass'; hp.frequency.value = 260; g.gain.value = DS_VOICE; g.connect(hp); hp.connect(vol); vol.gain.value = dsLevel(); vol.connect(a.destination); way.gain.value = DS_FX;
      lim.threshold.value = -6; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1; hand.connect(lim); way.connect(lim); lim.connect(hp);
      if (dsWants() && DS.dev) DS.voice = { a, g, vol, lim, hand: { ctx: a, fx: hand }, way: { ctx: a, fx: way }, road: null, endT: 0 }; else a.close();
    }
  } catch (e) { DS.voiceErr = e.name === 'NotAllowedError' ? 'no' : 'none'; }
  DS.voiceBusy = false;
  if (DS.voice && ask) dsTry();
  dsRedraw();
}
function dsVoiceOff() { if (DS.voice) DS.voice.a.close().catch(() => {}); DS.voice = null; DS.spk = ''; }
// A setting of the panel has changed: opens the speaker, or closes it when nothing wants it any more. on: let it be heard.
function dsSpeaker(on) {
  if (!dsWants()) dsVoiceOff();
  else if (on && !DS.voice) dsVoiceOn(true);
  else if (on) dsTry();
}
// To hear that it works: "Recalculating", or without the sat-nav a lock that gives.
function dsTry() {
  if (S.navPad && S.satnav) { dsVoiceTry(0); return; }
  auInit(); DS.tryT = performance.now() + 1000;   // from the controller, even if the setting was picked with the mouse
  for (let i = 0; i < 5; i++) setTimeout(() => sfx(i < 4 ? 'lock' : 'unlock'), 120 + i * 130);
}
function dsVoiceTry(n) {   // as soon as the voice has loaded
  if (!DS.voice || n > 20) return;
  navLoad(); auInit();
  const c = clipOf('nav', 'recalc', 0);
  if (c) dsVoicePlay(c); else setTimeout(dsVoiceTry, 200, n + 1);
}
// Plays a line of the sat-nav there; false if it cannot, and then the car's own speaker does (navPlay in 15-satnav.js).
function dsVoicePlay(c) {
  const v = DS.voice;
  if (!v || !S.navPad) return false;
  if (v.a.state === 'suspended') v.a.resume();
  const s = v.a.createBufferSource(); s.buffer = c.buf; s.connect(v.g); s.start(v.a.currentTime + 0.05, c.off, c.dur);
  v.endT = v.a.currentTime + 0.05 + c.dur;
  return true;
}
// The small things you hold: the lock you pick, the key, the camera, a gun with nothing in it. While you play with the
// controller they come from it and not from the speakers. sfx asks for each sound; null is the game's own mix.
// The numbers are levels: they set the sounds about 6 to 9 dB under the voice, measured as they leave.
const DS_HAND = { lock: 2.2, unlock: 1.2, key: 1.6, shutter: 1, dry: 0.7, ratchet: 0.9 };
function dsHand(name) {
  const v = DS.voice;
  if (!v || !S.padFx || !DS_HAND[name] || !(IN.pad || performance.now() < DS.tryT) || (name === 'dry' && UI.panel)) return null;   // in a panel that one says you cannot pay
  if (v.a.state !== 'running') { v.a.resume(); return null; }
  v.hand.fx.gain.value = DS_FX * DS_HAND[name];
  return v.hand;
}
// The road under the car, from the controller only, once a frame (stepAudio): tyres on tarmac, a hiss when it is wet, a
// deeper rush off the road and on dirt with stones flying up, a squeal in a slide, water along a boat, the ratchet of the
// handbrake. Kept low, since it lasts, and lower still while the sat-nav speaks.
function dsRoad(live) {
  const sp = DS.voice;
  if (!sp || !AU.noise || (S.padFx < 2 && !sp.road)) return;
  const a = sp.a, t = a.currentTime;
  if (!sp.road) {
    const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), sf = a.createBiquadFilter(), sg = a.createGain();
    n.buffer = AU.noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 0.6; sf.type = 'bandpass'; sf.Q.value = 9; g.gain.value = sg.gain.value = 0;
    n.connect(f); f.connect(g); g.connect(sp.way.fx); n.connect(sf); sf.connect(sg); sg.connect(sp.way.fx); n.start();
    sp.road = { f, g, sf, sg, hb: false, next: 0 };
  }
  const r = sp.road, v = P.veh, on = live && S.padFx > 1 && IN.pad && !!v && !v.wreck && !v.t.pedal && !(v.z > 0) && document.hasFocus();
  if (!on) { r.g.gain.setTargetAtTime(0, t, 0.05); r.sg.gain.setTargetAtTime(0, t, 0.03); r.hb = !!v && v.in.hb; return; }
  const s = Math.abs(v.speed), k = clamp(s / 380, 0, 1), boat = v.t.boat, off = !boat && surfaceAt(v.x, v.y) > 0, dirt = off || (!boat && W.roadAt(v.x, v.y) === RMAP.dirt), low = t < sp.endT ? 0.3 : 1;
  r.f.frequency.setTargetAtTime(boat ? 700 + 500 * k : dirt ? 520 + 380 * k : 1100 + 900 * k + 1500 * G.wet, t, 0.12);
  r.g.gain.setTargetAtTime(low * (s < 12 ? 0 : Math.pow(k, 1.3) * (boat ? 0.05 : dirt ? 0.065 : 0.017 + 0.02 * G.wet)), t, 0.09);
  const slide = !boat && !dirt && v.slip > 110 && s > 60 ? clamp((v.slip - 110) / 320, 0.2, 1) * (1 - 0.7 * G.wet) : 0;
  r.sf.frequency.setTargetAtTime(880 + 260 * slide + 50 * Math.sin(t * 23), t, 0.04); r.sg.gain.setTargetAtTime(low * slide * 0.42, t, slide ? 0.03 : 0.08);
  if (v.in.hb && !r.hb && s > 25 && !boat && !v.t.bike) sfx('ratchet');
  r.hb = v.in.hb;
  if (dirt && s > 45 && t > r.next) {   // a stone against the underside, more of them the faster you go
    r.next = t + (0.05 + Math.random() * 0.3) / (0.35 + 1.4 * k);
    AU.to = sp.way; burst(0.012 + Math.random() * 0.02, low * (0.04 + Math.random() * 0.16) * (0.4 + 0.6 * k), 1700 + Math.random() * 3200, 2.5); AU.to = null;
  }
}

// ---- its panel ----------------------------------------------------------------------------
// Not connected, it says how to connect one, a tab for each system, open at the player's own. From the title screen
// (#btnPs5) and from the pause menu. Connected, it has the settings; on the title there is no game to keep them in yet.
const DS_RULE = 'echo \'KERNEL=="hidraw*", KERNELS=="*054C:0CE6*|*054C:0DF2*", TAG+="uaccess"\' | sudo tee /etc/udev/rules.d/70-dualsense.rules && sudo udevadm control --reload';
const DS_WHY = {
  none: 'No controller was picked. Plug it in and press Connect again.',
  hand: 'The browser wants this from a mouse or a keyboard. Press Connect with one of them.',
  open: '<b>The browser could not open the controller.</b> Another program may be using it. Close Steam and DS4Windows, and press Connect again.',
  linux: '<b>Linux did not let the browser open the controller.</b> Do steps 1 and 2, and press Connect again.',
};
const DS_NAVWHY = { none: 'No speaker found. It needs a USB cable: over Bluetooth the controller has no sound.', no: 'The browser was not allowed to look for the speaker, so the sound stays where it was.', ask: 'The browser wants to be asked again. Choose the speaker once more.' };
const dsOs = () => { const u = navigator.userAgent; return /mac os/i.test(u) ? 'mac' : /linux/i.test(u) && !/android/i.test(u) ? 'linux' : 'win'; };   // a Chromebook (CrOS) connects as Windows does
const dsPhone = () => /android|iphone|ipad/i.test(navigator.userAgent) || (dsOs() === 'mac' && navigator.maxTouchPoints > 1);   // an iPad says it is a Mac
const DS_CABLE = 'Plug the controller in with a USB cable.', DS_PICK = 'Press Connect, and pick the controller in your browser’s list with the mouse.';
const DS_NEEDS = 'You need Chrome, Edge or Opera. Firefox and Safari can only use its basic controls.';
const DS_NAV = 'Its speaker works by cable only, and the browser asks for the microphone.';
const DS_BLUE = 'Bluetooth should work but is untested. [Sony explains how to pair it](https://www.playstation.com/en-us/support/hardware/pair-dualsense-controller-bluetooth/).';
// For each system: the steps, and what to know, a line each. What was tried where is in AGENTS.md: change it here when more has been.
const DS_HELP = {
  win: ['Windows', [DS_CABLE, DS_PICK], [DS_NEEDS, 'If it does not connect, close Steam and DS4Windows and try again.', DS_NAV, DS_BLUE, 'Not tested on Windows yet. It should work.']],
  mac: ['Mac', [DS_CABLE, DS_PICK], [DS_NEEDS, 'No sound from the controller: Sony says its speaker does not work with a Mac.', 'Sony asks for macOS 11.3 or later.', DS_BLUE, 'Not tested on a Mac yet. It should work.']],
  linux: ['Linux', ['<b>First time only:</b> run this in a terminal, so that the browser may open the controller.<pre>{rule}</pre>{copy}', 'Unplug the controller, and plug it in again with a USB cable.', DS_PICK], [DS_NEEDS, 'Chromium from the Snap store may not be able to open it. Google Chrome can.', DS_NAV, DS_BLUE, 'Tested with Chrome on Ubuntu, by cable.']],
};
function openPs5(back) { openPanel('ps5', null, dsOs(), { then: back || null }); }
function ps5Html(pn) {
  if (!DS.dev) {
    if (!DS_HELP[pn.tab]) pn.tab = dsOs();
    const [, steps, know] = DS_HELP[pn.tab], can = dsCan(), note = !can ? '<b>This browser cannot do it.</b> Open the game in Chrome, Edge or Opera on a computer. The buttons and sticks still work here.' : DS_WHY[DS.err];
    return '<nav class="tabs">' + Object.keys(DS_HELP).map(k => '<button data-act="tab" data-arg="' + k + '" class="' + (pn.tab === k ? 'on' : '') + '">' + DS_HELP[k][0] + '</button>').join('') + '</nav><div class="body ps5">'
      + (note ? '<div class="note">' + note + '</div>' : '')
      + '<ol>' + steps.map(t => '<li>' + t.replace('{rule}', esc(DS_RULE)).replace('{copy}', btn('Copy the command', 'ps5copy', '', false, 'small')) + '</li>').join('') + '</ol>'
      + '<p class="label">Good to know</p><ul>' + know.map(t => '<li>' + mdLinks(t) + '</li>').join('') + '</ul></div>'
      + '<footer class="tutnav">' + btn('Back', 'close', '', false, 'ghost') + '<span></span>' + btn(DS.busy ? 'Waiting for the browser…' : 'Connect', 'ps5on', '', DS.busy || !can, 'primary go') + '</footer>';
  }
  if (G.state === 'title') return '<div class="body ps5"><p>The triggers, the lights and the touchpad work from now on. To change them, or to steer by tilting the controller, open PS5 controller in the pause menu.</p><p>Next time the game connects it by itself, if your browser allows it.</p></div><footer class="tutnav">' + btn('Disconnect', 'ps5off', '', false, 'ghost') + '<span></span>' + btn('Done', 'close', '', false, 'primary go') + '</footer>';
  const set = (label, what, ctl) => '<div class="set"><span>' + label + '<small>' + what + '</small></span>' + ctl + '</div>';
  return '<div class="body ps5">'
    + set('Triggers', 'The brake, the gears and guns push back', seg('trig', [['0', 'Off'], ['1', 'Light'], ['2', 'Full']], String(S.trig), 'Triggers'))
    + set('Lights', 'Your car, your health, locks and medals, and the police', onOff('lights', S.lights, 'Lights'))
    + set('Tilt to steer', 'Hold it like a wheel. The left stick still works', onOff('tilt', S.tilt, 'Tilt to steer'))
    + (dsVoiceCan() ? set('Sat-nav voice', 'From the car or from the controller', seg('navout', [['off', 'Off'], ['car', 'Car'], ['pad', 'Controller']], !S.satnav ? 'off' : S.navPad ? 'pad' : 'car', 'Sat-nav voice'))
      + set('Controller sounds', 'Lock clicks, the key and the camera come from its speaker', seg('padfx', [['0', 'Off'], ['1', 'On'], ['2', 'With the road']], String(S.padFx), 'Controller sounds'))
      + (dsWants() ? set('Speaker volume', 'The voice and the sounds from the controller', seg('padvol', levels().slice(1), String(S.padVol), 'Speaker volume')) : '')
      + (dsWants() && DS.voiceErr ? '<div class="note">' + DS_NAVWHY[DS.voiceErr] + '</div>' : '')
      + '<p class="dim">The speaker needs a USB cable, and your browser asks to use the microphone: it has no other way to let a game pick a speaker. The game closes the microphone at once and records nothing.</p>' : '')
    + '<div class="menu">' + btn('Disconnect', 'ps5off', '', false, 'ghost') + '</div></div>';
}
const ps5Head = () => (DS.dev ? head('Controller', 'PS5 controller', 'Connected ' + (DS.bt ? 'over Bluetooth' : 'by USB') + (DS.batt >= 0 ? ' · battery about ' + DS.batt + '%' : '')) : head('Controller', 'Connect a PS5 controller', 'For triggers that push back, its lights, the touchpad and tilting to steer'));
// The button on the title screen: there once a button of a PS5 controller has been pressed (before that a browser keeps
// it from the page), in any browser on a computer, and gone once it is connected. Once a frame (stepPad).
function ps5Button() { const b = $('btnPs5'), on = PAD.ds && !DS.dev && !dsPhone(); if (b.hidden === on) b.hidden = !on; }
