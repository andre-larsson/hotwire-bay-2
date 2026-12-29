'use strict';
// ---------------------------------------------------------------------------
// Controllers: the browser's Gamepad API, read once a frame (stepPad), on the
// street, in the panels and on the title card, and the vibration.
//
// IN.pad is true while the controller is what the player last used, as IN.touch
// is for a touch screen: the hints name its buttons, the cursor is hidden and you
// aim with the right stick. A key, a click or a real move of the mouse takes it
// back (padOff). The street reads the sticks and triggers from IN.pd (made with
// IN in 11-player.js), and the
// buttons as the keys they stand for (IN.hit). In a panel and on the title the
// d-pad or the left stick moves the focus from button to button.
// ---------------------------------------------------------------------------
// The buttons of the browser's standard layout by where they are: S, E, W and N are the four under the right thumb.
const PB_AT = { S: 0, E: 1, W: 2, N: 3, L1: 4, R1: 5, L2: 6, R2: 7, map: 8, menu: 9, L3: 10, R3: 11, up: 12, down: 13, left: 14, right: 15, pad: 17 };
const PB_NAMES = {
  ps: { S: '✕', E: '○', W: '□', N: '△', L1: 'L1', R1: 'R1', L2: 'L2', R2: 'R2', L3: 'L3', R3: 'R3', map: 'Create', menu: 'Options' },
  ps4: { S: '✕', E: '○', W: '□', N: '△', L1: 'L1', R1: 'R1', L2: 'L2', R2: 'R2', L3: 'L3', R3: 'R3', map: 'Share', menu: 'Options' },
  xbox: { S: 'A', E: 'B', W: 'X', N: 'Y', L1: 'LB', R1: 'RB', L2: 'LT', R2: 'RT', L3: 'LS', R3: 'RS', map: 'View', menu: 'Menu' },
  nin: { S: 'B', E: 'A', W: 'Y', N: 'X', L1: 'L', R1: 'R', L2: 'ZL', R2: 'ZR', L3: 'LS', R3: 'RS', map: '−', menu: '+' },
};
const padKind = id => /dualshock|05c4|09cc|0ba0/i.test(id) ? 'ps4' : /054c|sony|dualsense|playstation/i.test(id) ? 'ps' : /057e|nintendo|joy-con/i.test(id) ? 'nin' : 'xbox';
// i: the controller in use (its index); was: its buttons a frame ago; t: when it was last touched; dir, rep: the
// direction held in a panel and when it repeats; panel, panelT: the open panel and since when; foc: the focused
// button, to find it again when the panel is drawn afresh; map: the pointer on the big map; ds: it is a PS5 controller.
const PAD = { i: -1, gp: null, kind: 'ps', was: [], t: -1e9, seen: false, hap: false, dir: '', rep: 0, opened: false, panel: null, panelT: 0, foc: null, map: { on: false, x: 0, y: 0 }, fireHeld: false, inCar: false, odd: -1e9, hint: '', off: false, ds: false };
// The name of a button on the controller in the player's hands, and a line of help for what they play with.
// The name stands between two marks that nobody sees, and pbHtml draws the button there (setTxt, toast, renderPanel).
const PB_MARK = '\u2060', PB_WORDS = { ls: 'Left stick', rs: 'Right stick', lr: 'D-pad left, right', ud: 'D-pad up, down' };
const pb = k => PB_MARK + (PB_WORDS[k] || PB_NAMES[PAD.kind][k]) + PB_MARK;
const sayFor = (touch, keys, pad) => (IN.pad ? pad : IN.touch ? touch : keys);

// ---- the buttons as pictures -------------------------------------------------------
// Drawn here and not taken from a font: the shapes of a PlayStation pad are thin in some system fonts and missing in
// others. A dark cap with a pale edge, so that it shows on the pale cards and on the dark ones. By name: the classes
// of the cap, the drawing, and whether the name is written on it too. The name is always there for a screen reader.
const pbSvg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>', PB_CROSS = '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', PB_LINES = pbSvg('<path d="M4 6.5h16M4 12h16M4 17.5h16"/>');
const PB_ART = {
  '△': ['pb-disc pb-green', pbSvg('<path d="M12 4.6 20 18.4H4z"/>')], '○': ['pb-disc pb-red', pbSvg('<circle cx="12" cy="12" r="7.6"/>')],
  '✕': ['pb-disc pb-blue', pbSvg('<path d="M5.4 5.4 18.6 18.6M18.6 5.4 5.4 18.6"/>')], '□': ['pb-disc pb-pink', pbSvg('<path d="M5.2 5.2h13.6v13.6H5.2z"/>')],
  'Left stick': ['pb-disc pb-stick', 'L', 'after'], 'Right stick': ['pb-disc pb-stick', 'R', 'after'],
  'D-pad left, right': ['pb-disc', pbSvg(PB_CROSS + '<path class="on" d="M3.6 9.6h4.8v4.8H3.6zM15.6 9.6h4.8v4.8h-4.8z"/>'), 'after'], 'D-pad up, down': ['pb-disc', pbSvg(PB_CROSS + '<path class="on" d="M9.6 3.6h4.8v4.8H9.6zM9.6 15.6h4.8v4.8H9.6z"/>'), 'after'],
  Create: ['', pbSvg('<path d="M12 4v7M5 7l4 6M19 7l-4 6"/>'), 'on'], Menu: ['', PB_LINES, 'on'], View: ['', pbSvg('<path d="M4 4h11v11H4zM9 18.5V20h11V9h-1.5"/>'), 'on'],
};
const PB_XBOX = { A: 'green', B: 'red', X: 'blue', Y: 'yellow' };
function pbCap(n) {
  const a = n === 'Options' && PAD.kind === 'ps' ? ['', PB_LINES, 'on'] : PB_ART[n], cap = (cls, inside) => '<x-btn class="pb' + (cls ? ' ' + cls : '') + '">' + inside + '</x-btn>';
  if (!a) return cap(/^[ABXY+−]$/.test(n) ? 'pb-disc' + (PAD.kind === 'xbox' ? ' pb-' + PB_XBOX[n] : '') : /^(L2|R2|LT|RT|ZL|ZR)$/.test(n) ? 'pb-trig' : /^(L1|R1|LB|RB|L|R)$/.test(n) ? 'pb-bump' : /^(L3|R3|LS|RS)$/.test(n) ? 'pb-press' : '', n);
  return a[2] === 'after' ? cap(a[0], a[1].length > 1 ? a[1] : '<b aria-hidden="true">' + a[1] + '</b>') + '<x-btn class="pbw"> ' + n + '</x-btn>' : cap(a[0], a[1] + (a[2] ? n : '<i>' + n + '</i>'));
}
const PB_RE = new RegExp(PB_MARK + '([^' + PB_MARK + ']+)' + PB_MARK, 'g');
const pbHtml = h => h.replace(PB_RE, (_, n) => pbCap(n));
// Text into an element, with the buttons it names drawn.
function pbText(el, v) { if (typeof v === 'string' && v.includes(PB_MARK)) el.innerHTML = pbHtml(esc(v)); else el.textContent = v; }

const PAD_DEAD = 0.17, PAD_REP0 = 380, PAD_REP = 125, PAD_GUARD = 250;
const padBusy = () => IN.pad && performance.now() - PAD.t < 600;
function padOn() {
  if (IN.pad) return;
  IN.pad = true; IN.k = {}; IN.mdown = false;
  if (IN.touch) { IN.touch = false; setTouchUI(false); }
  document.body.classList.add('pad');
  padRedraw();
}
function padOff(later) {
  if (!IN.pad) return;
  IN.pad = false; padRest(); rumbleStop(); PAD.map.on = false;
  document.body.classList.remove('pad');
  if (later === true) setTimeout(padRedraw, 350); else padRedraw();   // after a tap: drawn at once, the button would be gone from under the finger
}
function padRest() { const d = IN.pd; for (const k in d) d[k] = typeof d[k] === 'number' ? 0 : false; }
// A panel that names controls is drawn again when the player changes over.
function padRedraw() {
  const pn = UI.panel;
  if (!pn || !(['intro', 'step', 'tutorial'].includes(pn.kind) || (pn.kind === 'status' && ['map', 'cards', 'help'].includes(pn.tab)))) return;
  if (pn.kind === 'step') { if (pn.c.end) pn.c = introEnd(); else if (G.quest && G.quest.type === 'intro') pn.c = introCard(G.quest, pn.c.s); }
  renderPanel(); focusPanel();
}
function bindPad() {
  // The mouse has to mean it: a thumb on a DualSense's touchpad moves the cursor on some systems, and so does a knock on the table.
  let moved = 0, at = 0;
  addEventListener('mousemove', e => {
    if (!IN.pad || padBusy()) { moved = 0; return; }
    const now = performance.now(); if (now - at > 400) moved = 0;
    at = now; moved += Math.abs(e.movementX) + Math.abs(e.movementY); if (moved > 24) { moved = 0; padOff(); }
  }, true);
  addEventListener('keydown', () => padOff(), true);
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || !padBusy()) padOff(true); }, true);
  // Where a press on a controller may not start the sound (Firefox), the first key or click does.
  for (const ev of ['keydown', 'pointerup']) addEventListener(ev, () => { if (AU.ctx && AU.ctx.state === 'suspended') auInit(); }, true);
}

// ---- reading it -----------------------------------------------------------------
// Which controller: the one a button was last pressed on. Not one whose sticks merely move: on Linux the motion
// sensors of a DualSense are a joystick device of their own, with the controller's ids and gravity on its axes, and a
// browser that listed it would give it the same layout, its sticks held over. (Chrome 159 does not list it.) It has no
// buttons, and its triggers would not count either: they are axes.
const padDown = b => !!b && (b.pressed || b.value > 0.5);
const padPressed = gp => gp.buttons.some((b, i) => i !== 6 && i !== 7 && padDown(b));
// The browser's standard layout, or one that can be read as it. Chrome on Linux knows a controller by its maker and
// model, and leaves one it has not heard of as it comes (an 8BitDo Ultimate 2C, say). Most of those run on the driver
// of the Xbox controllers, which always gives the same eleven buttons and eight axes, with the triggers and the d-pad
// among the axes. A trigger counts once it has been seen at rest (-1): an axis nobody has touched may read 0, half way.
const PAD_XPAD = [0, 1, 2, 3, 4, 5, -1, -1, 6, 7, 9, 10, -1, -1, -1, -1, 8], _rest = {};
function padLayout(gp) {
  if (gp.mapping === 'standard') return gp;
  if (gp.buttons.length !== 11 || gp.axes.length !== 8) return null;
  const a = gp.axes, on = v => ({ pressed: v > 0.5, value: v });
  const trig = i => { const k = gp.index + ':' + i; if (a[i] < -0.9) _rest[k] = gp.id; return on(_rest[k] === gp.id ? (a[i] + 1) / 2 : 0); };
  const buttons = PAD_XPAD.map(i => (i < 0 ? null : gp.buttons[i]));
  buttons[6] = trig(2); buttons[7] = trig(5);
  buttons[12] = on(-a[7]); buttons[13] = on(a[7]); buttons[14] = on(-a[6]); buttons[15] = on(a[6]);
  return { index: gp.index, id: gp.id, connected: true, axes: [a[0], a[1], a[3], a[4]], buttons, vibrationActuator: gp.vibrationActuator, hapticActuators: gp.hapticActuators };
}
function padFind() {
  let list = [];
  if (!PAD.off && navigator.getGamepads) try { list = navigator.getGamepads(); } catch (e) { PAD.off = true; }   // a page that may not use controllers
  let cur = null, other = null;
  // a PS5 controller that is connected (11-ps5.js) is read there, and its place among the browser's passes over to that and back
  const ds = dsPad();
  if (ds) { if (PAD.i >= 0 && PAD.i !== ds.index && PAD.ds) { PAD.i = ds.index; PAD.hap = true; } if (PAD.i === ds.index) cur = ds; else if (padPressed(ds)) other = ds; }
  for (const raw of list) {
    if (!raw || !raw.connected || /motion sensors/i.test(raw.id)) continue;
    const five = /dualsense|0ce6|0df2/i.test(raw.id);
    if (five && ds) continue;
    if (five && PAD.i === DS_INDEX) PAD.i = raw.index;
    const gp = padLayout(raw);
    if (!gp) { if (padPressed(raw)) PAD.odd = performance.now(); continue; }   // a layout the browser does not know: any button could be anything
    if (gp.index === PAD.i) cur = gp; else if (padPressed(gp)) other = gp;
  }
  if (other && !(cur && (padPressed(cur) || padBusy()))) {
    cur = other; PAD.i = cur.index; PAD.kind = padKind(cur.id); PAD.was = []; PAD.seen = true; PAD.ds = /dualsense|0ce6|0df2/i.test(cur.id);
    PAD.hap = !!(cur === ds || cur.vibrationActuator || (cur.hapticActuators && cur.hapticActuators.length));
  }
  if (!cur && PAD.i >= 0) {   // unplugged, or its battery is flat: the game waits
    PAD.i = -1; PAD.gp = null;
    if (IN.pad) { padOff(); if (G.state === 'play' && !UI.panel && !P.dead) { openPanel('pause'); toast('The controller has gone. Connect it again, or carry on with the keyboard.', true); } }
  }
  return cur;
}
// A stick, with its dead zone taken out: x, y and how far it is pushed, 0 to 1.
const _pst = { x: 0, y: 0, m: 0 };
function padStick(gp, i) {
  const x = gp.axes[i] || 0, y = gp.axes[i + 1] || 0, m = Math.hypot(x, y), k = m > PAD_DEAD ? Math.min(1, (m - PAD_DEAD) / (0.96 - PAD_DEAD)) : 0;
  _pst.m = k; _pst.x = k ? x / m * k : 0; _pst.y = k ? y / m * k : 0;
  return _pst;
}
function stepPad() {
  const now = performance.now(), gp = PAD.gp = padFind(), d = IN.pd;
  if (G.state === 'title') ps5Button();
  if (UI.panel !== PAD.panel) { PAD.panel = UI.panel; PAD.panelT = now; PAD.opened = true; PAD.foc = null; PAD.map.on = false; }   // a direction held as a panel opens does nothing in it until it is let go
  if (!gp || !document.hasFocus()) { padRest(); PAD.was = gp ? gp.buttons.map(padDown) : []; stepRumble(now); padHint(now); return; }
  const down = i => padDown(gp.buttons[i]), val = i => (gp.buttons[i] ? Math.max(gp.buttons[i].value, gp.buttons[i].pressed && !gp.buttons[i].value ? 1 : 0) : 0);
  const hit = {}; let any = false;
  for (const k in PB_AT) { const i = PB_AT[k], on = down(i); if (on && !PAD.was[i]) hit[k] = any = true; }
  PAD.was = gp.buttons.map(padDown);
  const l = padStick(gp, 0), lx = l.x, ly = l.y, lm = l.m, r = padStick(gp, 2), rx = r.x, ry = r.y, rm = r.m;
  let fresh = false;
  if (any || lm > 0.3 || rm > 0.3 || val(6) > 0.3 || val(7) > 0.3) { PAD.t = now; fresh = !IN.pad; padOn(); }
  if (any) padSound(hit);
  const menu = !!UI.panel || G.state === 'title';
  if (dsTouch(menu)) PAD.t = now;
  if (!IN.pad || menu || G.state !== 'play') {
    padRest();
    if (IN.pad && menu) padMenu(now, hit, any, fresh, lx, ly, rx, ry, down);
  } else {
    d.x = lx; d.y = ly; d.m = lm; d.rx = rx; d.ry = ry; d.rm = rm;
    d.steer = lm || !dsSteers() ? Math.sign(lx) * Math.pow(Math.abs(lx), 1.4) : dsTilt();   // gentle round the middle
    d.thr = val(7) > 0.05 ? val(7) : 0; d.brk = val(6) > 0.05 ? val(6) : 0;
    d.hb = down(5); d.nos = d.sprint = down(0); d.zoom = (down(12) ? 1 : 0) - (down(13) ? 1 : 0);
    // R2 is the throttle in a car and the trigger on foot: held as you get out, it does nothing until it is let go
    if (PAD.inCar && !P.veh && d.thr) PAD.fireHeld = true;
    PAD.inCar = !!P.veh; if (!d.thr) PAD.fireHeld = false;
    d.fire = down(4) || (!P.veh && !PAD.fireHeld && d.thr > (dsBites() ? 0.45 : 0.35));
    const h = IN.hit, v = P.veh;
    if (hit.N) h.tb_act = true;
    if (hit.E) h.KeyQ = true;
    if (hit.W) h[v && !placeHere() && !photoSpot() ? 'KeyX' : 'KeyF'] = true;   // the place or the picture where there is one, else in a car the key
    if (hit.L3 && v) h.KeyH = true;
    if (hit.left || hit.right) padSide(hit.right ? 1 : -1);
    if (hit.menu) { padRest(); openPanel('pause'); }
    else if (hit.map || hit.pad) { padRest(); openPanel('status', null, 'map'); }
  }
  stepRumble(now); stepPs5(now); padHint(now);
}
function padSide(s) { if (P.veh) nextStation(false, s); else if (!P.dead) cycleWeapon(s); }
// A press may let the sound start, as a click does: Chrome counts it, other browsers may not.
function padSound(hit) {
  const f = document.activeElement;
  if (G.state === 'title') { if (!(hit.S && f && f.id === 'trPlay')) trWake({ target: f }); }   // the power knob does it itself
  else if (AU.ctx && AU.ctx.state === 'suspended' && navigator.userActivation && navigator.userActivation.isActive) auInit();
}

// ---- in the panels and on the title card -------------------------------------------
const padRoot = () => (UI.panel ? $('panel') : $('title'));
const padStops = root => [...root.querySelectorAll('button, a[href], summary')].filter(e => !e.disabled && e.getClientRects().length);
const padScroller = root => (root.id === 'title' ? root : root.querySelector('.body, .stepin'));
function padFocus(el) {
  if (!el) return;
  el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  padKeep(el);
}
function padKeep(el) { const r = el.getBoundingClientRect(); PAD.foc = { act: el.dataset.act, arg: el.dataset.arg, id: el.id, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
// The button in focus. If the panel was drawn again under it, the same button in the new one, or the nearest.
function padFocused(root) {
  const el = document.activeElement;
  if (el && el !== root && root.contains(el) && !el.disabled && el.tagName !== 'INPUT' && el.getClientRects().length) return el;
  const list = padStops(root), f = PAD.foc;
  let to = null;
  if (f) {
    to = list.find(e => (f.act ? e.dataset.act === f.act && e.dataset.arg === f.arg : !!f.id && e.id === f.id));
    if (!to) { let bd = Infinity; for (const e of list) { const r = e.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - f.x, r.top + r.height / 2 - f.y); if (d < bd) { bd = d; to = e; } } }
  }
  if (!to) to = root.id === 'title' ? list.find(e => e.id === 'btnContinue') || $('btnNew') : root.querySelector('.go:not(:disabled)') || list.find(e => !e.classList.contains('x')) || list[0];
  padFocus(to);
  return to || null;
}
function padScroll(sc, by) { if (!sc) return false; const y = sc.scrollTop; sc.scrollTop += by; return sc.scrollTop !== y; }
// Up, down, left or right from the button in focus: the nearest one that way, with a little off to the side
// counting for a lot. A panel that has more to read that way scrolls before the focus leaves it.
function padMove(root, dir) {
  const cur = padFocused(root), sc = padScroller(root), vert = dir === 'up' || dir === 'down', sg = dir === 'up' || dir === 'left' ? -1 : 1, pn = UI.panel;
  if (!cur || (vert && pn && (pn.kind === 'changelog' || pn.kind === 'credits'))) { padScroll(sc, sg * 90); return; }   // these two are for reading, as with the arrow keys
  const r = cur.getBoundingClientRect(), list = padStops(root), b = sc && sc !== root ? sc.getBoundingClientRect() : null, inner = b && sc.contains(cur);
  let best = null, bs = Infinity;
  for (const e of list) {
    if (e === cur) continue;
    let q = e.getBoundingClientRect(), clip = 0;
    if (b && !inner && sc.contains(e)) {   // from the header or the footer, one that is scrolled out of sight counts as lying at the edge it is behind
      const low = q.bottom - b.bottom, high = b.top - q.top; clip = Math.max(0, low, high);
      if (clip) q = new DOMRect(q.x, q.y + (low > 0 ? -low : high), q.width, q.height);
    }
    const main = vert ? (sg > 0 ? q.top - r.bottom : r.top - q.bottom) : sg > 0 ? q.left - r.right : r.left - q.right;
    const ahead = vert ? (q.top + q.height / 2 - r.top - r.height / 2) * sg : (q.left + q.width / 2 - r.left - r.width / 2) * sg;
    if (ahead < 3 || main < -8) continue;
    const gap = vert ? Math.max(0, q.left - r.right, r.left - q.right) : Math.max(0, q.top - r.bottom, r.top - q.bottom);
    const off = vert ? Math.abs(q.left + q.width / 2 - r.left - r.width / 2) : Math.abs(q.top + q.height / 2 - r.top - r.height / 2);
    const s = Math.max(0, main) + clip + gap * (vert ? 1.6 : 4) + (!vert && gap > 0 ? 120 : 0) + off * 0.12;   // sideways, the row you are in comes first
    if (s < bs) { bs = s; best = e; }
  }
  if (vert && b) {
    const more = sg > 0 ? sc.scrollTop + sc.clientHeight < sc.scrollHeight - 1 : sc.scrollTop > 0;
    const inside = best && sc.contains(best), q = inside && best.getBoundingClientRect(), far = inside && (sg > 0 ? q.top - b.bottom : b.top - q.bottom) > b.height * 0.5;
    const from = inner || (sg > 0 ? r.top < b.top : r.top >= b.bottom - 1) || !list.some(e => sc.contains(e));
    if (more && from && (!inside || far)) { padScroll(sc, sg * 90); return; }
  }
  padFocus(best);
}
// Back, as Escape does (the two share it: bindUI in 14-ui.js). The opening card stays: it goes away with an answer.
function panelBack() {
  const pn = UI.panel;
  if (!pn) { if (G.state === 'play') openPanel('pause'); }
  else if (pn.kind === 'step') panelAct('stepok');
  else if (pn.kind !== 'intro' && !cardYoung()) closePanel();
}
function padMenu(now, hit, any, fresh, lx, ly, rx, ry, down) {
  const root = padRoot(), pn = UI.panel, m = PAD.map;
  // the way held, on the d-pad or the left stick: once, then again and again
  const dir = down(12) ? 'up' : down(13) ? 'down' : down(14) ? 'left' : down(15) ? 'right' : Math.max(Math.abs(lx), Math.abs(ly)) < 0.5 ? '' : Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 'right' : 'left') : ly > 0 ? 'down' : 'up';
  let go = '';
  if (PAD.opened) { PAD.opened = false; PAD.dir = dir; PAD.rep = Infinity; }
  if (dir !== PAD.dir) { PAD.dir = dir; if (dir) go = dir; PAD.rep = now + PAD_REP0; } else if (dir && now > PAD.rep) { go = dir; PAD.rep = now + PAD_REP; }
  if (fresh) { padFocused(root); return; }          // the press that brings the controller out only shows where you are
  if (pn && pn.kind === 'brief') { if (any) briefSkip(); return; }
  const cur = m.on ? null : padFocused(root), young = pn && now - PAD.panelT < PAD_GUARD;   // a press meant for the street does not answer a panel that has just opened
  const big = pn && pn.kind === 'status' && pn.tab === 'map' ? $('bigmap') : null;
  if (Math.hypot(rx, ry) > 0) { if (big) padPointer(big, rx, ry); else padScroll(padScroller(root), ry * Math.abs(ry) * 22); }
  if (go) { if (m.on) { m.on = false; padPointer(big, 0, 0); padFocused(root); } else padMove(root, go); return; }
  if (young || !any) return;
  if (hit.S || (hit.pad && m.on)) { if (m.on && big) { const r = big.getBoundingClientRect(); big.onclick({ clientX: r.left + m.x, clientY: r.top + m.y }); } else if (cur) { padKeep(cur); cur.click(); } }
  else if (hit.E || hit.menu) { if (pn) panelBack(); }
  else if ((hit.map || hit.pad) && pn && pn.kind === 'status') closePanel();
  else if ((hit.L1 || hit.R1) && pn) {
    const s = hit.R1 ? 1 : -1;
    if (root.querySelector('.tabs')) { const tabs = [...root.querySelectorAll('.tabs button')], i = tabs.findIndex(b => b.classList.contains('on')); m.on = false; tabs[(i + s + tabs.length) % tabs.length].click(); padFocus(root.querySelector('.tabs .on')); }
    else if (pn.kind === 'tutorial') { const b = root.querySelector(s > 0 ? '.go[data-act="tpage"]' : '[data-act="tpage"]:not(.go)'); if (b) b.click(); }   // turns pages, never skips or finishes the guide
  }
}
// The pointer on the big map: the right stick moves it, from where you are, and the bottom button sets a waypoint
// under it (drawBigMap in 14-ui.js, which keeps the way from the county to its canvas in UI.mapT).
// From the touchpad of a PS5 controller rx and ry are a way moved, and `by` the pixels to a step of it.
function padPointer(big, rx, ry, by) {
  let el = $('mapPtr');
  const m = PAD.map;
  if (!big || !(rx || ry)) { if (el) el.hidden = !m.on; return; }
  const w = big.clientWidth, h = big.clientHeight, T0 = UI.mapT;
  if (!m.on) { m.on = true; m.x = clamp((P.x - T0.ox) * T0.m, 0, w); m.y = clamp((P.y - T0.oy) * T0.m, 0, h); if (document.activeElement) document.activeElement.blur(); }
  if (!el) { el = document.createElement('i'); el.id = 'mapPtr'; el.setAttribute('aria-hidden', 'true'); big.parentElement.appendChild(el); }
  const v = by || w * 0.011, k = by ? 1 : Math.hypot(rx, ry), y = m.y + ry * k * v;
  m.x = clamp(m.x + rx * k * v, 0, w); m.y = clamp(y, 0, h);
  if (y !== m.y) padScroll(padScroller($('panel')), y - m.y);   // past its edge the panel scrolls
  el.hidden = false; el.style.left = big.offsetLeft + m.x + 'px'; el.style.top = big.offsetTop + m.y + 'px';
  big.scrollIntoView({ block: 'nearest' });
}
// The strip at the foot of the screen: what the buttons do in a panel (a column in the margin beside it) or on the
// title (between its cards), or why a controller does nothing. The first two only where there is room (style.css).
function padHint(now) {
  const pn = UI.panel, odd = now - PAD.odd < 6000 && PAD.i < 0;
  let t = '', at = pn ? 'side' : 'mid';
  if (odd) at = '', t = '<span>This browser does not know the layout of your controller. Chrome or Edge may.</span>';
  else if (IN.pad && (pn || G.state === 'title') && !(pn && pn.kind === 'brief')) {
    const h = (k, what) => '<span>' + k + '<b>' + what + '</b></span>';
    t = h(pb('S'), PAD.map.on ? 'Waypoint' : 'Choose') + (pn && pn.kind !== 'intro' ? h(pb('E'), pn.kind === 'step' ? 'Got it' : 'Back') : '')
      + (pn && (pn.kind === 'status' || (pn.kind === 'ps5' && !DS.dev)) ? h(pb('L1') + pb('R1'), 'Tabs') : pn && pn.kind === 'tutorial' ? h(pb('L1') + pb('R1'), 'Pages') : '')
      + (pn && pn.kind === 'status' && pn.tab === 'map' ? h(pb('rs'), 'Pointer') : '');
  }
  t = pbHtml(t);
  if (t !== PAD.hint) { PAD.hint = t; const el = $('padHint'); el.innerHTML = t; el.className = at; el.hidden = !t; }
}

// ---- what the buttons do, for the Controls tab and the guide ----------------------------
const padKeys = () => [[pb('ls'), 'Walk or swim. In a car or boat: steer'], [pb('R2') + ' ' + pb('L2'), 'Throttle, and brake and reverse. On foot ' + pb('R2') + ' punches or fires'], [pb('rs'), 'Aim. Left alone, you aim at whoever is after you'],
  [pb('N'), 'Get in or out of a car. Tap it fast to pick the lock of a parked one'], [pb('S'), 'Hold it to sprint on foot. Nitro in a car that has it. Pedal hard on a bicycle'],
  [pb('W'), 'Talk, shop, go in, answer a payphone, take a picture: whatever the place is, on foot or in a car. Anywhere else in a car it is the key: once for the ignition and the radio, again for the engine. Standing still it switches the engine off'],
  [pb('E'), 'Switch weapon'], [pb('R1'), 'Handbrake'], [pb('L1'), 'Fire. From a car or boat too, with a pistol or SMG'], [pb('lr'), 'Radio station in a car, weapon on foot'], [pb('ud'), 'Zoom the camera in and out'], [pb('L3'), 'Press the left stick in: horn, or the bell on a bicycle'],
  ...(DS.dev ? [['Touchpad', 'Swipe it to the side for the radio station in a car, or your weapon on foot. Press it for the map. There it moves the pointer, and a press sets a waypoint']] : []),
  ...(DS.dev && S.tilt ? [['Tilt', 'Tilt the controller like a wheel to steer']] : []),
  [pb('map'), 'Map and status' + (PAD.kind.startsWith('ps') && !DS.dev ? '. On some computers a press on the touchpad opens it too' : '')], [pb('menu'), 'Pause']];

// ---- aiming -----------------------------------------------------------------------
// The way the right stick points, pulled onto somebody after you who stands close to that line. Null with the stick left alone.
function padAim() {
  const d = IN.pd;
  if (!(d.rm > 0.25)) return null;
  const a = Math.atan2(d.ry, d.rx);
  let best = a, bd = 0.2;
  for (const p of G.peds) {
    if (p.dead || !isThreat(p) || dist(P.x, P.y, p.x, p.y) > 460) continue;
    const to = Math.atan2(p.y - P.y, p.x - P.x), o = Math.abs(angDiff(a, to));
    if (o < bd && losClear(P.x, P.y, p.x, p.y)) { bd = o; best = to; }
  }
  return best;
}
// With a gun in the hand, a small ring shows where the right stick points: there is no cursor to do it.
function drawPadAim(c) {
  const w = WEAPONS[P.weapon];
  if (!IN.pad || w.melee || P.dead || P.swim || !(IN.pd.rm > 0.25) || (P.veh && !SEAT_GUNS.includes(P.weapon))) return;
  const a = padAim(), r = Math.min(w.range * 0.6, 190), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
  c.lineWidth = 5; c.strokeStyle = INK + 'c0'; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.stroke();
  c.lineWidth = 2.4; c.strokeStyle = ROUTE; c.stroke();
}

// ---- vibration ---------------------------------------------------------------------
// Two motors: a strong, slow one and a weak, fast one. rumble() adds a jolt that dies away over `ms`, from the
// places where things happen (a shot, a crash, a tick of the lock), and what goes on for as long as it lasts is
// worked out here from the car: the starter, the brakes, the road, rough ground, a slide, nitro. The shake of the camera (G.shake) is
// the strong motor, so whatever shakes the screen is felt. The strongest of them all is sent every RUM_EVERY ms,
// each time for a little longer than that, so it stops by itself if the frames do. `ui`: also felt behind a panel.
const RUM = { list: [], sent: 0, on: false, s: 0, w: 0 }, RUM_EVERY = 50, RUM_K = [0, 0.5, 1], RUM_JOINT = 330;
function rumble(strong, weak, ms, ui) {
  if (!IN.pad || !PAD.hap || !S.rumble) return;
  if (RUM.list.length > 12) RUM.list.shift();
  RUM.list.push({ s: strong, w: weak, ms, t0: performance.now(), ui: !!ui }); RUM.sent = 0;
}
function rumbleNow(now) {
  const live = G.state === 'play' && !G.paused;
  let s = 0, w = 0;
  RUM.list = RUM.list.filter(p => now - p.t0 < p.ms);
  for (const p of RUM.list) if (live || p.ui) { const k = Math.min(1, 1.5 * (1 - (now - p.t0) / p.ms)); s = Math.max(s, p.s * k); w = Math.max(w, p.w * k); }
  if (live && !P.dead) {
    s = Math.max(s, clamp((G.shake - 2) / 9, 0, 1)); w = Math.max(w, clamp((G.shake - 2) / 14, 0, 0.7));
    const v = P.veh;
    if (v && !v.wreck && !(v.z > 0)) {
      const sp = Math.abs(v.speed), boat = v.t.boat;
      // Braking hard: the pulse of the brakes, ten times a second, while there is speed to lose. Fast on a good road: a faint
      // tick at every joint in it, RUM_JOINT px apart, so they come quicker the faster you go (the user asked for both,
      // and for no more than a little of them).
      const brk = -v.in.thr;
      if (!boat && !v.t.pedal && brk > 0.6 && v.speed > 90 && Math.floor(now / 50) % 2) { const k = clamp((v.speed - 90) / 260, 0.25, 1) * brk; w = Math.max(w, 0.1 + 0.16 * k); s = Math.max(s, 0.1 * k); }
      if (!boat && !v.t.pedal && sp > 210 && surfaceAt(v.x, v.y) === 0 && W.roadAt(v.x, v.y) !== RMAP.dirt && S.stats.dist % RUM_JOINT < sp * 0.055) w = Math.max(w, 0.07 + 0.05 * clamp((sp - 210) / 250, 0, 1));
      if (v.eng === 2) { const q = 0.5 + 0.5 * Math.sin(now * 0.055); s = Math.max(s, 0.1 + 0.16 * q); w = Math.max(w, 0.16 + 0.18 * q); }   // turning over
      if (v.boost) w = Math.max(w, 0.3);
      if (!boat && surfaceAt(v.x, v.y) > 0 && sp > 40) { const k = clamp((sp - 40) / 320, 0, 1), q = 0.65 + 0.35 * Math.sin(now * 0.021) * Math.sin(now * 0.0137 + 1); s = Math.max(s, 0.16 * k * q); w = Math.max(w, (0.07 + 0.2 * k) * q); }   // rough ground
      if (v.slip > (boat ? 150 : 95) && sp > 60) w = Math.max(w, clamp(v.slip / 700, 0.12, 0.36));   // sliding
    }
  }
  const k = RUM_K[S.rumble] == null ? 1 : RUM_K[S.rumble];
  RUM.s = clamp(s * k, 0, 1); RUM.w = clamp(w * k, 0, 1);
}
function stepRumble(now) {
  if (!IN.pad || !PAD.hap || !PAD.gp || !document.hasFocus()) { rumbleStop(); return; }
  if (now - RUM.sent < RUM_EVERY) return;
  rumbleNow(now);
  if (RUM.s < 0.02 && RUM.w < 0.02) { rumbleStop(); return; }
  RUM.sent = now; RUM.on = true;
  if (dsUsed()) { dsRumble(RUM.s, RUM.w); return; }   // connected: with the rest of what it is sent
  const a = PAD.gp.vibrationActuator, b = PAD.gp.hapticActuators && PAD.gp.hapticActuators[0], done = p => { if (p && p.catch) p.catch(() => {}); };
  try {
    if (a && a.playEffect) done(a.playEffect('dual-rumble', { startDelay: 0, duration: 140, strongMagnitude: RUM.s, weakMagnitude: RUM.w }));
    else if (b && b.pulse) done(b.pulse(Math.max(RUM.s, RUM.w * 0.7), 140));   // Firefox: one level for both
  } catch (e) { PAD.hap = false; }
}
function rumbleStop() {
  if (!RUM.on) return;
  RUM.on = false; RUM.s = RUM.w = 0; dsRumble(0, 0);
  const a = PAD.gp && PAD.gp.vibrationActuator;
  try { if (a && a.reset) { const p = a.reset(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* it stops by itself */ }
}
