'use strict';
// ---------------------------------------------------------------------------
// Vehicles: the types, effects, driving physics on road, dirt, water and in
// the air, and the collisions with the world, each other and people.
// ---------------------------------------------------------------------------
// off: how much of its speed a car keeps off the road. boat: lives on water. bike: the rider is exposed.
const VTYPES = {
  compact:   { name: 'Pip',           len: 40, wid: 21, max: 330, acc: 250, grip: 7.5, hp: 90,  mass: 1,    value: 250,  off: 0.62 },
  sedan:     { name: 'Tern',          len: 46, wid: 22, max: 365, acc: 270, grip: 7,   hp: 110, mass: 1.15, value: 400,  off: 0.62 },
  taxi:      { name: 'Bay Cab',       len: 46, wid: 22, max: 365, acc: 270, grip: 7,   hp: 110, mass: 1.15, value: 300,  off: 0.62 },
  sports:    { name: 'Kestrel GT',    len: 46, wid: 22, max: 520, acc: 430, grip: 8.5, hp: 95,  mass: 1.05, value: 1500, off: 0.5 },
  muscle:    { name: 'Brawler',       len: 48, wid: 23, max: 495, acc: 480, grip: 5.8, hp: 125, mass: 1.25, value: 1200, off: 0.55 },
  super:     { name: 'Peregrine',     len: 47, wid: 23, max: 640, acc: 530, grip: 9.5, hp: 90,  mass: 1,    value: 4200, off: 0.42 },
  suv:       { name: 'Ridgeback',     len: 49, wid: 24, max: 385, acc: 295, grip: 7,   hp: 165, mass: 1.6,  value: 700,  off: 0.88 },
  buggy:     { name: 'Sandflea',      len: 38, wid: 22, max: 410, acc: 390, grip: 7.5, hp: 80,  mass: 0.8,  value: 600,  off: 1 },
  bike:      { name: 'Wasp',          len: 30, wid: 11, max: 570, acc: 560, grip: 10,  hp: 55,  mass: 0.45, value: 900,  off: 0.6, bike: true },
  pickup:    { name: 'Burro',         len: 50, wid: 23, max: 340, acc: 240, grip: 6.5, hp: 140, mass: 1.4,  value: 380,  off: 0.82 },
  van:       { name: 'Haulier',       len: 52, wid: 24, max: 300, acc: 200, grip: 6,   hp: 150, mass: 1.6,  value: 450,  off: 0.6 },
  truck:     { name: 'Oxcart',        len: 66, wid: 26, max: 275, acc: 170, grip: 5.5, hp: 230, mass: 2.4,  value: 600,  off: 0.6 },
  bus:       { name: 'Bayliner',      len: 84, wid: 27, max: 260, acc: 150, grip: 5,   hp: 300, mass: 3.2,  value: 500,  off: 0.5 },
  tractor:   { name: 'Old Ox',        len: 40, wid: 24, max: 175, acc: 180, grip: 7,   hp: 180, mass: 1.8,  value: 200,  off: 1 },
  police:    { name: 'Patrol car',    len: 46, wid: 22, max: 470, acc: 400, grip: 8,   hp: 170, mass: 1.25, value: 0,    off: 0.62 },
  pursuit:   { name: 'Interceptor',   len: 46, wid: 22, max: 600, acc: 500, grip: 9,   hp: 150, mass: 1.2,  value: 0,    off: 0.55 },
  swat:      { name: 'Bulwark',       len: 56, wid: 26, max: 400, acc: 300, grip: 6.5, hp: 340, mass: 2.2,  value: 0,    off: 0.7 },
  skiff:     { name: 'Skiff',         len: 34, wid: 16, max: 215, acc: 160, grip: 2.2, hp: 60,  mass: 0.6,  value: 200,  off: 0, boat: true },
  speedboat: { name: 'Marlin',        len: 52, wid: 20, max: 440, acc: 310, grip: 2.6, hp: 110, mass: 1.1,  value: 1800, off: 0, boat: true },
  jetski:    { name: 'Skeeter',       len: 26, wid: 11, max: 390, acc: 430, grip: 3.4, hp: 45,  mass: 0.35, value: 500,  off: 0, boat: true },
  pboat:     { name: 'Harbor patrol', len: 54, wid: 20, max: 410, acc: 340, grip: 2.8, hp: 160, mass: 1.2,  value: 0,    off: 0, boat: true },
};
const TRAFFIC_MIX = {
  downtown: [['sedan', 4], ['taxi', 3], ['sports', 1.2], ['compact', 2], ['van', 1], ['bus', 0.5], ['suv', 1], ['super', 0.25], ['bike', 0.5]],
  residential: [['compact', 4], ['sedan', 3], ['pickup', 2], ['van', 1], ['suv', 1.5], ['bike', 0.4]],
  industrial: [['truck', 3], ['van', 3], ['pickup', 3], ['sedan', 1]],
  commercial: [['sedan', 3], ['compact', 3], ['taxi', 1.5], ['van', 1.5], ['sports', 0.6], ['pickup', 1], ['muscle', 0.6], ['bus', 0.4], ['suv', 1]],
  oldtown: [['compact', 4], ['sedan', 2], ['taxi', 1], ['van', 1], ['bike', 0.6]],
  rural: [['pickup', 3.5], ['truck', 2.5], ['sedan', 2.5], ['suv', 2], ['van', 1.5], ['compact', 1.5], ['muscle', 1], ['bike', 0.8], ['sports', 0.5], ['bus', 0.4], ['tractor', 0.5], ['buggy', 0.4]],
};
const CAR_COLORS = ['#c0392b', '#2e6fb5', '#e8e4d8', '#2f3640', '#3f8f6b', '#d98a2b', '#7b5ea7', '#8c8f94', '#16a3a8', '#a33a5c'];
const FIXED_COLOR = { taxi: '#f0b90b', police: '#eceff4', pursuit: '#1f2a44', swat: '#232b3d', pboat: '#eceff4', bus: '#2e6fb5', tractor: '#3f8f6b' };
let _id = 1;

// ---- effects ---------------------------------------------------------------
function part(k, x, y, vx, vy, life, size, col, grow) { if (G.particles.length < 520) G.particles.push({ k, x, y, vx, vy, life, max: life, size, col, grow: grow || 0 }); }
function smoke(x, y, dark) { part('smoke', x + (rnd() - 0.5) * 8, y + (rnd() - 0.5) * 8, (rnd() - 0.5) * 20, -12 - rnd() * 18, 0.8 + rnd() * 0.7, 5 + rnd() * 4, dark ? '#1d1c1c' : '#8d8d92', 1.6); }
function dust(x, y, n, col) { for (let i = 0; i < n; i++) part('smoke', x + (rnd() - 0.5) * 16, y + (rnd() - 0.5) * 16, (rnd() - 0.5) * 60, (rnd() - 0.5) * 60, 0.5 + rnd() * 0.6, 5 + rnd() * 5, col || '#b8a888', 1.4); }
function sparks(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = 60 + rnd() * 160; part('spark', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.15 + rnd() * 0.25, 1.6, '#ffd27a'); } }
function blood(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = 20 + rnd() * 70; part('blood', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.2 + rnd() * 0.25, 2, '#a3181d'); } }
function splash(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = 30 + rnd() * 120; part('splash', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.4 + rnd() * 0.5, 3 + rnd() * 3, '#d6f2f2', 1); } }
function decal(d) { d.a = 1; G.decals.push(d); if (G.decals.length > 320) G.decals.shift(); }
function floater(x, y, text, col, size) { G.floaters.push({ x, y, text, col: col || '#f4f1e6', life: 1.4, size: size || 15 }); }
function onScreen(x, y, m) { return Math.abs(x - G.cam.x) < G.vw / 2 / G.cam.zoom + m && Math.abs(y - G.cam.y) < G.vh / 2 / G.cam.zoom + m; }

function explode(x, y, rad, dmg, team) {
  part('flash', x, y, 0, 0, 0.18, rad * 1.5, '#fff');
  for (let i = 0; i < 16; i++) { const a = rnd() * TAU, s = rnd() * 130; part('fire', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.3 + rnd() * 0.4, 7 + rnd() * 8, rnd.pick(['#ffb347', '#ff7a2f', '#ffd76a']), 0.6); }
  for (let i = 0; i < 10; i++) smoke(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 40, true);
  sparks(x, y, 14);
  if (W.tileAt(x, y) !== T.WATER) decal({ k: 2, x, y, r: rad * 0.42 }); else splash(x, y, 20);
  G.shake = Math.min(18, G.shake + 14 * clamp(1 - dist(x, y, P.x, P.y) / 700, 0, 1));
  sfxAt('boom', x, y);
  for (const p of G.peds) { if (p.dead) continue; const d = dist(x, y, p.x, p.y); if (d < rad) hurtPed(p, dmg * (1 - d / rad * 0.7), team); }
  for (const v of G.vehicles) { if (v.gone) continue; const d = dist(x, y, v.x, v.y); if (d < rad && d > 1) { damageVehicle(v, dmg * 0.9 * (1 - d / rad * 0.7), team); v.vx += (v.x - x) / d * 140 / v.t.mass; v.vy += (v.y - y) / d * 140 / v.t.mass; v.parked = false; } }
  if (G.heli && dist(x, y, G.heli.x, G.heli.y) < rad + 30) hurtHeli(dmg);
  if (!P.dead) { const d = dist(x, y, P.x, P.y); if (d < rad) { if (P.veh) damageVehicle(P.veh, 0, team); else hurtPlayer(dmg * (1 - d / rad * 0.7) * 0.7); } }
  alarm(x, y, 500, team);
}
function stepEffects(dt) {
  const ps = G.particles;
  for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.life -= dt; if (p.life <= 0) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; } p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-3 * dt); p.vx *= f; p.vy *= f; }
  for (const d of G.decals) d.a = Math.max(0, d.a - dt * (d.k === 0 ? 0.05 : d.k === 3 ? 0.7 : 0.02));
  while (G.decals.length && G.decals[0].a <= 0) G.decals.shift();
  for (let i = G.floaters.length - 1; i >= 0; i--) { const f = G.floaters[i]; f.life -= dt; f.y -= 26 * dt; if (f.life <= 0) G.floaters.splice(i, 1); }
}

// ---- vehicles --------------------------------------------------------------
function makeVehicle(type, x, y, a, o) {
  const t = VTYPES[type];
  const v = { id: _id++, type, t, x, y, a, vx: 0, vy: 0, z: 0, vz: 0, air: 0, jump: null, speed: 0, slip: 0, hp: t.hp, maxHp: t.hp,
    color: FIXED_COLOR[type] || rnd.pick(CAR_COLORS), up: { eng: 0, tire: 0, arm: 0, nos: 0 }, nitro: 0, boost: 0,
    in: { thr: 0, steer: 0, hb: false, nos: false }, ai: null, npc: false, parked: false, fire: 0, wreck: false, wreckT: 0, gone: false, q: null, spot: -1, moor: -1, flash: 0, siren: false, smokeT: 0, dead: false, owned: false, gid: 0, tag: '', tagCol: '', knockT: 0 };
  Object.assign(v, o);
  if (o && o.up) { v.up = Object.assign({ eng: 0, tire: 0, arm: 0, nos: 0 }, o.up); v.maxHp = t.hp * (1 + 0.25 * v.up.arm); if (!(o.hp > 0)) v.hp = v.maxHp; v.nitro = v.up.nos ? 1 : 0; }
  G.vehicles.push(v);
  return v;
}

function damageVehicle(v, amt, team) {
  if (v.wreck || v.gone) return;
  if (v === P.veh) { amt *= (1 - 0.15 * S.perks.gear) * (G.quest && G.quest.cage || 1); questEvent('impact', amt); if (v.t.bike && amt > 5 && team !== 'player') hurtPlayer(amt * 0.5); if (amt > 6) styleBreak(); }
  v.hp -= amt; if (amt > 2) v.flash = 0.12;
  if (team === 'player' && v.npc && v.ai && v.ai.kind === 'traffic') v.ai.panic = 7;
  if (team === 'player' && v.npc && v.ai && v.ai.kind === 'chaser') v.ai.angry = true;
  if (v.hp <= 0 && !v.dead) { v.dead = true; v.fire = v.t.boat ? 1.2 : 2.4; questEvent('vdead', v); if (team === 'player' && v !== P.veh) { S.stats.wrecked++; if (P.veh) style('Wrecked', 150); } if (v.npc && v.ai && v.ai.kind === 'traffic') bailDriver(v); }
}
function blowUp(v) {
  const inside = P.veh === v;
  v.wreck = true; v.wreckT = v.t.boat ? 3 : 22; v.npc = false; v.ai = null; v.siren = false; v.fire = 0; v.vx *= 0.3; v.vy *= 0.3;
  if (inside) { P.veh = null; }
  explode(v.x, v.y, 125, 115, 'env');
  if (inside) hurtPlayer(999);
}
function sinkVehicle(v) {
  splash(v.x, v.y, 26); sfxAt('splash', v.x, v.y);
  if (!v.dead) { v.dead = true; questEvent('vdead', v); }
  if (P.veh === v) { P.veh = null; P.x = v.x; P.y = v.y; toast('The car is gone. Swim for it.'); hurtPlayer(10); styleBreak(); }
  v.gone = true;
}
function bailDriver(v) {
  if (isCop(v) || v.vip || v.t.boat) return;
  const s = sidePos(v, 1), d = makePed('civ', s.x, s.y, { state: 'flee', fleeT: 9, fx: v.x, fy: v.y });
  d.speed = 50; v.npc = false; v.ai = null;
}
function sidePos(v, sgn) { const k = v.t.wid / 2 + 13; return { x: v.x + Math.sin(v.a) * k * sgn, y: v.y - Math.cos(v.a) * k * sgn }; }

function stepVehicle(v, dt) {
  v.flash = Math.max(0, v.flash - dt); v.boost = 0;
  if (v.wreck) {
    const f = Math.exp(-4 * dt); v.vx *= f; v.vy *= f; v.x += v.vx * dt; v.y += v.vy * dt; vehWorld(v);
    v.wreckT -= dt; if (rnd() < dt * 3 && v.wreckT > 12) smoke(v.x, v.y, true);
    if (v.t.boat) { if (v.wreckT <= 0) { splash(v.x, v.y, 14); v.gone = true; } } else if (v.wreckT <= 0 && !onScreen(v.x, v.y, 80)) v.gone = true;
    return;
  }
  if (v.fire > 0) {
    v.fire -= dt;
    if (rnd() < dt * 30) part('fire', v.x + (rnd() - 0.5) * 20, v.y + (rnd() - 0.5) * 14, (rnd() - 0.5) * 20, -30, 0.35, 5 + rnd() * 4, rnd.pick(['#ffb347', '#ff7a2f']), 0.4);
    if (rnd() < dt * 10) smoke(v.x, v.y, true);
    if (v.fire <= 0) { blowUp(v); return; }
  } else if (v.hp < v.maxHp * 0.45) { v.smokeT -= dt; if (v.smokeT <= 0) { v.smokeT = v.hp < v.maxHp * 0.22 ? 0.07 : 0.2; smoke(v.x + Math.cos(v.a) * v.t.len * 0.35, v.y + Math.sin(v.a) * v.t.len * 0.35, v.hp < v.maxHp * 0.22); } }
  if (v.parked && !v.npc && v !== P.veh && Math.abs(v.vx) + Math.abs(v.vy) < 1) return;

  const t = v.t, i = v.in, mine = v === P.veh;
  // ---- in the air after a ramp: no grip, a little steering, then the landing
  if (v.z > 0) {
    v.vz -= 640 * dt; v.z += v.vz * dt; v.air += dt;
    v.x += v.vx * dt; v.y += v.vy * dt; v.a += i.steer * 0.5 * dt;
    vehWorld(v);
    if (v.z <= 0) {
      const hard = -v.vz; v.z = 0; v.vz = 0;
      if (!t.boat && surfaceAt(v.x, v.y) === 3) { if (mine && v.jump) stuntLanded(v, false); sinkVehicle(v); return; }
      dust(v.x, v.y, 8); sfxAt('thud', v.x, v.y); if (hard > 330) damageVehicle(v, (hard - 330) * 0.07, 'env');
      if (mine) { G.shake = Math.min(12, G.shake + hard / 45); if (v.jump) stuntLanded(v, true); }
      v.jump = null;
    }
    v.speed = v.vx * Math.cos(v.a) + v.vy * Math.sin(v.a);
    return;
  }
  const fx = Math.cos(v.a), fy = Math.sin(v.a);
  let vf = v.vx * fx + v.vy * fy, vl = -v.vx * fy + v.vy * fx;
  const surf = surfaceAt(v.x, v.y), up = v.up, perk = mine ? 1 + 0.06 * S.perks.lead : 1, hpK = v.hp < v.maxHp * 0.25 ? 0.72 : 1;
  let thr = i.thr, hb = i.hb, steer = i.steer;
  if (!v.npc && !mine) { thr = 0; hb = !t.boat; steer = 0; }
  if (v.dead) thr = Math.min(thr, 0);

  if (t.boat) {
    const wet = surf === 3 || W.tileAt(v.x, v.y) === T.BRIDGE, max = t.max * perk * hpK * (wet ? 1 : 0.12), acc = t.acc * perk * hpK;
    if (thr > 0) { if (vf < max) vf += acc * thr * dt * (1 - 0.5 * clamp(vf / max, 0, 1)); } else if (thr < 0) { if (vf > -max * 0.3) vf += acc * 0.8 * thr * dt; }
    vf -= vf * (wet ? 0.5 : 6) * dt; if (thr === 0 || hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (hb ? 160 : 24) * dt);
    const sp = Math.abs(vf);
    vl *= Math.exp(-t.grip * dt);
    v.a += steer * 2.3 * clamp(sp / 80, 0, 1) * (1 - 0.35 * clamp(sp / 440, 0, 1)) * Math.sign(vf) * dt;
    v.vx = fx * vf - fy * vl; v.vy = fy * vf + fx * vl; v.speed = vf; v.slip = Math.abs(vl);
    const ox = v.x, oy = v.y;
    v.x += v.vx * dt; v.y += v.vy * dt;
    if (sp > 70 && onScreen(v.x, v.y, 60)) { v.smokeT -= dt; if (v.smokeT <= 0) { v.smokeT = 0.05; const bx = -fx * t.len * 0.5, by = -fy * t.len * 0.5; decal({ k: 3, x: ox + bx, y: oy + by, x2: v.x + bx, y2: v.y + by, r: t.wid * 0.7 }); if (sp > 200 && rnd() < 0.5) part('splash', v.x + bx, v.y + by, -v.vx * 0.2 + (rnd() - 0.5) * 60, -v.vy * 0.2 + (rnd() - 0.5) * 60, 0.4, 3, '#e6f8f8', 1); } }
    vehWorld(v);
    if (!v.npc && !mine && Math.abs(v.vx) + Math.abs(v.vy) < 2) { v.vx = v.vy = 0; v.parked = true; }
    return;
  }
  if (surf === 3) { sinkVehicle(v); return; }
  const sK = surf === 0 ? 1 : Math.min(1, surf === 1 ? t.off : t.off * 0.72), wetK = G.rain > 0.3 && surf === 0 ? 0.82 : 1;
  let max = t.max * perk * hpK * sK * (1 + 0.07 * up.eng), acc = t.acc * perk * hpK * (1 + 0.09 * up.eng);
  if (i.nos && v.nitro > 0.02 && !v.dead) {
    v.nitro = Math.max(0, v.nitro - dt / (2.4 + up.nos * 0.9)); v.boost = 1; max *= 1.32; acc *= 2.1; thr = 1;
    if (mine) G.shake = Math.max(G.shake, 1.6);
  } else if (up.nos && v.nitro < 1) v.nitro = Math.min(1, v.nitro + dt / 30);
  if (thr > 0) { if (vf < max) vf += acc * thr * dt * (vf < 0 ? 2 : 1 - 0.55 * clamp(vf / max, 0, 1)); }
  else if (thr < 0) { if (vf > 8) vf += t.acc * 2.4 * thr * dt; else if (vf > -max * 0.38) vf += acc * 0.7 * thr * dt; }
  vf -= vf * (0.22 + (1 - sK) * 2.3) * dt;
  if (thr === 0) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 55 * dt);
  if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 260 * dt);
  const sp = Math.abs(vf), slip = Math.abs(vl), gripK = (surf === 0 ? 1 : 0.5 + 0.4 * sK) * wetK * (1 + 0.1 * up.tire);
  vl *= Math.exp(-(hb ? 1.6 : t.grip * gripK) * dt);
  const sf = clamp(sp / 110, 0, 1) * (1 - 0.5 * clamp(sp / 520, 0, 1));
  const na = v.a + steer * (hb ? 3.7 : 3.0) * sf * Math.sign(vf) * dt;
  v.vx = fx * vf - fy * vl; v.vy = fy * vf + fx * vl;
  v.a = na; v.speed = vf; v.slip = slip;
  const ox = v.x, oy = v.y;
  v.x += v.vx * dt; v.y += v.vy * dt;
  if (slip > 80 && sp > 50 && onScreen(v.x, v.y, 40)) {
    if (surf === 0) {
      const rx = -fx * t.len * 0.32, ry = -fy * t.len * 0.32, sx = -fy * t.wid * 0.38, sy = fx * t.wid * 0.38;
      decal({ k: 0, x: ox + rx + sx, y: oy + ry + sy, x2: v.x + rx + sx, y2: v.y + ry + sy });
      if (!t.bike) decal({ k: 0, x: ox + rx - sx, y: oy + ry - sy, x2: v.x + rx - sx, y2: v.y + ry - sy });
      if (mine && slip > 150) sfx('skid');
    } else if (rnd() < dt * 26) dust(v.x - fx * t.len * 0.4, v.y - fy * t.len * 0.4, 1, surf === 2 ? '#7a8a62' : W.tileAt(v.x, v.y) === T.SAND ? '#e0cf9c' : '#b8a888');
  } else if (surf !== 0 && sp > 170 && onScreen(v.x, v.y, 40) && rnd() < dt * 14) dust(v.x - fx * t.len * 0.4, v.y - fy * t.len * 0.4, 1, W.tileAt(v.x, v.y) === T.SAND ? '#e0cf9c' : '#a89a78');
  vehWorld(v);
  if (sp > 70) { vehProps(v, sp); if (sp > 150) vehRamps(v); }
  if (!v.npc && !mine && Math.abs(v.vx) + Math.abs(v.vy) < 1) { v.vx = v.vy = 0; v.parked = true; }
}

// Ramps: enough speed in the ramp's direction sends the car up.
function vehRamps(v) {
  const list = W.cR[clamp(Math.floor(v.y / CPX), 0, W.CHH - 1) * W.CW + clamp(Math.floor(v.x / CPX), 0, W.CW - 1)];
  for (const r of list) {
    const dx = v.x - r.x, dy = v.y - r.y, c = Math.cos(r.a), s = Math.sin(r.a), lx = dx * c + dy * s, ly = -dx * s + dy * c;
    if (Math.abs(lx) > 24 || Math.abs(ly) > 32) continue;
    const along = v.vx * c + v.vy * s;
    if (along < 150) continue;
    v.vz = clamp(along * 0.8, 130, 440); v.z = 1; v.air = 0; v.jump = { r, x0: v.x, y0: v.y };
    if (v === P.veh) sfx('swing');
    return;
  }
}
// Lamps, hydrants, bins and benches go flying.
function vehProps(v, sp) {
  const ci = clamp(Math.floor(v.y / CPX), 0, W.CHH - 1) * W.CW + clamp(Math.floor(v.x / CPX), 0, W.CW - 1), reach = v.t.wid / 2 + 7;
  const fxp = v.x + Math.cos(v.a) * v.t.len * 0.3 * Math.sign(v.speed || 1), fyp = v.y + Math.sin(v.a) * v.t.len * 0.3 * Math.sign(v.speed || 1);
  const hit = (o, lamp) => {
    if (o.dead || Math.abs(o.x - fxp) > reach || Math.abs(o.y - fyp) > reach) return;
    o.dead = true; G.broken.push(o);
    v.vx *= lamp ? 0.9 : 0.96; v.vy *= lamp ? 0.9 : 0.96;
    sparks(o.x, o.y, lamp ? 7 : 3); sfxAt(lamp ? 'crash' : 'tink', o.x, o.y, 0.6);
    for (let k = 0; k < 4; k++) part('spark', o.x, o.y, v.vx * 0.5 + (rnd() - 0.5) * 160, v.vy * 0.5 + (rnd() - 0.5) * 160, 0.5 + rnd() * 0.4, 2.6, lamp ? '#55585f' : o.k === 'hydrant' ? '#c4372c' : o.k === 'cone' ? '#e8792b' : '#5c5f52');
    if (o.k === 'hydrant') G.sprays.push({ x: o.x, y: o.y, t: 9 });
    if (lamp) damageVehicle(v, 2 + sp * 0.01, 'env');
    if (v === P.veh) { S.stats.smashed++; if (sp > 140) style('Smash', 20); }
  };
  for (const k of W.cK[ci]) hit(k, false);
  for (const l of W.cL[ci]) hit(l, true);
}

function vehWorld(v) {
  const o = v.t.len / 2 - v.t.wid / 2, r = v.t.wid / 2, fx = Math.cos(v.a), fy = Math.sin(v.a), mask = v.t.boat ? M_BOAT : M_CAR;
  for (let k = -1; k <= 1; k++) {
    const res = pushOut(v.x + fx * o * k, v.y + fy * o * k, r, mask);
    if (!res.hit) continue;
    v.x = res.x - fx * o * k; v.y = res.y - fy * o * k;
    const vn = v.vx * res.nx + v.vy * res.ny;
    if (vn < 0) {
      v.vx -= 1.25 * vn * res.nx; v.vy -= 1.25 * vn * res.ny;
      v.vx *= 0.97; v.vy *= 0.97;
      v.a += clamp((fx * res.ny - fy * res.nx) * k * -vn * 0.0006, -0.12, 0.12);
      if (-vn > 95) { damageVehicle(v, (-vn - 95) * (v.t.boat ? 0.05 : 0.085), 'env'); sparks(res.x - res.nx * r, res.y - res.ny * r, 5); sfxAt('crash', v.x, v.y, clamp(-vn / 400, 0.2, 1)); if (v === P.veh) G.shake = Math.min(12, G.shake + -vn / 60); }
    }
  }
  if (v.x < 80 || v.y < 80 || v.x > W.PW - 80 || v.y > W.PH - 80) { v.x = clamp(v.x, 80, W.PW - 80); v.y = clamp(v.y, 80, W.PH - 80); v.vx *= 0.5; v.vy *= 0.5; }
}

function collideVehicles() {
  const V = G.vehicles, pv = P.veh;
  for (let i = 0; i < V.length; i++) {
    const a = V[i];
    if (a.gone) continue;
    for (let j = i + 1; j < V.length; j++) {
      const b = V[j];
      if (b.gone || (a.parked && b.parked)) continue;
      const reach = (a.t.len + b.t.len) / 2 + 4, ddx = Math.abs(b.x - a.x), ddy = Math.abs(b.y - a.y);
      if (ddx > reach + 30 || ddy > reach + 30) continue;
      if (a.z > 14 || b.z > 14 || a.t.boat !== b.t.boat) continue;
      // a close pass at speed is worth style points
      if ((a === pv || b === pv) && G.time - (pv.missT || 0) > 0.5) { const o = a === pv ? b : a; if (o.npc && !o.wreck && G.time - (o.missT || -9) > 4 && Math.hypot(o.vx - pv.vx, o.vy - pv.vy) > 190 && Math.abs(pv.speed) > 210 && Math.hypot(ddx, ddy) < reach + 16) { o.missT = G.time; pv.missT = G.time; style('Near miss', 50); } }
      if (ddx > reach || ddy > reach) continue;
      const oa = a.t.len / 2 - a.t.wid / 2, ob = b.t.len / 2 - b.t.wid / 2, ra = a.t.wid / 2, rb = b.t.wid / 2;
      const ca = Math.cos(a.a), sa = Math.sin(a.a), cb = Math.cos(b.a), sb = Math.sin(b.a);
      let best = 0, nx = 0, ny = 0, ka = 0, kb = 0;
      for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) {
        const ex = b.x + cb * ob * q - (a.x + ca * oa * p), ey = b.y + sb * ob * q - (a.y + sa * oa * p), d = Math.hypot(ex, ey), pen = ra + rb - d;
        if (pen > best) { best = pen; nx = d > 0.01 ? ex / d : 1; ny = d > 0.01 ? ey / d : 0; ka = p; kb = q; }
      }
      if (best <= 0) continue;
      const ma = a.t.mass * (a.wreck ? 2 : 1), mb = b.t.mass * (b.wreck ? 2 : 1), tot = ma + mb;
      a.x -= nx * best * mb / tot; a.y -= ny * best * mb / tot; b.x += nx * best * ma / tot; b.y += ny * best * ma / tot;
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv >= 0) continue;
      const jimp = -1.3 * rv / (1 / ma + 1 / mb), imp = -rv;
      a.vx -= jimp / ma * nx; a.vy -= jimp / ma * ny; b.vx += jimp / mb * nx; b.vy += jimp / mb * ny;
      a.a -= clamp((ca * ny - sa * nx) * oa * ka * imp * 0.00005 * mb / tot, -0.2, 0.2);
      b.a += clamp((cb * ny - sb * nx) * ob * kb * imp * 0.00005 * ma / tot, -0.2, 0.2);
      a.parked = b.parked = false;
      if (imp > 70) {
        const dmg = (imp - 70) * 0.075, pl = a === pv || b === pv;
        damageVehicle(a, dmg * 2 * mb / tot, b === pv ? 'player' : 'env'); damageVehicle(b, dmg * 2 * ma / tot, a === pv ? 'player' : 'env');
        sparks((a.x + b.x) / 2, (a.y + b.y) / 2, 6); sfxAt('crash', a.x, a.y, clamp(imp / 400, 0.2, 1));
        if (pl) {
          G.shake = Math.min(12, G.shake + imp / 60);
          const o = a === pv ? b : a;
          if (isCop(o) && o.npc && imp > 130) crime(0.5, 1);
        }
      }
    }
  }
}

function vehiclesVsPeople() {
  for (const v of G.vehicles) {
    if (v.gone || v.z > 10 || v.t.boat) continue;
    const c = Math.cos(v.a), s = Math.sin(v.a), hl = v.t.len / 2, hw = v.t.wid / 2, sp = Math.hypot(v.vx, v.vy);
    const test = (p, isP) => {
      const dx = p.x - v.x, dy = p.y - v.y;
      if (Math.abs(dx) > hl + 12 || Math.abs(dy) > hl + 12) return;
      const lx = dx * c + dy * s, ly = -dx * s + dy * c, r = p.r;
      if (Math.abs(lx) > hl + r || Math.abs(ly) > hw + r) return;
      if (sp > 105 && v.vx * dx + v.vy * dy > 0 && !v.wreck) {
        const dmg = sp * 0.4 * (v.t.bike ? 0.5 : 1);
        if (isP) { if (G.time - P.hitT > 0.6) { P.hitT = G.time; hurtPlayer(dmg * 0.45); } }
        else { hurtPed(p, dmg, v === P.veh ? 'player' : 'env', true); p.x += v.vx * 0.06; p.y += v.vy * 0.06; }
        sfxAt('thud', v.x, v.y); v.vx *= 0.97; v.vy *= 0.97;
      }
      const px = hl + r - Math.abs(lx), py = hw + r - Math.abs(ly);
      if (py < px) { const g = ly >= 0 ? 1 : -1; p.x += -s * g * py; p.y += c * g * py; } else { const g = lx >= 0 ? 1 : -1; p.x += c * g * px; p.y += s * g * px; }
    };
    for (const p of G.peds) if (!p.dead && !p.gone) test(p, false);
    if (!P.veh && !P.dead && !P.swim) test(P, true);
  }
}
// Broken hydrants spray for a while.
function stepSprays(dt) {
  for (let i = G.sprays.length - 1; i >= 0; i--) {
    const s = G.sprays[i]; s.t -= dt;
    if (s.t <= 0) { G.sprays.splice(i, 1); continue; }
    if (onScreen(s.x, s.y, 40) && rnd() < dt * 40) { const a = rnd() * TAU, sp = 20 + rnd() * 60; part('splash', s.x, s.y, Math.cos(a) * sp, Math.sin(a) * sp - 20, 0.5 + rnd() * 0.3, 2.5 + rnd() * 2, '#cfeef2', 0.8); }
  }
}
