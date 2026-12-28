'use strict';
// ---------------------------------------------------------------------------
// The police: heat, what each of them can see, the car they are looking for,
// the search when they lose you, and the roadblocks round it. The helicopter
// (stepHeli) and the driving itself (chaseDrive) are in 09-ai.js.
//
// They know only what they have seen. While somebody sees you (G.heat.seen) all
// of them know where you are, by radio. When nobody does, all they have is
// where and in what they saw you last (lastX, lastY, desc), and they search a
// circle round that place. Nothing here may read P.x or P.y to decide where the
// police go while they do not see you: only what an eye takes in (eyeOn), and
// what stays off the screen when it appears (onScreen, viewR). The user found
// losing them a matter of luck (2026-12-28): officers on foot walked straight to
// you, seen or not, and new cars came from a ring round you.
// ---------------------------------------------------------------------------

// ---- eyes ------------------------------------------------------------------
// How far each kind sees ahead (r), how wide to either side (a, radians), and how far all round (near).
const EYES = { car: { r: 520, a: 0.6, near: 130 }, foot: { r: 430, a: 0.75, near: 90 }, boat: { r: 500, a: 0.75, near: 150 } };
const HELI_R = 520;
// What cuts that down: a car they are not looking for, on foot when they look for a car, under trees or a bridge.
const OTHER_CAR = 0.4, OUT_OF_CAR = 0.7, COVER = 0.35;
const EYE_NEAR = 0.3, EYE_FAR = 1.4;   // the seconds it takes to be sure of you, close by and at the end of the wedge
const EYE_FADE = 1.2, HOLD_T = 0.7;    // the seconds until a look is forgotten, and that a chase holds after the last look
const CHECK = [1, 0.65, 0.5, 0.4, 0.35, 0.35];   // by heat: how sure one of them must be to come and look (checkOut)
const WAIT = [0, 12, 17, 20, 22, 25];   // by heat: the seconds out of sight until the lights go out
const HOME_IN = 1, SLIP_OUT = 1.6;     // how fast the lights fade inside the circle they search, and outside it

const eyesOf = u => (u.t && u.t.len ? (u.t.boat ? EYES.boat : EYES.car) : EYES.foot);
const lookOf = u => (u.ai && u.ai.block > 0 && u.ai.look != null ? u.ai.look : u.a);   // a roadblock stands across the road and looks along it
// Everybody who can see you: patrol cars with their crew in, traffic patrols too, harbour patrol boats, officers.
function eachEye(fn) {
  for (const v of G.vehicles) if (v.npc && !v.wreck && !v.gone && isCop(v) && !(v.ai && v.ai.deployed)) fn(v);
  for (const p of G.peds) if (isLaw(p) && !p.dead && !p.gone && !(p.downT > 0)) fn(p);
}
const underCover = () => (P.veh ? false : P.swim ? deckAt(P.x, P.y) : W.tileAt(P.x, P.y) === T.FOREST);
// Whether what you are in now is what they are looking for. The same type in the same colour is no disguise.
function fitsDesc() {
  const D = G.heat.desc, v = P.veh;
  return !D || (v ? D.v === v || (D.type === v.type && D.color === v.color) : !!D.foot);
}
// How much of their sight counts against you now. The wedges are drawn at this length, so they never lie.
function sightK() { return (underCover() ? COVER : 1) * (fitsDesc() ? 1 : P.veh ? OTHER_CAR : OUT_OF_CAR); }
// The distance at which u sees you, or -1.
function eyeOn(u, k) {
  const E = eyesOf(u), dx = P.x - u.x, dy = P.y - u.y, d = Math.hypot(dx, dy), r = E.r * k;
  if (d > r || (d > Math.min(E.near, r) && Math.abs(angDiff(lookOf(u), Math.atan2(dy, dx))) > E.a)) return -1;
  return losClear(u.x, u.y, P.x, P.y) ? d : -1;
}
// The outline of what u sees: a wedge ahead and a small round all about, cut off where a wall is in the way.
function eyeFan(u, k) {
  const E = eyesOf(u), look = lookOf(u), r = E.r * k, near = Math.min(E.near, r), out = [];
  const ray = (a, len) => {
    const cs = Math.cos(a), sn = Math.sin(a); let s = 0;
    while (s < len) { const n = Math.min(len, s + 16); if (M_CAR[W.tileAt(u.x + cs * n, u.y + sn * n)]) break; s = n; }
    out.push(u.x + cs * s, u.y + sn * s);
  };
  for (let i = 0; i <= 14; i++) ray(look - E.a + 2 * E.a * i / 14, r);
  for (let i = 0; i <= 14; i++) ray(look + E.a + (TAU - 2 * E.a) * i / 14, near);
  return out;
}

// ---- heat: how badly the police want you ----------------------------------
// An officer who hears a shot or a car alarm needs no sight of it.
function copNear(rad) { let yes = false; eachEye(u => { if (dist(u.x, u.y, P.x, P.y) < rad) yes = true; }); return yes; }
function witness() { const k = underCover() ? COVER : 1; let w = null; eachEye(u => { if (!w && eyeOn(u, k) >= 0) w = u; }); return w; }
// The alarm of a parked car (hasAlarm in 08-vehicles.js). Police who are near enough to hear it come to look.
// Not in the starter village and the roads round it (calmAt), so the first day stays calm.
function carAlarm(v) {
  v.alarmT = ALARM_T; v.alarmPh = 0.5; v.alarmed = true;
  return copNear(400) && crime(0.9, 0, 0, true);
}
// A crime raises heat if an officer sees it, or hears it when it is loud. Otherwise only sometimes: somebody phones
// it in. True if the police know of it.
function crime(amt, phoneIn, minLevel, loud) {
  if (P.dead || G.state !== 'play') return false;
  const w = witness(), rural = W.districtAt(P.x, P.y) < 0;
  if (!w && !(loud && copNear(480)) && rnd() > phoneIn * (rural ? 0.4 : 1) * Math.pow(0.67, holds('residential'))) return false;
  addHeat(amt, minLevel, w);
  return true;
}
function resetHunt() {
  const h = G.heat;
  Object.assign(h, { ghost: false, leftCar: null, seen: false, hold: 0, eye: 0, unseen: 0, evade: 0, desc: null, search: false, sT: 0, r: 0, cap: 0, out: false, dir: null, first: false, combed: false, netT: 0, net: [], done: [] });
}
// Every rise of heat tells them where you are at that moment. w: the officer who saw it, if one did.
function addHeat(amt, minLevel, w) {
  const h = G.heat, before = h.level;
  if (h.v <= 0) resetHunt();
  h.v = clamp(Math.max(h.v + amt, minLevel ? minLevel - 0.5 : 0), 0, 5);
  h.level = Math.min(5, Math.ceil(h.v)); h.unseen = Math.min(h.unseen, 2);
  if (w) { w.eye = 1; h.seen = true; h.hold = 0; h.search = false; sighted(); }
  else if (!h.seen) { sighted(); startSearch(); }
  if (h.level > before) { sfx('heat'); if (before === 0) tip('heat', 'The light bar shows your heat. The wedges show what the police see: stay out of them until it fades, or respray at Paint & Plates.'); }
}
// What they know of you: the place, the way you were going, and what you were in.
function sighted() {
  const h = G.heat, v = P.veh, sp = v ? Math.hypot(v.vx, v.vy) : P.moving ? P.spd : 0;
  h.lastX = P.x; h.lastY = P.y; h.dir = sp > 40 ? (v ? Math.atan2(v.vy, v.vx) : P.a) : null;
  describe();
}
function describe() {
  const h = G.heat, v = P.veh, D = h.desc;
  if (D && (v ? D.v === v && D.color === v.color : D.foot)) return;
  h.desc = v ? { v, type: v.type, color: v.color } : { foot: true };
}
const descName = D => (D.foot ? 'somebody on foot' : ((COLOR_NAME[D.color] || '') + ' ' + VTYPES[D.type].name).trim());

function ghostSwap(v) {
  const h = G.heat;
  if (!S.perks.ghost || h.ghost || h.seen || h.eye > 0 || !h.leftCar || h.leftCar === v || h.desc?.v === v || witness()) return;
  h.ghost = true; h.v = Math.max(0, h.v - 1); h.level = Math.ceil(h.v);
  if (!h.level) { resetHunt(); S.stats.escapes++; G.arrest = 0; }
  toast(h.level ? 'Ghost · one less heat light' : 'Ghost · you lost them.'); sfx('pick');
}
function stepHeat(dt) {
  const h = G.heat;
  G.arrest = Math.max(0, G.arrest - dt * 0.6);
  if (h.v <= 0) {
    h.level = 0;
    if (h.desc || h.seen) resetHunt();
    eachEye(u => { u.eye = 0; });
    return;
  }
  h.level = Math.min(5, Math.ceil(h.v));
  if (!h.desc) { sighted(); if (!h.seen) startSearch(); }   // heat that did not come through addHeat
  // Each pair of eyes makes sure of you by itself, sooner close by, and at once when the others already have you.
  const k = h.k = sightK(), was = h.seen, slow = fitsDesc() ? 1 : 2;
  let view = false, top = 0;
  const look = (u, d, r) => {
    if (d >= 0) {
      const e = u.eye || 0; u.eye = Math.min(1, e + dt / (lerp(EYE_NEAR, EYE_FAR, d / r) * slow * (was ? 0.3 : 1)));
      if (u.eye >= 1) { view = true; if (e < 1 && !was) u.sawT = G.time; }
      else if (u.eye >= CHECK[h.level] && !was) checkOut(u, e < CHECK[h.level]);
    } else u.eye = Math.max(0, (u.eye || 0) - dt / EYE_FADE);
    top = Math.max(top, u.eye);
  };
  if (!P.dead) eachEye(u => look(u, eyeOn(u, k), eyesOf(u).r * k));
  const hl = G.heli;
  if (hl) { const d = heliView(hl, k); look(hl, d, HELI_R * k); hl.sees = d >= 0 && hl.eye >= 1; }
  if (view) { h.seen = true; h.hold = 0; h.search = false; if (!was) sfx('heat', 0.5); }
  else if (was) { h.hold += dt; if (h.hold > HOLD_T) h.seen = false; }
  h.eye = h.seen ? 1 : top;
  if (h.seen) sighted(); else if (h.search) stepSearch(dt);
  else { startSearch(); if (was && S.intro) tip('search', 'They lost you. The ring on the radar is where they look for you. Get out of it, or stay clear of the wedges.'); }
  // the lights fade while nobody sees you, faster once you are out of the circle; a look costs a little of it, a chase all of it
  const need = WAIT[h.level];
  if (h.seen) h.unseen = Math.max(0, h.unseen - dt * need / 1.5);
  else if (top > 0.05) h.unseen = Math.max(0, h.unseen - dt * need * 0.12);
  else h.unseen += dt * (h.out ? SLIP_OUT : HOME_IN) * (1 + 0.2 * S.perks.low + 0.25 * holds('oldtown'));
  h.evade = clamp(h.unseen / need, 0, 1);
  if (h.unseen >= need) {
    const lv = h.level; h.v = 0; h.level = 0; resetHunt();
    addXp(6 * lv); S.stats.escapes++; toast('You lost them.'); sfx('pick'); if (P.veh) style('Clean getaway', 60 * lv);
  }
  if (G.arrest >= 1.3) playerDown('bust');
}

// ---- the search -------------------------------------------------------------
// When they lose you they search a circle round the place (h.cap, smaller on foot): one car drives to the place itself,
// the others each to a part of the circle nobody has looked at, the way you were going first. They work outwards: h.r,
// how far out they look, grows to the whole circle in SEARCH_GROW s. The ring you see is the whole circle from the
// start and stands still, and you are out of it or in it by that. From heat 3 roadblocks close the roads out (planNet).
const SEARCH_R = [0, 1400, 1760, 2100, 2400, 2600], ON_FOOT_R = 0.6, SEARCH_GROW = 8, SEARCH_SPEED = [0, 230, 260, 300, 300, 300], CREEP = 150;
function startSearch() {
  const h = G.heat;
  Object.assign(h, { search: true, sT: 0, cap: SEARCH_R[h.level] * (h.desc && h.desc.foot ? ON_FOOT_R : 1), done: [], first: true, combed: false, netT: h.level >= 3 ? 1.2 : 0, net: [] });
  h.r = h.cap / 2; h.out = false;
  let near = null, bd = Infinity;
  for (const v of G.vehicles) {
    if (!v.npc || !v.ai || v.ai.kind !== 'police' || v.ai.block > 0) continue;
    v.ai.goal = null; v.ai.depT = 0;
    const d = dist(v.x, v.y, h.lastX, h.lastY); if (!v.ai.deployed && d < bd) { bd = d; near = v; }
  }
  if (near) takeFirst(near.ai);
}
const takeFirst = ai => { const h = G.heat; h.first = false; ai.goalT = 0; ai.goal = { x: h.lastX, y: h.lastY, first: true }; };
// One who half saw you comes to look at the place where that was (a goal or a point with look), and passes nothing on
// to the others until sure. now: it has only just seen that much; after that the place follows what it still sees. A car
// creeps up on something slow, which leaves you the time to step out of its sight.
function checkOut(u, now) {
  const ai = u.ai;
  if (ai && ai.kind === 'traffic' && now) startPolice(u);
  const foot = isLaw(u), g = foot ? u.sg : u.ai && u.ai.goal;
  if (!now) { if (g && g.look) { g.x = P.x; g.y = P.y; } return; }
  const at = { x: P.x, y: P.y, look: true, creep: !P.veh || Math.abs(P.veh.speed) < 60 };
  if (foot) { if (!u.back) { u.sg = at; u.sgT = 0; u.scan = 0; } }
  else if (u.ai && (u.ai.kind === 'pboat' || (u.ai.kind === 'police' && !u.ai.deployed && !(u.ai.block > 0)))) { u.ai.goal = at; u.ai.goalT = 0; u.ai.pathT = 0; }
}
const checking = u => { const g = isLaw(u) ? !(u.scan > 0) && u.sg : u.ai && u.ai.goal; return !!(g && g.look); };
function stepSearch(dt) {
  const h = G.heat;
  h.sT += dt; h.r = h.cap * (0.5 + 0.5 * Math.min(1, h.sT / SEARCH_GROW));
  h.out = dist(P.x, P.y, h.lastX, h.lastY) > h.cap;
  if (h.netT > 0 && (h.netT -= dt) <= 0) planNet();
  if (h.net.length) placeNet();
}
// Where a car looks next: a place on a road in the circle, away from where the others go and where somebody has been.
function searchPoint(v) {
  const h = G.heat, early = clamp(1 - h.sT / 12, 0, 1);
  let best = null, bs = -Infinity;
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU, r = h.r * Math.sqrt(rnd()), ne = nearestEdge(h.lastX + Math.cos(a) * r, h.lastY + Math.sin(a) * r, 320, true);
    if (!ne) continue;
    const q = edgeAt(ne.e, ne.s), x = q.x, y = q.y, d = dist(x, y, h.lastX, h.lastY);
    if (d > h.r + 60) continue;
    let gap = 700, seen = 600;
    for (const u of G.vehicles) if (u !== v && u.ai && u.ai.kind === 'police' && u.ai.goal) gap = Math.min(gap, dist(x, y, u.ai.goal.x, u.ai.goal.y));
    for (const o of h.done) seen = Math.min(seen, dist(x, y, o.x, o.y));
    const s = gap * 0.8 + seen * 0.7 - dist(x, y, v.x, v.y) * 0.3 + (h.dir == null ? 0 : 260 * early * Math.cos(Math.atan2(y - h.lastY, x - h.lastX) - h.dir)) + rnd() * 80;
    if (s > bs) { bs = s; best = { x, y }; }
  }
  return best || { x: h.lastX, y: h.lastY };
}
// A roadblock: cars across the road at (x, y), looking along it (look). It leaves the verges open. net: the number of
// a roadblock round a search, which has a third car on a wide road, or 0 for one thrown across the road ahead of you.
function blockRoad(x, y, tx, ty, hw, type, secs, look, net) {
  for (const v of G.vehicles) if (dist(v.x, v.y, x, y) < 110) { if (v.npc && v.ai && v.ai.kind === 'traffic' && !onScreen(v.x, v.y, 60)) v.gone = true; else return false; }
  const nx = -ty, ny = tx, ang = Math.atan2(ny, nx);
  for (const o of net && hw > 1 ? [-0.66, 0, 0.66] : [-0.55, 0.55]) { const v = makeVehicle(type, x + nx * hw * TILE * o, y + ny * hw * TILE * o, ang + (o > 0 ? 0 : Math.PI)); startPolice(v); v.ai.block = secs; v.ai.look = look; v.ai.net = net; }
  return true;
}
// Which roads out they close is settled when the search begins, from what they know (planNet). The circle is wider than
// the part of the county that is kept going round you, so each roadblock is set up as you come near it, off the screen.
const NET_N = [0, 0, 0, 2, 3, 4];
function planNet() {
  const h = G.heat, opts = [], got = [];
  for (const v of G.vehicles) if (v.ai && v.ai.net) { if (Math.abs(dist(v.x, v.y, h.lastX, h.lastY) - h.cap) > 400 && !onScreen(v.x, v.y, 60)) v.gone = true; else got.push(v); }   // left over from the last search
  for (let i = 0; i < 96; i++) {
    const a = i / 96 * TAU, ne = nearestEdge(h.lastX + Math.cos(a) * h.cap, h.lastY + Math.sin(a) * h.cap, 90, true);
    if (!ne || ne.e.kind === 'dirt' || ne.s < 90 || ne.s > ne.e.len - 90) continue;   // a dirt track is a way out that they forget
    const q = edgeAt(ne.e, ne.s), x = q.x, y = q.y;
    if (Math.abs(dist(x, y, h.lastX, h.lastY) - h.cap) > 130 || (W.toll && dist(x, y, W.toll.x, W.toll.y) < 420)) continue;
    const dir = Math.atan2(y - h.lastY, x - h.lastX), s = (h.lastX - x) * q.tx + (h.lastY - y) * q.ty >= 0 ? 1 : -1;
    opts.push({ x, y, tx: q.tx, ty: q.ty, hw: ne.e.hw, look: Math.atan2(q.ty * s, q.tx * s), w: (h.dir == null ? 0 : Math.cos(dir - h.dir)) + rnd() * 0.5 });
  }
  opts.sort((a, b) => b.w - a.w);
  h.net = [];
  let n = new Set(got.map(v => v.ai.net)).size;
  for (const o of opts) {
    if (n >= NET_N[h.level]) break;
    if (got.some(g => dist(g.x, g.y, o.x, o.y) < 450)) continue;
    got.push(o); h.net.push(o); n++;
  }
}
function placeNet() {
  const h = G.heat;
  h.net = h.net.filter(o => dist(o.x, o.y, P.x, P.y) > G.viewR + 1250 || onScreen(o.x, o.y, 200) || !blockRoad(o.x, o.y, o.tx, o.ty, o.hw, h.level >= 5 ? 'swat' : 'police', 45, o.look, ++G.nets));
}

// ---- patrol cars ------------------------------------------------------------
function startPolice(v) { v.npc = true; v.siren = true; v.ai = { kind: 'police', pts: null, pathT: 0, pi: 0, stuckT: 0, rev: 0, revSteer: 1, deployed: false, depT: 0, block: 0, look: null, net: 0, goal: null, goalT: 0, crew: v.type === 'swat' ? 3 : 2 }; }
function deployCrew(v) {
  const ai = v.ai; ai.deployed = true; ai.depT = 0;
  for (let k = 0; k < ai.crew; k++) { const s = sidePos(v, k % 2 ? 1 : -1), f = freeSpotNear(s.x, s.y, 14); makePed(v.type === 'swat' ? 'swat' : 'cop', f.x, f.y, { home: v, state: 'chase', a: v.a }); }
  sfxAt('door', v.x, v.y);
}
const COMB_T = 13;   // the seconds a crew looks round on foot before it goes back to the car
function policeAI(v, dt) {
  const ai = v.ai, i = v.in, h = G.heat, pv = P.veh, psp = pv ? Math.abs(pv.speed) : 0;
  if (h.level < 1 || P.dead) { toTraffic(v); return; }
  v.siren = true;
  if (ai.block > 0) {
    i.thr = 0; i.hb = true; i.steer = 0; ai.block -= dt;
    if (h.seen && dist(v.x, v.y, P.x, P.y) < 240) ai.block = 0;
    else if (ai.block <= 0 && ai.net && !onScreen(v.x, v.y, 60)) v.gone = true;
    if (ai.block <= 0) ai.net = 0;
    return;
  }
  if (ai.deployed) {
    i.thr = 0; i.hb = true; i.steer = 0;
    if (h.seen) {
      const d = dist(v.x, v.y, P.x, P.y); ai.depT = 0;
      if (d > 460 && (pv || d > 800)) { for (const p of G.peds) if (p.home === v && !p.dead && dist(p.x, p.y, v.x, v.y) < 420) p.gone = true; ai.deployed = false; }
    } else if ((ai.depT += dt) > COMB_T) {   // nobody here: back to the car, and on with the search
      const out = G.peds.filter(p => p.home === v && !p.dead && !p.gone);
      if (ai.depT < COMB_T + 9 && out.length) for (const p of out) p.back = true;
      else if (ai.back) { for (const p of out) { p.home = null; p.back = false; } ai.deployed = false; ai.crew = ai.back; ai.back = 0; ai.goal = null; }
    }
    return;
  }
  if (h.seen) ai.goal = null;
  else if (!ai.goal) { if (h.first) takeFirst(ai); else { ai.goal = searchPoint(v); ai.goalT = 0; } }
  const g = ai.goal, tx = g ? g.x : P.x, ty = g ? g.y : P.y, d = dist(v.x, v.y, tx, ty);
  const direct = chaseDrive(v, dt, tx, ty, d, h.seen) !== 9;
  if (!g) {
    if (direct && d < 170 && (!pv || psp < 60)) { i.thr = v.speed > 40 ? -1 : 0; if (Math.abs(v.speed) < 70 && ai.crew > 0) deployCrew(v); }
    return;
  }
  // At the place itself the crew gets out to look, if you were on foot or your empty car stands there.
  const D = h.desc, comb = g.first && !h.combed && ai.crew > 0 && D && (D.foot || (D.v && !D.v.gone && D.v !== P.veh && dist(D.v.x, D.v.y, tx, ty) < 200));
  ai.goalT += dt;
  if (comb && d < 170) { i.thr = v.speed > 40 ? -1 : 0; if (Math.abs(v.speed) < 70) { h.combed = true; h.done.push(g); deployCrew(v); } return; }
  const lim = g.creep ? CREEP : g.first && d > 400 ? 460 : SEARCH_SPEED[h.level];
  if (v.speed > lim) i.thr = v.speed > lim + 50 ? -0.6 : 0;
  if (d < 130 || ai.goalT > 18) { h.done.push(g); if (h.done.length > 16) h.done.shift(); ai.goal = null; }
}
function stepPolice(dt) {
  const h = G.heat;
  G.polT -= dt; G.blockT -= dt;
  if (h.level < 1 || G.polT > 0 || P.dead) return;
  G.polT = 0.6;
  const K = h.seen ? P : { x: h.lastX, y: h.lastY };   // where they think you are
  const off = (x, y) => { const d = dist(x, y, P.x, P.y); return d > G.viewR + 120 && d < G.viewR + 1250; };   // off the screen, and not so far that it is swept up again
  const wet = P.swim || (P.veh && P.veh.t.boat);
  let n = 0, nb = 0;
  for (const v of G.vehicles) if (v.npc && v.ai) { if (v.ai.kind === 'police') { if (!(v.ai.block > 0)) n++; } else if (v.ai.kind === 'pboat') nb++; }
  // patrol cars already nearby join in first
  for (const v of G.vehicles) if (n < 7 && v.npc && v.ai && v.ai.kind === 'traffic' && isCop(v) && dist(v.x, v.y, K.x, K.y) < 900) { startPolice(v); n++; }
  if (wet && h.level >= (holds('village') ? 4 : 2) && nb < [0, 0, 1, 2, 2, 3][h.level]) {   // harbour patrol
    for (let k = 0; k < 12; k++) {
      const a = rnd() * TAU, r = G.viewR + rnd.range(150, 500), x = K.x + Math.cos(a) * r, y = K.y + Math.sin(a) * r;
      if (!off(x, y) || !waterAt(x, y) || !waterAt(x + 60, y) || !waterAt(x - 60, y) || !waterAt(x, y + 60) || !waterAt(x, y - 60)) continue;
      const v = makeVehicle('pboat', x, y, Math.atan2(K.y - y, K.x - x)); v.npc = true; v.siren = true; v.ai = { kind: 'pboat', avT: 0, av: 0, cd: 1.5, stuckT: 0, goal: null, goalT: 0 }; v.vx = Math.cos(v.a) * 150; v.vy = Math.sin(v.a) * 150;
      break;
    }
  }
  if (n >= (wet ? 2 : [0, 1, 2, 3, 4, 6][h.level])) return;
  const pv = P.veh;
  // a roadblock ahead, when you are running down a country road
  if (h.seen && h.level >= 3 && G.blockT <= 0 && pv && !pv.t.boat && Math.abs(pv.speed) > 240 && W.districtAt(P.x, P.y) < 0) {
    const ne = nearestEdge(P.x, P.y, 160, true);
    if (ne && ne.e.rural) {
      const q0 = edgeAt(ne.e, ne.s), fwd = q0.tx * pv.vx + q0.ty * pv.vy >= 0, s = ne.s + (fwd ? 1 : -1) * rnd.range(1300, 1700);
      if (s > 200 && s < ne.e.len - 200) {
        const q = edgeAt(ne.e, s), sg = fwd ? -1 : 1;
        if (!onScreen(q.x, q.y, 200) && blockRoad(q.x, q.y, q.tx, q.ty, ne.e.hw, h.level >= 4 ? 'swat' : 'police', 22, Math.atan2(q.ty * sg, q.tx * sg), 0)) { G.blockT = 16; G.polT = 2; return; }
      }
    }
    G.blockT = 3;
  }
  const cands = nodesInRing(K.x, K.y, h.seen ? G.viewR + 120 : 0, h.seen ? G.viewR + 700 : h.cap + 500).filter(q => off(q.x, q.y));
  if (!cands.length) return;
  const nd = rnd.pick(cands), r = routePts(nd.x, nd.y, K.x, K.y), nx = r && r.pts.length > 2 ? r.pts[2] : W.nodes[nd.adj[0].to];
  const roll = rnd(), type = h.level >= 4 ? (roll < 0.35 ? 'swat' : roll < 0.7 ? 'pursuit' : 'police') : h.level === 3 && roll < 0.3 ? 'pursuit' : 'police';
  const v = makeVehicle(type, nd.x, nd.y, Math.atan2(nx.y - nd.y, nx.x - nd.x));
  startPolice(v); v.vx = Math.cos(v.a) * 200; v.vy = Math.sin(v.a) * 200;
  G.polT = 3.8 - h.level * 0.4;
}
// Where a harbour patrol boat looks: open water in the circle.
function waterPoint() {
  const h = G.heat;
  for (let i = 0; i < 24; i++) { const a = rnd() * TAU, r = h.r * Math.sqrt(rnd()), x = h.lastX + Math.cos(a) * r, y = h.lastY + Math.sin(a) * r; if (waterAt(x, y) && waterAt(x + 50, y) && waterAt(x - 50, y) && waterAt(x, y + 50) && waterAt(x, y - 50)) return { x, y }; }
  return { x: h.lastX, y: h.lastY };
}

// ---- officers on foot --------------------------------------------------------
// While somebody sees you they come for you. When nobody does, they go to the place you were last seen and then look
// round it, from point to point that they can see, turning their heads at each.
function lawOnFoot(p, dt, d) {
  const h = G.heat, home = p.home;
  if (p.back && home && h.level > 0 && !h.seen) {
    if (pedMove(p, home.x, home.y, p.run * 0.8, dt) < home.t.len / 2 + 14 || home.gone || home.wreck) { p.gone = true; if (home.ai) home.ai.back = (home.ai.back || 0) + 1; sfxAt('door', p.x, p.y); }
    return;
  }
  p.back = false;
  const kd = h.seen ? d : dist(p.x, p.y, h.lastX, h.lastY);
  if (h.level < 1 || P.dead || (kd > 640 && !home && !(p.sg && p.sg.look))) { p.sg = null; if (home && h.level < 1 && !onScreen(p.x, p.y, 40)) p.gone = true; pedWander(p, dt); return; }
  if (h.seen) {
    p.sg = null;
    if (h.level >= 2 || p.kind === 'swat') pedCombat(p, dt); else pedMove(p, P.x, P.y, p.run, dt);
    if (h.level <= 2 && !P.swim && (P.veh ? d < 42 && Math.abs(P.veh.speed) < 45 && !P.veh.t.boat : d < 25)) G.arrest += dt * 1.6;
    return;
  }
  if (!p.sg) { p.sg = kd > 150 ? { x: h.lastX + rnd.range(-30, 30), y: h.lastY + rnd.range(-30, 30) } : footPoint(p); p.sgT = 0; p.scan = 0; }
  p.sgT += dt;
  if (p.scan > 0) { p.scan -= dt; p.moving = false; p.a += (p.id % 2 ? 1 : -1) * 1.7 * dt; if (p.scan <= 0) p.sg = null; return; }
  if (pedMove(p, p.sg.x, p.sg.y, p.run * 0.7, dt) < 16 || (_po.hit && p.sgT > 1.2) || p.sgT > 7) p.scan = rnd.range(1.1, 2);
}
function footPoint(p) {
  const h = G.heat;
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU, r = rnd.range(90, 260), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
    if (dist(x, y, h.lastX, h.lastY) < Math.min(h.r, 420) && losClear(p.x, p.y, x, y) && W.tileAt(x, y) !== T.WATER) return { x, y };
  }
  return { x: h.lastX, y: h.lastY };
}

// ---- drawing -----------------------------------------------------------------
// On the street, once you are wanted: a wedge of thin paper for what each of them sees, blue while they search, a faint
// red while they have you, and filling up with yellow as one makes sure of you; and the edge of the circle.
const EYE_COL = { search: '#5aa2ff', seen: '#ff5a4d', fill: '#ffdc56' };
function fanPath(c, u, f, k) { c.beginPath(); for (let i = 0; i < f.length; i += 2) c.lineTo(u.x + (f[i] - u.x) * k, u.y + (f[i + 1] - u.y) * k); c.closePath(); }
// The ring as it is drawn. It never moves or grows: it fades in where it stands, and out when they see you again. Its
// dashes are cut by angle, so they stay where they are on the ground whatever the zoom.
const AREA = { x: 0, y: 0, r: 0, a: 0, t: 0 }, AREA_COL = '#ff8a5c';
function fadeArea() {
  const h = G.heat, R = AREA, on = h.level > 0 && h.search && !h.seen, dt = clamp(G.time - R.t, 0, 0.1);
  R.t = G.time;
  if (on && R.a <= 0) { R.x = h.lastX; R.y = h.lastY; R.r = h.cap; }
  R.a = clamp(R.a + (on && R.x === h.lastX && R.y === h.lastY && R.r === h.cap ? dt / 0.8 : -dt / 0.4), 0, 1);
}
function areaPath(c, x, y, r, n) { const p = TAU * r / n; c.setLineDash([p * 0.55, p * 0.45]); c.beginPath(); c.arc(x, y, r, 0, TAU); }
function drawEyes(c, vis) {
  fadeArea();
  const h = G.heat;
  if (G.state !== 'play') return;
  if (AREA.a > 0) { c.save(); areaPath(c, AREA.x, AREA.y, AREA.r, Math.round(AREA.r / 14)); c.globalAlpha = 0.75 * AREA.a; c.strokeStyle = AREA_COL; c.lineWidth = 4; c.stroke(); c.restore(); }
  if (h.level < 1) return;
  const k = sightK(), col = h.seen ? EYE_COL.seen : EYE_COL.search, a = h.seen ? 0.07 : 0.22;
  const paint = (u, path) => {
    path(1); c.globalAlpha = a; c.fillStyle = col; c.fill(); c.globalAlpha = Math.min(1, a * 2.6); c.strokeStyle = col; c.lineWidth = 1.5; c.stroke();
    if (!h.seen && u.eye > 0.02) { path(u.eye); c.globalAlpha = 0.5; c.fillStyle = EYE_COL.fill; c.fill(); }
  };
  c.save(); c.lineJoin = 'round';
  eachEye(u => { if (vis(u.x, u.y, eyesOf(u).r * k)) { const f = eyeFan(u, k); paint(u, s => fanPath(c, u, f, s)); } });
  const hl = G.heli;
  if (hl && !hl.leave && vis(hl.x, hl.y, HELI_R * k)) paint(hl, s => { c.beginPath(); c.arc(hl.x, hl.y, HELI_R * k * s, 0, TAU); });
  c.restore();
}
// Over the night: a question mark by an officer who is making sure of you or on the way to look at what it half saw, an
// exclamation mark by the one who has.
function drawNoticed(c, vis) {
  const h = G.heat;
  if (G.state !== 'play' || h.level < 1) return;
  const mark = u => {
    const saw = u.sawT > 0 && G.time - u.sawT < 1.1;
    if ((!(u.eye > 0.04 || checking(u)) || h.seen) && !saw || !vis(u.x, u.y, 60)) return;
    const x = u.x, y = u.y - 40 - (saw ? 5 * Math.abs(Math.sin((G.time - u.sawT) * 9)) : 0);
    c.fillStyle = INK; c.beginPath(); c.arc(x, y, 14, 0, TAU); c.fill();
    c.strokeStyle = saw ? EYE_COL.seen : EYE_COL.fill; c.lineWidth = 3.5; c.lineCap = 'butt'; c.beginPath(); c.arc(x, y, 11.5, -Math.PI / 2, -Math.PI / 2 + TAU * (saw ? 1 : u.eye || 0)); c.stroke();
    c.fillStyle = '#fff8ea'; c.font = '700 15px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(saw ? '!' : '?', x, y + 1);
  };
  eachEye(mark); if (G.heli) mark(G.heli);
}
// On the radar and the map: the circle, and each of them, with what they see once you are wanted. A dot before that
// too, so that you can see whether there is an officer near.
function mapSearch(c, X, Y, m, lw) {
  const R = AREA, x = X(R.x), y = Y(R.y);
  if (R.a <= 0) return;
  c.save(); c.beginPath(); c.arc(x, y, R.r * m, 0, TAU); c.fillStyle = '#ff6a4d'; c.globalAlpha = 0.13 * R.a; c.fill();
  areaPath(c, x, y, R.r * m, 48); c.globalAlpha = 0.85 * R.a; c.strokeStyle = AREA_COL; c.lineWidth = lw; c.stroke(); c.restore();
}
function mapPolice(c, X, Y, m, s) {
  const h = G.heat, hot = h.level > 0, on = Math.floor(G.time * 5) % 2, k = sightK();
  eachEye(u => {
    const E = eyesOf(u), x = X(u.x), y = Y(u.y), r = E.r * k * m, a = lookOf(u), car = !!u.t && !!u.t.len;
    if (hot) { c.globalAlpha = 0.4; c.fillStyle = h.seen ? EYE_COL.seen : EYE_COL.search; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a - E.a, a + E.a); c.closePath(); c.fill(); c.globalAlpha = 1; }
    if (car && u.ai && u.ai.block > 0) { c.save(); c.translate(x, y); c.rotate(u.a); c.fillStyle = INK; c.fillRect(-s * 1.5, -s * 0.8, s * 3, s * 1.6); c.fillStyle = '#ff5a4d'; c.fillRect(-s * 1.1, -s * 0.4, s * 2.2, s * 0.8); c.restore(); return; }
    c.fillStyle = INK; c.beginPath(); c.arc(x, y, (car ? s : s * 0.7) + 1.5, 0, TAU); c.fill();
    c.fillStyle = !hot ? '#8fc0ff' : (on === 1) === car ? '#ff3b30' : '#4d8dff'; c.beginPath(); c.arc(x, y, car ? s : s * 0.7, 0, TAU); c.fill();
  });
  for (const v of G.vehicles) if (hot && v.npc && !v.wreck && isCop(v) && v.ai && v.ai.deployed) { c.fillStyle = INK; c.beginPath(); c.arc(X(v.x), Y(v.y), s * 0.8, 0, TAU); c.fill(); }   // its crew is out looking
}
