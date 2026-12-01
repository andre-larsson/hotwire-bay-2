'use strict';
// ---------------------------------------------------------------------------
// Drivers that are not you: traffic that follows the lanes of straight and
// curved roads, police pursuit, gang chase cars, rival racers, boats and the
// police helicopter.
// ---------------------------------------------------------------------------
const _lp = { x: 0, y: 0, tx: 1, ty: 0 };
// A point in a lane: edge e, travelled from a to b (fwd) or back, u px from the start of the trip.
function lanePoint(e, fwd, u, lane) {
  const q = edgeAt(e, fwd ? u : e.len - u), sg = fwd ? 1 : -1, tx = q.tx * sg, ty = q.ty * sg, off = (lane + 0.5) * TILE * (e.kind === 'dirt' ? 0.4 : 1);
  _lp.x = q.x - ty * off; _lp.y = q.y + tx * off; _lp.tx = tx; _lp.ty = ty;
  return _lp;
}
const _ep = { s: 0, i: 0, d: 0 };
// Arc length of the point on e nearest to (x, y), searching round segment `hint` (or everywhere if hint < 0).
function edgeProject(e, x, y, hint) {
  const p = e.pts, n = p.length - 1;
  let lo = 0, hi = n - 1;
  if (hint >= 0 && n > 6) { lo = Math.max(0, hint - 3); hi = Math.min(n - 1, hint + 3); }
  let bd = Infinity;
  for (let i = lo; i <= hi; i++) { const d = segDist(x, y, p[i].x, p[i].y, p[i + 1].x, p[i + 1].y); if (d < bd) { bd = d; _ep.i = i; _ep.s = e.cum[i] + (e.cum[i + 1] - e.cum[i]) * _sd.t; } }
  _ep.d = bd;
  return _ep;
}

function planTraffic(v) {
  const ai = v.ai, e = ai.e, B = W.nodes[ai.fwd ? e.b : e.a];
  let opts = B.adj.filter(a => a.e !== e && (!a.e.spur || e.spur));     // driveways are for people who live there
  if (!opts.length) opts = B.adj.filter(a => a.e !== e);
  if (v.t.pedal) { const town = opts.filter(a => !a.e.rural); if (town.length) opts = town; }   // nobody cycles down the highway
  const nx = opts.length ? rnd.pick(opts) : B.adj.find(a => a.e === e);
  ai.ne = nx.e; ai.nfwd = nx.e === e ? !ai.fwd : nx.e.a === B.id;
  ai.nlane = nx.e.hw > 1 && rnd.chance(0.3) ? rnd.int(0, nx.e.hw - 1) : Math.min(ai.lane, nx.e.hw - 1);
  ai.rB = Math.min(B.r, e.len * 0.45); ai.rN = Math.min(B.r, nx.e.len * 0.45); ai.node = B;
  const t1 = lanePoint(e, ai.fwd, e.len - 1, 0), ax = t1.tx, ay = t1.ty, t2 = lanePoint(nx.e, ai.nfwd, 1, 0);
  ai.turn = ax * t2.tx + ay * t2.ty < 0.8;
  // the side of the turn, for the blinker: 1 right, -1 left (a U-turn goes left), 0 none. Nobody signals on a bicycle.
  const cr = ax * t2.ty - ay * t2.tx;
  ai.side = !ai.turn || v.t.pedal ? 0 : Math.abs(cr) < 0.2 ? -1 : Math.sign(cr);
}
function startTraffic(v, e, fwd, lane, s) {
  v.npc = true;
  const forgot = !v.t.pedal && thash(v.id, 40) % 40 === 0;   // one driver in forty never switches the blinker off
  v.ai = { kind: 'traffic', e, fwd, lane: Math.min(lane, e.hw - 1), si: s == null ? -1 : edgeAt(e, s).i, cruise: rnd.range(0.88, 1.08), stuck: 0, push: 0, panic: 0, patience: rnd.range(2, 5), ne: null, nfwd: true, nlane: 0, rB: 0, rN: 0, node: null, turn: false,
    side: 0, blink: forgot ? (thash(v.id, 41) & 1 ? 1 : -1) : 0, forgot };
  planTraffic(v);
}
function toTraffic(v) {
  const ne = nearestEdge(v.x, v.y, 900, true);
  v.siren = false;
  if (!ne || v.t.boat) { v.npc = false; v.ai = null; if (!onScreen(v.x, v.y, 100)) v.gone = true; return; }
  const q = edgeAt(ne.e, ne.s), fwd = q.tx * Math.cos(v.a) + q.ty * Math.sin(v.a) >= 0;
  startTraffic(v, ne.e, fwd, 0, ne.s);
}
function sensor(v, look) {
  const fx = Math.cos(v.a), fy = Math.sin(v.a), hl = v.t.len / 2;
  let gap = Infinity;
  for (const u of G.vehicles) {
    if (u === v || u.gone || u.z > 14) continue;
    const dx = u.x - v.x, dy = u.y - v.y;
    if (Math.abs(dx) + Math.abs(dy) > look + 90) continue;
    const lx = dx * fx + dy * fy, ly = -dx * fy + dy * fx, half = hl + u.t.len / 2;
    if (lx > 0 && lx < look + half && Math.abs(ly) < 19) gap = Math.min(gap, lx - half);
  }
  const person = p => { const dx = p.x - v.x, dy = p.y - v.y; if (Math.abs(dx) + Math.abs(dy) > look + 60) return; const lx = dx * fx + dy * fy, ly = -dx * fy + dy * fx; if (lx > 0 && lx < look + hl && Math.abs(ly) < 17) gap = Math.min(gap, lx - hl); };
  for (const p of G.peds) if (!p.dead) person(p);
  if (!P.veh && !P.dead) person(P);
  return gap;
}
// True when someone else is moving through the junction this car is about to enter.
function junctionBusy(v) {
  const B = v.ai.node, r = B.r + 26, fx = Math.cos(v.a), fy = Math.sin(v.a);
  for (const u of G.vehicles) {
    if (u === v || u.gone || Math.abs(u.speed) < 25) continue;
    if (Math.abs(u.x - B.x) > r || Math.abs(u.y - B.y) > r) continue;
    if (Math.cos(u.a) * fx + Math.sin(u.a) * fy > 0.7 && (u.x - v.x) * fx + (u.y - v.y) * fy > 0) continue;   // same way, ahead of us
    return true;
  }
  return false;
}
function steerTo(v, tx, ty, gain) {
  const d = angDiff(v.a, Math.atan2(ty - v.y, tx - v.x));
  v.in.steer = clamp(d * (gain || 2.6), -1, 1);
  return d;
}
function trafficAI(v, dt) {
  const ai = v.ai, i = v.in, e = ai.e;
  const pr = edgeProject(e, v.x, v.y, ai.si); ai.si = pr.i;
  const u = ai.fwd ? pr.s : e.len - pr.s, endU = e.len - ai.rB, look = 46 + Math.max(0, v.speed) * 0.22, toBox = endU - u;
  let target = e.speed * ai.cruise, p;
  if (u + look <= endU) p = lanePoint(e, ai.fwd, u + look, ai.lane);
  else p = lanePoint(ai.ne, ai.nfwd, Math.min(ai.ne.len, ai.rN + (u + look - endU)), ai.nlane);
  const tx = p.x, ty = p.y;
  if (ai.side && toBox < 100 + Math.max(0, v.speed) * 1.6) ai.blink = ai.side;   // the blinker goes on before the junction
  if (toBox < 12) {   // in the junction: move on to the next road once we are on it, and the blinker goes off
    const ne = ai.ne, pn = edgeProject(ne, v.x, v.y, ai.nfwd ? 0 : ne.pts.length - 2), u2 = ai.nfwd ? pn.s : ne.len - pn.s;
    if (u2 >= ai.rN * 0.6 || (ne === e && toBox < 4)) { ai.e = ne; ai.fwd = ai.nfwd; ai.lane = ai.nlane; ai.si = pn.i; if (!ai.forgot) ai.blink = 0; planTraffic(v); return; }
  }
  if (ai.turn && toBox < 90) target = Math.min(target, 105);
  if (W.toll) target = Math.min(target, tollPace(v));
  if (toBox < 70 && toBox > -10 && ai.push <= 0 && ai.panic <= 0 && ai.node.adj.length > 2 && junctionBusy(v)) target = 0;
  const d = steerTo(v, tx, ty);
  target *= 1 - 0.55 * Math.min(1, Math.abs(d) / 0.9);
  if (ai.panic > 0) { ai.panic -= dt; target *= 1.7; }
  const gap = ai.push > 0 ? Infinity : sensor(v, 44 + Math.max(0, v.speed) * (ai.panic > 0 ? 0.3 : 0.7));
  ai.push -= dt;
  if (gap < 14) target = 0; else if (gap < Infinity) target = Math.min(target, gap * 2.4);
  if (v.speed < 6 && target === 0) { ai.stuck += dt; if (ai.stuck > ai.patience) { ai.push = 1.4; ai.patience = rnd.range(2, 5); if (onScreen(v.x, v.y, 0) && rnd.chance(0.4)) sfxAt('horn', v.x, v.y, 0.5); } }
  else if (v.speed > 30) ai.stuck = 0;
  if (v.speed < 12 && target > 0) { ai.jam = (ai.jam || 0) + dt; if (ai.jam > 3) { ai.stuck += dt * 4; if (ai.jam > 5) { ai.jam = 0; ai.rev = 0.8; } } } else ai.jam = 0;
  if (ai.rev > 0) { ai.rev -= dt; i.thr = -1; i.steer = -i.steer; i.hb = false; return; }
  if (ai.push > 0) target = Math.min(target, 70);
  i.hb = false;
  if (target === 0) { i.thr = v.speed > 6 ? -1 : 0; i.hb = v.speed <= 6; }
  else if (v.speed < target - 8) i.thr = 1; else if (v.speed > target + 28) i.thr = -1; else i.thr = 0.15;
}

// ---- pursuit: police and gang cars drive a route to where they think you are --
function chaseDrive(v, dt, tx, ty, d, seen) {
  const ai = v.ai, i = v.in, pv = P.veh;
  if (ai.rev > 0) { ai.rev -= dt; i.thr = -1; i.steer = -ai.revSteer; i.hb = false; return 9; }
  let gx = tx, gy = ty;
  const direct = ai.direct || (d < 380 && losClear(v.x, v.y, tx, ty));   // ai.direct: never by road (the derby)
  if (!direct) {
    ai.pathT -= dt;
    if (ai.pathT <= 0 || !ai.pts) { ai.pathT = 1 + rnd() * 0.5; const r = routePts(v.x, v.y, tx, ty); ai.pts = r ? r.pts : [{ x: v.x, y: v.y }, { x: tx, y: ty }]; ai.pi = 1; }
    const pts = ai.pts;
    while (ai.pi < pts.length - 1 && dist(v.x, v.y, pts[ai.pi].x, pts[ai.pi].y) < 80) ai.pi++;
    const n = pts[Math.min(ai.pi, pts.length - 1)];
    gx = n.x; gy = n.y;
    if (ai.pi >= pts.length - 1 && !seen && d < 150 && v.ai.kind === 'police') { const nn = nearestNode(v.x, v.y), e = rnd.pick(nn.adj), to = W.nodes[e.to]; G.heat.lastX = to.x; G.heat.lastY = to.y; }
  } else if (pv) { const lead = clamp(d / 520, 0, 0.6); gx = tx + pv.vx * lead; gy = ty + pv.vy * lead; }
  if (W.toll) { const t = tollAvoid(v, gx, gy); gx = t.x; gy = t.y; }
  const df = steerTo(v, gx, gy, 3);
  i.hb = Math.abs(df) > 1.3 && v.speed > 170;
  i.thr = Math.abs(df) > 1.0 && v.speed > 200 ? -0.6 : Math.abs(df) > 0.55 && v.speed > 340 ? 0 : 1;
  if (i.thr > 0 && Math.abs(v.speed) < 18) { ai.stuckT += dt; if (ai.stuckT > 0.9) { ai.stuckT = 0; ai.rev = 0.85; ai.revSteer = Math.sign(df) || 1; } } else ai.stuckT = 0;
  return direct ? df : 9;
}
function policeAI(v, dt) {
  const ai = v.ai, i = v.in, h = G.heat;
  if (h.level < 1 || P.dead) { toTraffic(v); return; }
  v.siren = true;
  const tx = h.seen ? P.x : h.lastX, ty = h.seen ? P.y : h.lastY, d = dist(v.x, v.y, tx, ty);
  const pv = P.veh, psp = pv ? Math.abs(pv.speed) : 0;
  if (ai.deployed) {
    i.thr = 0; i.hb = true; i.steer = 0;
    if (d > 460 && (pv || d > 800)) { for (const p of G.peds) if (p.home === v && !p.dead && dist(p.x, p.y, v.x, v.y) < 420) p.gone = true; ai.deployed = false; }
    return;
  }
  if (ai.block) { i.thr = 0; i.hb = true; i.steer = 0; ai.block -= dt; if (ai.block <= 0 || d < 240) { ai.block = 0; } else return; }
  const direct = chaseDrive(v, dt, tx, ty, d, h.seen) !== 9;
  if (direct && d < 170 && (!pv || psp < 60)) {
    i.thr = v.speed > 40 ? -1 : 0;
    if (Math.abs(v.speed) < 70 && ai.crew > 0) {
      ai.deployed = true;
      for (let k = 0; k < ai.crew; k++) { const s = sidePos(v, k % 2 ? 1 : -1); const f = freeSpotNear(s.x, s.y, 14); makePed(v.type === 'swat' ? 'swat' : 'cop', f.x, f.y, { home: v, state: 'chase' }); }
      sfxAt('door', v.x, v.y);
    }
  }
}
function startPolice(v) { v.npc = true; v.siren = true; v.ai = { kind: 'police', pts: null, pathT: 0, pi: 0, stuckT: 0, rev: 0, revSteer: 1, deployed: false, block: 0, crew: v.type === 'swat' ? 3 : 2 }; }
// Gang cars: they ram, and the passenger shoots.
function chaserAI(v, dt) {
  const ai = v.ai, d = dist(v.x, v.y, P.x, P.y), g = ai.guard && !ai.angry && !ai.guard.wreck && !ai.guard.gone && !(v.q && v.q.over) ? ai.guard : null;
  if (g) {   // an escort keeps station behind what it guards until you show up
    const dg = dist(v.x, v.y, g.x, g.y);
    chaseDrive(v, dt, g.x - Math.cos(g.a) * 90, g.y - Math.sin(g.a) * 90, dg, true);
    if (dg < 170) v.in.thr = v.speed > Math.max(40, g.speed) ? -0.5 : 0.3;
    if (!g.ai || !g.ai.go) { v.in.thr = 0; v.in.hb = true; }
    return;
  }
  if (P.dead || d > 2600 || (v.q && v.q.over)) { v.q = null; toTraffic(v); return; }
  chaseDrive(v, dt, P.x, P.y, d, true);
  ai.cd -= dt;
  if (ai.cd <= 0 && d < 300 && losClear(v.x, v.y, P.x, P.y)) { ai.cd = ai.burst > 0 ? 0.11 : rnd.range(1.2, 2.2); ai.burst = ai.burst > 0 ? ai.burst - 1 : 2; fire(v, WEAPONS.smg, Math.atan2(P.y - v.y, P.x - v.x) + (rnd() - 0.5) * 0.3, 'gang'); }
}
function startChaser(v, q) { v.npc = true; v.q = q || null; v.ai = { kind: 'chaser', pts: null, pathT: 0, pi: 0, stuckT: 0, rev: 0, revSteer: 1, cd: 2, burst: 0 }; }

// ---- racers: follow a list of points as fast as their nerve allows ----------
function racerAI(v, dt) {
  const ai = v.ai, i = v.in, pts = ai.pts, n = pts.length;
  if (!ai.go || ai.done) { i.thr = ai.done && v.speed > 30 ? -1 : 0; i.hb = !ai.done || v.speed <= 30; i.steer = 0; return; }
  for (let g = 0; g < 6; g++) {
    const p = pts[ai.pi % n];
    if (dist(v.x, v.y, p.x, p.y) > 92) break;
    ai.pi++; ai.prog++;
    if (!ai.loop && ai.pi >= n) { ai.done = true; return; }
  }
  if (ai.rev > 0) { ai.rev -= dt; i.thr = -1; i.steer = -ai.revSteer; i.hb = false; return; }
  const p = pts[ai.pi % n], q = pts[ai.loop ? (ai.pi + 1) % n : Math.min(ai.pi + 1, n - 1)], dp = dist(v.x, v.y, p.x, p.y);
  const ta = W.toll ? tollAvoid(v, p.x, p.y) : p, df = steerTo(v, ta.x, ta.y, 3.2), turn = Math.abs(angDiff(Math.atan2(p.y - v.y, p.x - v.x), Math.atan2(q.y - p.y, q.x - p.x)));
  let target = v.t.max * ai.skill * (ai.band || 1);
  if (turn > 0.3) { const near = clamp(1 - (dp - 70) / (Math.max(60, v.speed) * 0.85), 0, 1); target = Math.min(target, lerp(target, 150 + 110 * (1 - clamp(turn / 1.6, 0, 1)), near)); }
  target *= 1 - 0.5 * Math.min(1, Math.abs(df) / 0.9);
  const gap = sensor(v, 30 + Math.max(0, v.speed) * 0.2);
  if (gap < 30) target = Math.min(target, 120);
  i.hb = Math.abs(df) > 1.25 && v.speed > 190;
  i.thr = v.speed < target - 6 ? 1 : v.speed > target + 40 ? -1 : 0.2;
  if (i.thr > 0 && Math.abs(v.speed) < 16) { ai.stuckT += dt; if (ai.stuckT > 1) { ai.stuckT = 0; ai.rev = 0.8; ai.revSteer = Math.sign(df) || 1; } } else ai.stuckT = 0;
}
function startRacer(v, pts, loop, skill) { v.npc = true; v.ai = { kind: 'racer', pts, loop, skill, pi: 1, prog: 0, go: false, done: false, band: 1, stuckT: 0, rev: 0, revSteer: 1 }; }

// ---- boats -------------------------------------------------------------------
const waterAt = (x, y) => { const t = W.tileAt(x, y); return (t === T.WATER || t === T.BRIDGE) && x > 120 && y > 120 && x < W.PW - 120 && y < W.PH - 120; };
// Steering for anything that floats: head for (tx, ty), but turn away from land ahead.
function boatSteer(v, tx, ty, dt) {
  const ai = v.ai, i = v.in;
  let want = Math.atan2(ty - v.y, tx - v.x);
  const probe = a => { for (const k of [50, 100, 150]) if (!waterAt(v.x + Math.cos(a) * k, v.y + Math.sin(a) * k)) return k; return 999; };
  ai.avT -= dt;
  if (ai.avT <= 0) {
    ai.avT = 0.2; ai.av = 0;
    if (probe(want) < 999) { let best = 0, bs = -1; for (const o of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) { const s = probe(want + o) - Math.abs(o) * 30; if (s > bs) { bs = s; best = o; } } ai.av = best; }
  }
  want += ai.av;
  const d = angDiff(v.a, want);
  i.steer = clamp(d * 2.4, -1, 1); i.hb = false;
  i.thr = probe(v.a) < 100 && v.speed > 120 ? -0.5 : Math.abs(d) > 1.4 ? 0.5 : 1;
  if (Math.abs(v.speed) < 10) { ai.stuckT = (ai.stuckT || 0) + dt; if (ai.stuckT > 1.5) { i.thr = -1; i.steer = 1; if (ai.stuckT > 2.6) ai.stuckT = 0; } } else ai.stuckT = 0;
}
function boatAI(v, dt) {
  const ai = v.ai;
  if (ai.kind === 'sail') {   // someone out for the day
    ai.t -= dt;
    if (ai.t <= 0 || dist(v.x, v.y, ai.tx, ai.ty) < 120) { ai.t = rnd.range(8, 16); const a = rnd() * TAU, r = rnd.range(400, 1100); ai.tx = v.x + Math.cos(a) * r; ai.ty = v.y + Math.sin(a) * r; }
    boatSteer(v, ai.tx, ai.ty, dt); v.in.thr *= ai.panic > 0 ? 1 : 0.5; if (ai.panic > 0) ai.panic -= dt;
    return;
  }
  const h = G.heat, d = dist(v.x, v.y, P.x, P.y);
  if (h.level < 1 || P.dead) { v.siren = false; v.ai = { kind: 'sail', t: 0, tx: v.x, ty: v.y, avT: 0, av: 0, panic: 0 }; return; }
  v.siren = true;
  const tx = h.seen ? P.x : h.lastX, ty = h.seen ? P.y : h.lastY;
  boatSteer(v, tx, ty, dt);
  if (d < 90 && (!P.veh || Math.abs(P.veh.speed) < 60)) v.in.thr = v.speed > 30 ? -1 : 0;
  ai.cd -= dt;
  if (h.level >= 2 && ai.cd <= 0 && d < 330 && losClear(v.x, v.y, P.x, P.y)) { ai.cd = rnd.range(0.7, 1.4); fire(v, WEAPONS.pistol, Math.atan2(P.y - v.y, P.x - v.x) + (rnd() - 0.5) * 0.24, 'cop'); }
  if (h.level <= 3 && d < 62 && (P.swim || (P.veh && Math.abs(P.veh.speed) < 45))) G.arrest += dt * 1.6;
}

// ---- the helicopter: it sees you unless you are under trees ------------------
function stepHeli(dt) {
  const h = G.heat;
  G.heliT -= dt;
  let hl = G.heli;
  const wet = P.swim || (P.veh && P.veh.t.boat);
  if (!hl) {
    if (!P.dead && G.heliT <= 0 && (h.level >= 4 || (h.level >= 3 && wet))) { const a = rnd() * TAU; hl = G.heli = { x: P.x + Math.cos(a) * (G.viewR + 500), y: P.y + Math.sin(a) * (G.viewR + 500), vx: 0, vy: 0, a, hp: 260, sx: P.x, sy: P.y, lx: h.seen ? P.x : h.lastX, ly: h.seen ? P.y : h.lastY, cd: 2, burst: 0, sees: false, leave: false, t: 0 }; toast('Helicopter. Get under the trees or keep moving.'); }
    else return;
  }
  hl.t += dt;
  if (h.level < 3 || P.dead) hl.leave = true;
  const cover = !P.veh || !P.veh.t.boat ? W.tileAt(P.x, P.y) === T.FOREST : false;
  const d = dist(hl.x, hl.y, P.x, P.y);
  hl.sees = !hl.leave && !cover && d < 520;
  let gx, gy;
  if (hl.leave) { const a = Math.atan2(hl.y - P.y, hl.x - P.x); gx = hl.x + Math.cos(a) * 900; gy = hl.y + Math.sin(a) * 900; if (d > G.viewR + 700) { G.heli = null; G.heliT = 20; return; } }
  else { const tx = h.seen || hl.sees ? P.x : h.lastX, ty = h.seen || hl.sees ? P.y : h.lastY, o = hl.t * 0.5; gx = tx + Math.cos(o) * 170; gy = ty + Math.sin(o) * 170; }
  const ax = (gx - hl.x) * 1.6 - hl.vx * 1.8, ay = (gy - hl.y) * 1.6 - hl.vy * 1.8, am = Math.hypot(ax, ay), mk = am > 900 ? 900 / am : 1;
  hl.vx += ax * mk * dt; hl.vy += ay * mk * dt;
  const sp = Math.hypot(hl.vx, hl.vy); if (sp > 640) { hl.vx *= 640 / sp; hl.vy *= 640 / sp; }
  hl.x += hl.vx * dt; hl.y += hl.vy * dt;
  hl.a += clamp(angDiff(hl.a, hl.sees ? Math.atan2(P.y - hl.y, P.x - hl.x) : Math.atan2(hl.vy, hl.vx)), -2.5 * dt, 2.5 * dt);
  // The searchlight (hl.sx, hl.sy), which is only drawn: it eases onto you while the helicopter sees you, and
  // sweeps a slow figure of eight round the last place it saw you (hl.lx, hl.ly) while it does not. It stays
  // within the helicopter's reach.
  if (hl.sees) { hl.lx = P.x; hl.ly = P.y; }
  const o8 = hl.t * 0.55, lx = hl.sees ? P.x : hl.lx + Math.sin(o8) * 150, ly = hl.sees ? P.y : hl.ly + Math.sin(o8 * 2) * 75, ease = Math.min(1, dt * (hl.sees ? 3.5 : 1.6));
  hl.sx += (lx - hl.sx) * ease; hl.sy += (ly - hl.sy) * ease;
  const sd = dist(hl.sx, hl.sy, hl.x, hl.y);
  if (sd > 520) { hl.sx = hl.x + (hl.sx - hl.x) * 520 / sd; hl.sy = hl.y + (hl.sy - hl.y) * 520 / sd; }
  hl.cd -= dt;
  if (h.level >= 5 && hl.sees && hl.cd <= 0 && d < 420) { hl.cd = hl.burst > 0 ? 0.12 : 2.2; hl.burst = hl.burst > 0 ? hl.burst - 1 : 3; fire(hl, WEAPONS.smg, Math.atan2(P.y - hl.y, P.x - hl.x) + (rnd() - 0.5) * 0.3, 'cop'); }
}
function hurtHeli(dmg) {
  const hl = G.heli;
  if (!hl) return;
  hl.hp -= dmg; sparks(hl.x, hl.y, 4);
  if (hl.hp > 0) return;
  G.heli = null; G.heliT = 50;
  explode(hl.x, hl.y, 150, 90, 'env');
  for (let k = 0; k < 5; k++) smoke(hl.x + (rnd() - 0.5) * 60, hl.y + (rnd() - 0.5) * 60, true);
  S.stats.helis++; addXp(40); addHeat(1, 4); style('Chopper down', 400);
  toast('The helicopter is down. They will send another.');
}
