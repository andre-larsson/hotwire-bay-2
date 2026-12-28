'use strict';
// ---------------------------------------------------------------------------
// Vehicles: the types, effects, driving physics on road, dirt, water and in
// the air, and the collisions with the world, each other and people.
// ---------------------------------------------------------------------------
// off: how much of its speed a car keeps off the road. boat: lives on water. bike: the rider is exposed.
// gears: a combustion engine with that many gears (see gearbox). ev: electric, one gear, pulls hardest from a
// standstill. pedal: a bicycle, with legs for an engine. Neither: a scooter's belt drive, which never shifts.
// shift: seconds without drive during a gear change. kmh: what the speedometer multiplies px/s by (0.36 if absent).
const VTYPES = {
  compact:   { name: 'Pip',           len: 40, wid: 21, max: 330, acc: 250, grip: 7.5, hp: 90,  mass: 1,    value: 250,  off: 0.62, gears: 5 },
  sedan:     { name: 'Tern',          len: 46, wid: 22, max: 365, acc: 270, grip: 7,   hp: 110, mass: 1.15, value: 400,  off: 0.62, gears: 5 },
  taxi:      { name: 'Bay Cab',       len: 46, wid: 22, max: 365, acc: 270, grip: 7,   hp: 110, mass: 1.15, value: 300,  off: 0.62, gears: 4 },
  sports:    { name: 'Kestrel GT',    len: 46, wid: 22, max: 520, acc: 430, grip: 8.5, hp: 95,  mass: 1.05, value: 1500, off: 0.5,  gears: 6, shift: 0.13 },
  muscle:    { name: 'Brawler',       len: 48, wid: 23, max: 495, acc: 480, grip: 5.8, hp: 125, mass: 1.25, value: 1200, off: 0.55, gears: 4, shift: 0.24 },
  super:     { name: 'Peregrine',     len: 47, wid: 23, max: 640, acc: 530, grip: 9.5, hp: 90,  mass: 1,    value: 4200, off: 0.42, gears: 7, shift: 0.09 },
  suv:       { name: 'Ridgeback',     len: 49, wid: 24, max: 385, acc: 295, grip: 7,   hp: 165, mass: 1.6,  value: 700,  off: 0.88, gears: 5 },
  buggy:     { name: 'Sandflea',      len: 38, wid: 22, max: 410, acc: 390, grip: 7.5, hp: 80,  mass: 0.8,  value: 600,  off: 1,    gears: 4, shift: 0.16 },
  pickup:    { name: 'Burro',         len: 50, wid: 23, max: 340, acc: 240, grip: 6.5, hp: 140, mass: 1.4,  value: 380,  off: 0.82, gears: 5 },
  van:       { name: 'Haulier',       len: 52, wid: 24, max: 300, acc: 200, grip: 6,   hp: 150, mass: 1.6,  value: 450,  off: 0.6,  gears: 5, shift: 0.26 },
  truck:     { name: 'Oxcart',        len: 66, wid: 26, max: 275, acc: 170, grip: 5.5, hp: 230, mass: 2.4,  value: 600,  off: 0.6,  gears: 6, shift: 0.34 },
  bus:       { name: 'Bayliner',      len: 84, wid: 27, max: 260, acc: 150, grip: 5,   hp: 300, mass: 3.2,  value: 500,  off: 0.5,  gears: 5, shift: 0.34 },
  tractor:   { name: 'Old Ox',        len: 40, wid: 24, max: 175, acc: 180, grip: 7,   hp: 180, mass: 1.8,  value: 200,  off: 1,    gears: 3, shift: 0.4 },
  police:    { name: 'Patrol car',    len: 46, wid: 22, max: 470, acc: 400, grip: 8,   hp: 170, mass: 1.25, value: 0,    off: 0.62, gears: 5, shift: 0.16 },
  pursuit:   { name: 'Interceptor',   len: 46, wid: 22, max: 600, acc: 500, grip: 9,   hp: 150, mass: 1.2,  value: 0,    off: 0.55, gears: 6, shift: 0.12 },
  swat:      { name: 'Bulwark',       len: 56, wid: 26, max: 400, acc: 300, grip: 6.5, hp: 340, mass: 2.2,  value: 0,    off: 0.7,  gears: 5, shift: 0.28 },
  // electric: no gears
  ecity:     { name: 'Firefly',       len: 38, wid: 21, max: 345, acc: 300, grip: 8,   hp: 85,  mass: 1.05, value: 500,  off: 0.55, ev: true },
  esedan:    { name: 'Eel',           len: 47, wid: 22, max: 530, acc: 470, grip: 8.5, hp: 105, mass: 1.3,  value: 2400, off: 0.48, ev: true },
  epickup:   { name: 'Manta',         len: 51, wid: 24, max: 400, acc: 340, grip: 7,   hp: 175, mass: 1.8,  value: 1300, off: 0.85, ev: true },
  // two wheels with an engine
  bike:      { name: 'Wasp',          len: 30, wid: 11, max: 470, acc: 500, grip: 10,  hp: 55,  mass: 0.45, value: 900,  off: 0.6,  bike: true, gears: 6, shift: 0.1 },
  cruiser:   { name: 'Longhorn',      len: 34, wid: 12, max: 455, acc: 390, grip: 7.5, hp: 85,  mass: 0.62, value: 1000, off: 0.5,  bike: true, gears: 5, shift: 0.2 },
  dirtbike:  { name: 'Hornet',        len: 29, wid: 10, max: 420, acc: 480, grip: 9,   hp: 50,  mass: 0.38, value: 550,  off: 1,    bike: true, gears: 5, shift: 0.12 },
  scooter:   { name: 'Gnat',          len: 26, wid: 10, max: 300, acc: 290, grip: 9,   hp: 40,  mass: 0.3,  value: 180,  off: 0.55, bike: true },
  escooter:  { name: 'Moth',          len: 26, wid: 10, max: 320, acc: 360, grip: 9,   hp: 40,  mass: 0.32, value: 320,  off: 0.55, bike: true, ev: true },
  // two wheels with legs
  bicycle:   { name: 'Roadster',      len: 24, wid: 8,  max: 225, acc: 200, grip: 9.5, hp: 22,  mass: 0.14, value: 40,   off: 0.5,  bike: true, pedal: true, kmh: 0.17 },
  mtb:       { name: 'Goat',          len: 24, wid: 8,  max: 200, acc: 200, grip: 9.5, hp: 28,  mass: 0.15, value: 60,   off: 1,    bike: true, pedal: true, kmh: 0.17 },
  skiff:     { name: 'Skiff',         len: 34, wid: 16, max: 215, acc: 160, grip: 2.2, hp: 60,  mass: 0.6,  value: 200,  off: 0, boat: true },
  speedboat: { name: 'Marlin',        len: 52, wid: 20, max: 440, acc: 310, grip: 2.6, hp: 110, mass: 1.1,  value: 1800, off: 0, boat: true },
  jetski:    { name: 'Skeeter',       len: 31, wid: 13, max: 390, acc: 430, grip: 3.4, hp: 45,  mass: 0.35, value: 500,  off: 0, boat: true },
  pboat:     { name: 'Harbor patrol', len: 54, wid: 20, max: 410, acc: 340, grip: 2.8, hp: 160, mass: 1.2,  value: 0,    off: 0, boat: true },
};
const TRAFFIC_MIX = {
  downtown: [['sedan', 4], ['taxi', 3], ['sports', 1.2], ['compact', 2], ['van', 1], ['bus', 0.5], ['suv', 1], ['super', 0.25], ['bike', 0.5], ['ecity', 1.3], ['esedan', 0.7], ['scooter', 0.7], ['escooter', 0.6], ['bicycle', 0.5]],
  residential: [['compact', 4], ['sedan', 3], ['pickup', 2], ['van', 1], ['suv', 1.5], ['bike', 0.4], ['ecity', 1.5], ['epickup', 0.5], ['scooter', 0.6], ['bicycle', 0.9], ['mtb', 0.4]],
  industrial: [['truck', 3], ['van', 3], ['pickup', 3], ['sedan', 1], ['epickup', 0.6], ['cruiser', 0.4]],
  commercial: [['sedan', 3], ['compact', 3], ['taxi', 1.5], ['van', 1.5], ['sports', 0.6], ['pickup', 1], ['muscle', 0.6], ['bus', 0.4], ['suv', 1], ['ecity', 1], ['esedan', 0.4], ['scooter', 0.8], ['escooter', 0.5], ['bicycle', 0.5], ['cruiser', 0.3]],
  oldtown: [['compact', 4], ['sedan', 2], ['taxi', 1], ['van', 1], ['bike', 0.6], ['scooter', 1.5], ['escooter', 0.5], ['ecity', 0.8], ['bicycle', 1.2]],
  rural: [['pickup', 3.5], ['truck', 2.5], ['sedan', 2.5], ['suv', 2], ['van', 1.5], ['compact', 1.5], ['muscle', 1], ['bike', 0.8], ['sports', 0.5], ['bus', 0.4], ['tractor', 0.5], ['buggy', 0.4], ['cruiser', 0.7], ['dirtbike', 0.5], ['epickup', 0.6], ['esedan', 0.3]],
};
const CAR_COLORS = ['#e2574c', '#3f8fc4', '#fff3dc', '#3b3a5c', '#4fae8a', '#f0a03c', '#9a6fc0', '#b9bcc4', '#2fb6b0', '#e36a9a'];
const FIXED_COLOR = { taxi: '#ffc93c', police: '#fdfbf5', pursuit: '#2c3358', swat: '#33395a', pboat: '#fdfbf5', bus: '#3f8fc4', tractor: '#4fae8a' };
let _id = 1;
// Car alarms: a parked car of a type worth ALARM_VALUE or more wails and flashes for ALARM_T s when it is taken
// (carAlarm in 11-player.js). Cars only: no bikes, boats or police.
const ALARM_VALUE = 700, ALARM_T = 6;
const hasAlarm = v => !v.t.boat && !v.t.bike && !isCop(v) && v.t.value >= ALARM_VALUE;

// ---- effects ---------------------------------------------------------------
function part(k, x, y, vx, vy, life, size, col, grow) { if (G.particles.length < 520) G.particles.push({ k, x, y, vx, vy, life, max: life, size, col, grow: grow || 0 }); }
function smoke(x, y, dark) { part('smoke', x + (rnd() - 0.5) * 8, y + (rnd() - 0.5) * 8, (rnd() - 0.5) * 20, -12 - rnd() * 18, 0.8 + rnd() * 0.7, 5 + rnd() * 4, dark ? '#1d1c1c' : '#8d8d92', 1.6); }
function dust(x, y, n, col) { for (let i = 0; i < n; i++) part('smoke', x + (rnd() - 0.5) * 16, y + (rnd() - 0.5) * 16, (rnd() - 0.5) * 60, (rnd() - 0.5) * 60, 0.5 + rnd() * 0.6, 5 + rnd() * 5, col || '#b8a888', 1.4); }
function sparks(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = 60 + rnd() * 160; part('spark', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.15 + rnd() * 0.25, 1.6, '#ffd27a'); } }
function blood(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = 20 + rnd() * 70; part('blood', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.2 + rnd() * 0.25, 2, '#a3181d'); } }
function splash(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = 30 + rnd() * 120; part('splash', x, y, Math.cos(a) * s, Math.sin(a) * s, 0.4 + rnd() * 0.5, 3 + rnd() * 3, '#d6f2f2', 1); } }
function decal(d) { d.a = 1; G.decals.push(d); if (G.decals.length > 320) G.decals.shift(); }
function floater(x, y, text, col, size) { G.floaters.push({ x, y, text, col: col || '#fff8ea', life: 1.4, size: size || 15 }); }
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
  for (const v of G.vehicles) { if (v.gone) continue; const d = dist(x, y, v.x, v.y); if (d < rad && d > 1) { damageVehicle(v, dmg * 0.9 * (1 - d / rad * 0.7), team, x, y); v.vx += (v.x - x) / d * 140 / v.t.mass; v.vy += (v.y - y) / d * 140 / v.t.mass; v.parked = false; } }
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
    color: FIXED_COLOR[type] || rnd.pick(CAR_COLORS), up: { eng: 0, tire: 0, arm: 0, nos: 0 }, boost: 0,
    in: { thr: 0, steer: 0, hb: false, nos: false }, ai: null, npc: false, parked: false, fire: 0, wreck: false, wreckT: 0, gone: false, q: null, spot: -1, moor: -1, flash: 0, siren: false, smokeT: 0, dead: false, owned: false, gid: 0, tag: '', tagCol: '', knockT: 0,
    gear: 1, rpm: 0.15, shiftT: 0, nitro: t.pedal ? 1 : 0, radio: '', eng: 1, key: false, keyT: 0, crankT: 0, crankDur: 0, hot: false, idleT: 0, blipT: 0, dents: null };
  Object.assign(v, o);
  if (v.parked && !(o && o.eng != null)) v.eng = 0;   // a parked car stands with its engine off (engineStart)
  if (o && o.up) { v.up = Object.assign({ eng: 0, tire: 0, arm: 0, nos: 0 }, o.up); v.maxHp = t.hp * (1 + 0.25 * v.up.arm); if (!(o.hp > 0)) v.hp = v.maxHp; v.nitro = v.up.nos || t.pedal ? 1 : 0; }
  G.vehicles.push(v);
  return v;
}

// px, py: where it was hit, if anyone knows: a dent goes on the body there (dentAt), which drawDamage draws.
function damageVehicle(v, amt, team, px, py) {
  if (v.wreck || v.gone) return;
  if (px != null && amt > 1) dentAt(v, px, py, amt);
  if (amt > 0) v.cleanDrive = 0;
  if (v === P.veh) { amt *= (1 - 0.15 * S.perks.gear) * (G.quest && G.quest.cage || 1); questEvent('impact', amt); if (v.t.bike && amt > 5 && team !== 'player') hurtPlayer(amt * 0.5); if (amt > 6) styleBreak(); }
  if (v.noWreck) amt = Math.min(amt, Math.max(0, v.hp - 1));   // a story job's AI racer (leagueLeg in 12-story.js)
  v.hp -= amt; if (amt > 2) v.flash = 0.12;
  if (team === 'player' && v.npc && v.ai && v.ai.kind === 'traffic') v.ai.panic = 7;
  if (team === 'player' && v.npc && v.ai && v.ai.kind === 'chaser') v.ai.angry = true;
  if (v.hp <= 0 && !v.dead) { v.dead = true; if (!v.t.pedal) v.fire = v.t.boat ? 1.2 : 2.4; questEvent('vdead', v); if (team === 'player' && v !== P.veh) { S.stats.wrecked++; if (S.perks.scrap && rnd.chance(1 / 3)) dropScrap(v); if (P.veh) style('Wrecked', 150); } if (v.npc && v.ai && v.ai.kind === 'traffic') bailDriver(v); if (v.t.pedal) crumple(v); }
}
function dropScrap(v) {
  const guns = WORDER.filter(id => hasWeapon(id) && !WEAPONS[id].melee);
  const loot = guns.length && rnd.chance(0.5) ? { k: 'ammo', w: rnd.pick(guns) } : { k: 'cash', amt: rnd.int(40, 100) };
  G.pickups.push({ ...loot, x: v.x, y: v.y, life: 40 });
}
// Cosmetic damage: how bad it looks follows the car's health alone (drawDamage in 07-scene.js), and the dents only
// say where it shows, so a repair, a retry or a car from the garage need nothing kept in step. A dent is a point on
// the edge of the body in the car's own frame, nearest where the blow landed, with the damage it took there; blows
// within 9 px of one deepen it. At most DENTS; the deepest stay.
const DENTS = 7;
function dentAt(v, px, py, amt) {
  if (v.t.pedal) return;
  const c = Math.cos(v.a), s = Math.sin(v.a), dx = px - v.x, dy = py - v.y, hl = v.t.len / 2, hw = v.t.wid / 2;
  let lx = clamp(dx * c + dy * s, -hl, hl), ly = clamp(-dx * s + dy * c, -hw, hw);
  if (hl - Math.abs(lx) < hw - Math.abs(ly)) lx = Math.sign(lx || 1) * hl; else ly = Math.sign(ly || 1) * hw;   // onto the nearest edge
  const D = v.dents || (v.dents = []);
  for (const d of D) if (Math.abs(d.x - lx) + Math.abs(d.y - ly) < 9) { d.s += amt; return; }
  D.push({ x: lx, y: ly, s: amt, h: (v.id * 131 + D.length * 977) >>> 0 });
  if (D.length > DENTS) { D.sort((a, b) => b.s - a.s); D.length = DENTS; }
}
// A bicycle has nothing in it to burn. It folds up and throws its rider.
function crumple(v) {
  v.wreck = true; v.wreckT = 22; v.npc = false; v.ai = null; v.vx *= 0.3; v.vy *= 0.3;
  sparks(v.x, v.y, 4); sfxAt('crash', v.x, v.y, 0.5);
  if (P.veh === v) { P.veh = null; P.x = v.x; P.y = v.y; styleBreak(); hurtPlayer(10); toast('The bicycle is scrap. You are on foot.'); }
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
  if (P.veh === v) { navSea(v); P.veh = null; P.x = v.x; P.y = v.y; toast('The car is gone. Swim for it.'); hurtPlayer(10); styleBreak(); }
  v.gone = true;
}
function bailDriver(v) {
  if (isCop(v) || v.vip || v.t.boat) return;
  const s = sidePos(v, 1), d = makePed('civ', s.x, s.y, { state: 'flee', fleeT: 9, fx: v.x, fy: v.y });
  d.speed = 50; v.npc = false; v.ai = null; v.open = true;   // left with its door open: no lock to pick
}
// The automatic gearbox of a combustion engine. Each gear covers a band of speed. The pull is strongest in the
// middle of the band, fades toward the red line, and sags for a moment while the box changes gear.
// Returns the share of the engine's pull that reaches the wheels.
function gearbox(v, vf, thr, dt) {
  const t = v.t, n = t.gears, k = t.max * (1 + 0.07 * v.up.eng), top = g => k * (0.1 + 0.9 * g / n);
  if (vf < -4) { v.gear = -1; v.shiftT = 0; v.rpm = clamp(-vf / (top(1) * 1.3), 0.15, 1); return 1; }
  if (v.gear < 1) v.gear = 1;
  const r = vf / top(v.gear);
  if (v.shiftT > 0) { v.shiftT -= dt; v.rpm += (clamp(r, 0.15, 1) - v.rpm) * Math.min(1, dt * 12); return 0.45; }
  if (r > 0.95 && v.gear < n && thr > 0) shiftGear(v, 1);
  else if (v.gear > 1 && vf < top(v.gear - 1) * 0.72) shiftGear(v, -1);
  v.rpm = clamp(r, 0.15, 1.04);
  const q = Math.min(r, 1);
  return GEAR_PULL * (q < 0.7 ? 0.94 + 0.3 * q / 0.7 : 1.24 - 0.44 * (q - 0.7) / 0.3);
}
// How quickly a land vehicle gathers and sheds speed. ENGINE scales the pull and the drag together, so every
// top speed (on the road and off it) stays where it was and only the time to reach it changes: at 0.5 a car
// takes twice as long to get to speed as the figures in VTYPES alone would give. BRAKE is the pedal, as a
// multiple of the type's `acc`. Boats are left alone: their top speed comes from the balance of pull and water.
const ENGINE = 0.5, BRAKE = 1.8;
const GEAR_PULL = 1.15;   // makes up for the gear changes: a geared car covers a straight within 3% of the time it took before it had gears
function shiftGear(v, dir) {
  const t = v.t;
  v.gear += dir; v.shiftT = (t.shift || 0.2) * (dir > 0 ? 1 : 0.5);
  if (v === P.veh) { sfx('shift', dir > 0 ? 1 : 0.6); if (dir > 0) v.shiftUpT = G.time; }   // when it last changed up, for a PS5 controller's trigger
  if (dir > 0 && t.mass >= 1.4 && !t.ev && onScreen(v.x, v.y, 40)) smoke(v.x - Math.cos(v.a) * t.len * 0.5, v.y - Math.sin(v.a) * t.len * 0.5, t.mass > 2);
}
// ---- the engine: off, turning over on the starter, running ----------------------------------------------------
// v.eng: 0 off, 2 turning over (crankT seconds to go), 1 running. Traffic and everything the game drives runs. A
// parked car stands with its engine off, and getting into it with E (enterVehicle with 'key') leaves it off, the key
// out (v.key). The key has two positions. X turns it to the first (turnKey): the dial lights and the radio comes on.
// X again runs the starter (engineStart). The throttle held does both, KEY_T s apart. A petrol engine turns over on
// its starter (crankSound) for longer the more worn it is, and longer still hotwired after picking its lock (hot:
// sparks under the dash, and no key to turn), shaking the car (drawVehicle) until it catches with a rev and a puff
// of smoke; an electric motor is ready at once, with a chime. Standing still with nothing pressed for ENG_OFF_T s, or
// at X or a click on the dial (toggleEngine), it goes off, never during a job, and the key stays in the first
// position, so the radio plays on. The tools get into cars with enterVehicle alone, and those run at once, so that
// bots and the medal times see no starter.
const ENG_OFF_T = 30, ENG_BLIP = 0.6, KEY_T = 0.35;
const combustion = t => !t.ev && !t.pedal;
// The key is in its first position or beyond: the radio and the sat-nav have power.
const keyOn = v => !!v && (v.key || v.eng !== 0 || !!v.t.pedal);
function turnKey(v) {
  if (keyOn(v)) return;
  v.key = true; v.keyT = KEY_T;
  if (v === P.veh) { sfx('key'); rumble(0, 0.35, 60); startRadio(true); }
}
function engineStart(v, hot) {
  if (v.eng !== 0 || v.t.pedal) return;
  v.key = true;
  if (!combustion(v.t)) { v.eng = 1; if (v === P.veh) { sfx('ready'); rumble(0.12, 0.25, 130); } return; }
  v.eng = 2; v.hot = !!hot; v.idleT = 0;
  v.crankT = v.crankDur = (hot ? 0.95 : 0.45) + 0.6 * clamp(1 - v.hp / v.maxHp, 0, 1) + rnd() * 0.2;
  if (v === P.veh) { crankSound(v.crankDur); rumble(0.36, 0.2, 110); }   // the starter bites
}
function engineStop(v) {
  if (v.eng === 0 || v.t.pedal) return;
  v.eng = 0; v.key = true; v.idleT = 0; v.crankT = 0; v.blipT = 0;
  if (v === P.veh) sfx(combustion(v.t) ? 'engoff' : 'evoff');
}
// X, or a click on the dial: off when it runs and the car stands (or creeps); when it is off, the key to its first
// position, and from there the starter.
function toggleEngine() {
  const v = P.veh;
  if (!v || v.t.pedal || P.dead) return;
  if (v.eng === 0) { if (keyOn(v)) engineStart(v, false); else turnKey(v); }
  else if (v.eng === 1 && Math.abs(v.speed) < 25) { engineStop(v); tip('engine', sayFor('Engine off. Push the stick to start it.', 'Engine off. Press W or X to start it. It goes off by itself if you sit still for half a minute.', 'Engine off. ' + pb('R2') + ' or ' + pb('W') + ' starts it. It goes off by itself if you sit still for half a minute.')); }
}
function stepEngine(v, dt) {
  if (v.blipT > 0) v.blipT -= dt;
  if (v.keyT > 0) v.keyT -= dt;
  if (v.eng === 2) {
    v.crankT -= dt;
    if (v.hot && rnd() < dt * 16) { const fx = Math.cos(v.a), fy = Math.sin(v.a), lx = v.t.len * 0.12, ly = -v.t.wid * 0.18; part('spark', v.x + fx * lx - fy * ly, v.y + fy * lx + fx * ly, (rnd() - 0.5) * 60, (rnd() - 0.5) * 60, 0.12 + rnd() * 0.12, 1.3, '#ffe28a'); }
    if (v.crankT <= 0) {   // it catches
      v.eng = 1; v.blipT = ENG_BLIP; v.hot = false; v.rpm = 0.5;
      const fx = Math.cos(v.a), fy = Math.sin(v.a), bx = v.x - fx * v.t.len * 0.52, by = v.y - fy * v.t.len * 0.52, dark = v.hp < v.maxHp * 0.45;
      for (let k = 0; k < 4; k++) smoke(bx - fx * k * 3, by - fy * k * 3, dark);
      if (v === P.veh) { sfx('catch'); rumble(0.5, 0.4, 240); G.shake = Math.max(G.shake, 2); }
    }
    return;
  }
  if (v !== P.veh || v.eng !== 1 || v.t.pedal) return;
  if (Math.abs(v.speed) < 3 && !v.in.thr && !v.in.nos && !G.quest && !P.dead) { v.idleT += dt; if (v.idleT > ENG_OFF_T) { engineStop(v); tip('engineAuto', 'The engine went off by itself. ' + sayFor('Push the stick to start it.', 'Press W or X to start it.', pb('R2') + ' or ' + pb('W') + ' starts it.')); } }
  else v.idleT = 0;
}
function sidePos(v, sgn) { const k = v.t.wid / 2 + 13; return { x: v.x + Math.sin(v.a) * k * sgn, y: v.y - Math.cos(v.a) * k * sgn }; }

// The extra tank belongs to the driver. Never write it to an upgrade or a garage record.
const hasBoost = v => v.up.nos || v.t.pedal || S.perks.getaway;
const tankLevel = v => v.up.nos || v.t.pedal ? v.nitro : (v.extraTank ?? 1);
function stepVehicle(v, dt) {
  v.flash = Math.max(0, v.flash - dt); v.boost = 0;
  if (v.alarmT > 0) {   // two notes, up and down, twice a second, until it runs out: driving off does not stop it
    v.alarmT -= dt; v.alarmPh += dt;
    if (v.alarmPh >= 0.5 && !v.wreck) { v.alarmPh -= 0.5; sfxAt('alarm', v.x, v.y, 0.9); }
  }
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
  if (mine && S.perks.repair && !v.dead && v.hp > 0 && v.hp < v.maxHp && Math.abs(v.speed) > 40) {
    v.cleanDrive = (v.cleanDrive || 0) + dt;
    if (v.cleanDrive >= 6) v.hp = Math.min(v.maxHp, v.hp + v.maxHp * 0.02 * dt);
  }
  if (v.eng !== 1 || v.blipT > 0 || mine) stepEngine(v, dt);
  if (mine && v.eng === 0 && (i.thr > 0.1 || i.thr < -0.1 && v.speed < 8)) { if (!keyOn(v)) turnKey(v); else if (v.keyT <= 0) engineStart(v, false); }   // the throttle (or reverse) turns the key, then runs the starter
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
  const run = !mine || v.eng === 1 || t.pedal;   // only yours can be off: whatever the game drives runs, parked or not
  if (!run) thr = vf > 8 ? Math.min(thr, 0) : 0;   // off or turning over: the brakes work, nothing drives

  const extra = mine && S.perks.getaway;
  if (extra && !t.pedal && !up.nos) {
    v.extraTank ??= 1;
    if (i.nos && run && !v.dead && v.extraTank > 0.02) {
      v.extraTank = Math.max(0, v.extraTank - dt / 2); v.boost = 1; thr = 1;
    } else if (!i.nos) v.extraTank = Math.min(1, v.extraTank + dt / 30);
  }
  if (t.boat) {
    const wet = surf === 3 || W.tileAt(v.x, v.y) === T.BRIDGE, max = t.max * perk * hpK * (wet ? 1 : 0.12) * (v.boost ? 1.32 : 1), acc = t.acc * perk * hpK * (v.boost ? 2.1 : 1);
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
  const terrain = surf === 0 ? 1 : Math.min(1, surf === 1 ? t.off : t.off * 0.72);
  const sK = mine && S.perks.rally ? (1 + terrain) / 2 : terrain, wetK = G.wet > 0.35 && surf === 0 && !(G.quest && G.quest.ev) ? 0.82 : 1;
  let max = t.max * perk * hpK * sK * (1 + 0.07 * up.eng), acc = t.acc * ENGINE * perk * hpK * (1 + 0.09 * up.eng);
  if (v.boost) { max *= 1.32; acc *= 2.1; }
  if (mine && S.perks.stunt && v.stuntUntil > G.time) { max *= 1.2; acc *= 1.7; v.boost = 1; }
  if (t.pedal) {   // a bicycle sprints on its rider's legs: a short burst that comes back when you ease off
    if (i.nos && thr > 0 && v.nitro > 0.02 && !v.dead) { v.nitro = Math.max(0, v.nitro - dt / (extra ? 5.5 : 3.5)); max *= 1.25; acc *= 1.7; } else v.nitro = Math.min(1, v.nitro + dt / (i.nos ? 14 : 7));
  } else if (i.nos && run && v.nitro > 0.02 && !v.dead) {
    v.nitro = Math.max(0, v.nitro - dt / (2.4 + up.nos * 0.9 + (extra ? 2 : 0))); v.boost = 1; max *= 1.32; acc *= 2.1; thr = 1;
    if (mine) G.shake = Math.max(G.shake, 1.6);
  } else if (up.nos && v.nitro < 1) v.nitro = Math.min(1, v.nitro + dt / 30);
  // what the engine gives at this speed: a gearbox for combustion, one long pull for electric motors and legs
  let pull = 1;
  if (t.gears) pull = gearbox(v, vf, thr, dt);
  else { v.gear = vf < -4 ? -1 : 0; v.rpm = clamp(Math.abs(vf) / t.max, 0, 1); if (t.ev || t.pedal) pull = 1.36 - 0.62 * clamp(vf / max, 0, 1); }
  if (thr > 0) { if (vf < max) vf += acc * thr * dt * (vf < 0 ? 2 : (1 - 0.55 * clamp(vf / max, 0, 1)) * pull); }
  else if (thr < 0) { if (vf > 8) vf += t.acc * BRAKE * thr * dt; else if (vf > -max * 0.38) vf += acc * 0.7 * thr * dt; }
  vf -= vf * (0.22 + (1 - sK) * 2.3) * ENGINE * dt;
  if (thr === 0) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (t.ev ? 140 : 55) * dt);   // an electric motor brakes the car when you lift off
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
  if (sp > 130 && !t.bike && v.hp < v.maxHp * (1 - HANG_K) && rnd() < dt * 7 && onScreen(v.x, v.y, 40)) {   // the loose bumper (drawDamage) drags on the road
    const e = bumperEnd(v), cs = thash(v.id, 97) & 1 ? 1 : -1, lx = e * (t.len / 2 + 3), ly = -cs * 2;
    sparks(v.x + fx * lx - fy * ly, v.y + fy * lx + fx * ly, 2);
  }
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
    // the kick is generous enough that a plain car clears the quarry pond from the rally's short run-up
    v.vz = clamp(along * 0.9, 130, 440); v.z = 1; v.air = 0; v.jump = { r, x0: v.x, y0: v.y };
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
    if (lamp) damageVehicle(v, 2 + sp * 0.01, 'env', o.x, o.y);
    if (v === P.veh) { rumble(lamp ? 0.5 : 0.25, 0.4, lamp ? 160 : 90); S.stats.smashed++; if (sp > 140) style('Smash', 20); }
  };
  for (const k of W.cK[ci]) hit(k, false);
  for (const l of W.cL[ci]) hit(l, true);
}

function vehWorld(v) {
  const o = v.t.len / 2 - v.t.wid / 2, r = v.t.wid / 2, fx = Math.cos(v.a), fy = Math.sin(v.a), mask = v.t.boat ? M_BOAT : M_WHEELS;
  for (let k = -1; k <= 1; k++) {
    const res = pushOut(v.x + fx * o * k, v.y + fy * o * k, r, mask);
    if (!v.t.boat && !(v.z > 4)) pushProps(res, r, false);   // fountains
    if (!res.hit) continue;
    v.x = res.x - fx * o * k; v.y = res.y - fy * o * k;
    const vn = v.vx * res.nx + v.vy * res.ny;
    if (vn < 0) {
      v.vx -= 1.25 * vn * res.nx; v.vy -= 1.25 * vn * res.ny;
      v.vx *= 0.97; v.vy *= 0.97;
      v.a += clamp((fx * res.ny - fy * res.nx) * k * -vn * 0.0006, -0.12, 0.12);
      if (-vn > 95) { damageVehicle(v, (-vn - 95) * (v.t.boat ? 0.05 : 0.085), 'env', res.x - res.nx * r, res.y - res.ny * r); sparks(res.x - res.nx * r, res.y - res.ny * r, 5); sfxAt('crash', v.x, v.y, clamp(-vn / 400, 0.2, 1)); if (v === P.veh) G.shake = Math.min(12, G.shake + -vn / 60); }
    }
  }
  const b = v.t.boat && W.saltmere && W.saltmere.buoy;
  if (b) for (let k = -1; k <= 1; k++) {   // Saltmere's bell-buoy: a boat bumps off it, and it tolls
    const cx = v.x + fx * o * k, cy = v.y + fy * o * k, d = dist(cx, cy, b.x, b.y), rr2 = 12 + r;
    if (d >= rr2 || d < 0.01) continue;
    const nx = (cx - b.x) / d, ny = (cy - b.y) / d, vn = v.vx * nx + v.vy * ny;
    v.x += nx * (rr2 - d); v.y += ny * (rr2 - d);
    if (vn < 0) { v.vx -= 1.25 * vn * nx; v.vy -= 1.25 * vn * ny; if (-vn > 40) sfxAt('buoy', b.x, b.y, clamp(-vn / 250, 0.3, 1), 1600); }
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
        const hx = a.x + ca * oa * ka + nx * ra, hy = a.y + sa * oa * ka + ny * ra;   // where the two touch
        damageVehicle(a, dmg * 2 * mb / tot, b === pv ? 'player' : 'env', hx, hy); damageVehicle(b, dmg * 2 * ma / tot, a === pv ? 'player' : 'env', hx, hy);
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
        const dmg = sp * 0.4 * (v.t.pedal ? 0.15 : v.t.bike ? 0.5 : 1);
        if (isP) { if (G.time - P.hitT > 0.6) { P.hitT = G.time; hurtPlayer(dmg * 0.45); } }
        else { hurtPed(p, dmg, v === P.veh ? 'player' : 'env', true); p.x += v.vx * 0.06; p.y += v.vy * 0.06; }
        sfxAt('thud', v.x, v.y); v.vx *= 0.97; v.vy *= 0.97; if (v === P.veh) rumble(0.6, 0.3, 150);
      }
      const px = hl + r - Math.abs(lx), py = hw + r - Math.abs(ly);
      if (!isP) p.pushed = true;   // a walker counts it as a wall (pedWander, and a flight in stepPed)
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
