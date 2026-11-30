'use strict';
// ---------------------------------------------------------------------------
// People, weapons, bullets, grenades and pickups.
// ---------------------------------------------------------------------------
const WEAPONS = {
  fist:     { name: 'Fists',    melee: true, dmg: 14, rate: 0.34, range: 30 },
  bat:      { name: 'Bat',      melee: true, dmg: 36, rate: 0.44, range: 40, price: 120, rank: 1 },
  pistol:   { name: 'Pistol',   dmg: 24,  rate: 0.3,   spread: 0.035, speed: 1000, range: 520, price: 350,  rank: 1, pack: 36,  ammoPrice: 60 },
  smg:      { name: 'SMG',      dmg: 14,  rate: 0.085, spread: 0.085, speed: 1000, range: 460, price: 1400, rank: 3, pack: 120, ammoPrice: 140 },
  shotgun:  { name: 'Shotgun',  dmg: 13,  rate: 0.75,  spread: 0.2,   speed: 900,  range: 250, price: 1900, rank: 4, pack: 24,  ammoPrice: 120, pellets: 7 },
  grenade:  { name: 'Grenades', dmg: 130, rate: 0.9,   spread: 0.03,  speed: 420,  range: 330, price: 2600, rank: 5, pack: 6,   ammoPrice: 480, nade: true },
  rifle:    { name: 'Rifle',    dmg: 40,  rate: 0.15,  spread: 0.025, speed: 1300, range: 700, price: 4200, rank: 6, pack: 90,  ammoPrice: 260 },
  launcher: { name: 'Launcher', dmg: 160, rate: 1.3,   spread: 0.02,  speed: 560,  range: 800, price: 9000, rank: 8, pack: 6,   ammoPrice: 600, rocket: true },
};
const WORDER = ['fist', 'bat', 'pistol', 'smg', 'shotgun', 'grenade', 'rifle', 'launcher'];
const NPC_DMG = 0.4;   // enemies hit softer than you do

const PEDWALK = t => t === T.WALK || t === T.XWALK || t === T.PARK || t === T.PLAZA || t === T.DOCK;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const KIND = {
  civ:    { hp: 30,  run: 120 },
  vip:    { hp: 70,  run: 120, shirt: '#2c2c34', hat: '#3a3a44' },
  crew:   { hp: 90,  run: 170, shirt: '#26262b', hat: '#e8e8e8' },
  cop:    { hp: 70,  run: 128, shirt: '#27406e', hat: '#1b2a4a', weapon: 'pistol', pref: 170, acc: 0.2, rateK: 2.4 },
  swat:   { hp: 130, run: 122, shirt: '#1d2029', hat: '#2a2d38', weapon: 'smg', pref: 190, acc: 0.2, rateK: 2.2 },
  gang:   { hp: 60,  run: 132, hat: '#1c1c22', pref: 160, acc: 0.22, rateK: 2.6 },
  target: { hp: 120, run: 140, shirt: '#e8e4d8', hat: '#8a2f2f', weapon: 'pistol', pref: 170, acc: 0.2, rateK: 2.2 },
};
const isLaw = p => p.kind === 'cop' || p.kind === 'swat';
function makePed(kind, x, y, o) {
  const K = KIND[kind];
  const p = { id: _id++, kind, x, y, a: rnd() * TAU, r: 7, hp: K.hp, maxHp: K.hp, run: K.run, state: 'wander', t: 0, walk: rnd() * 6, moving: false, tx: x, ty: y, dir: rnd.int(0, 3),
    speed: rnd.range(36, 56), shirt: K.shirt || rnd.pick(SHIRT), skin: rnd.pick(SKIN), hair: rnd.pick(HAIR), hat: K.hat || null, weapon: K.weapon || null, pref: K.pref || 150, acc: K.acc || 0.2, rateK: K.rateK || 2.4,
    cd: rnd() * 1.2, dead: false, deadT: 0, gone: false, hostile: false, aggro: 0, q: null, home: null, stuck: 0, fleeT: 0, fx: 0, fy: 0, jit: 0, strT: 0, strDir: 0, punch: 0, ax: x, ay: y, ox: rnd.range(-11, 11), oy: rnd.range(-11, 11), boarded: false, diveT: 0, downT: 0, dvx: 0, dvy: 0, lookT: 0 };
  Object.assign(p, o);
  if (o && o.hp) p.maxHp = o.hp;
  G.peds.push(p);
  return p;
}
function spawnGang(n, x, y, dId, q, tier, o) {
  const out = [], col = dId >= 0 ? W.districts[dId].gang.color : '#6b5236';
  for (let i = 0; i < n; i++) {
    const s = freeSpotNear(x, y, 50 + n * 9), r = rnd();
    const weapon = tier <= 0 ? (r < 0.55 ? null : 'pistol') : tier === 1 ? (r < 0.15 ? null : 'pistol') : tier === 2 ? (r < 0.65 ? 'pistol' : 'smg') : (r < 0.3 ? 'pistol' : r < 0.75 ? 'smg' : 'shotgun');
    out.push(makePed('gang', s.x, s.y, Object.assign({ shirt: col, weapon, hp: 55 + Math.min(tier, 6) * 10, state: 'guard', hostile: false, aggro: 250, q, ax: s.x, ay: s.y, pref: weapon === 'shotgun' ? 110 : 160 }, o)));
  }
  return out;
}

function pedMove(p, tx, ty, sp, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 1) { p.moving = false; _po.hit = false; return d; }
  p.a += clamp(angDiff(p.a, Math.atan2(dy, dx)), -10 * dt, 10 * dt);
  const st = Math.min(d, sp * dt), o = pushOut(p.x + dx / d * st, p.y + dy / d * st, p.r, M_PED);
  p.x = o.x; p.y = o.y; p.moving = true; p.walk += sp * dt * 0.14;
  return d;
}
function pickWander(p) {
  const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE), ok = [];
  for (let i = 0; i < 4; i++) if (i !== (p.dir + 2) % 4 && PEDWALK(W.tile(tx + DIRS[i][0], ty + DIRS[i][1]))) ok.push(i);
  let dir = (p.dir + 2) % 4;
  if (ok.includes(p.dir) && rnd() < 0.78) dir = p.dir; else if (ok.length) dir = rnd.pick(ok);
  else if (!PEDWALK(W.tile(tx + DIRS[dir][0], ty + DIRS[dir][1]))) {   // stranded on a road or lawn: head for the nearest pavement
    let bd = 99;
    for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) if (PEDWALK(W.tile(tx + xx, ty + yy)) && Math.abs(xx) + Math.abs(yy) < bd) { bd = Math.abs(xx) + Math.abs(yy); p.tx = (tx + xx + 0.5) * TILE; p.ty = (ty + yy + 0.5) * TILE; }
    if (bd < 99) return;
  }
  p.dir = dir; p.tx = (tx + DIRS[dir][0] + 0.5) * TILE + p.ox; p.ty = (ty + DIRS[dir][1] + 0.5) * TILE + p.oy;
}
function pedWander(p, dt, sp) {
  const d = pedMove(p, p.tx, p.ty, sp || p.speed, dt);
  if (_po.hit) p.stuck += dt;
  if (d < 4 || p.stuck > 0.8) { p.stuck = 0; pickWander(p); }
}
function pedCombat(p, dt) {
  const tx = P.x, ty = P.y, d = dist(p.x, p.y, tx, ty), wd = p.weapon ? WEAPONS[p.weapon] : null;
  if (!wd) {
    pedMove(p, tx, ty, p.run, dt);
    if (d < 23 && !P.veh && !P.swim && p.cd <= 0) { p.cd = 0.95; p.punch = 0.16; hurtPlayer(6); sfxAt('punch', p.x, p.y); }
    return;
  }
  const see = d < 560 && losClear(p.x, p.y, tx, ty);
  if (!see || d > p.pref + 50) pedMove(p, tx, ty, p.run, dt);
  else if (d < p.pref - 70) pedMove(p, p.x * 2 - tx, p.y * 2 - ty, p.run * 0.7, dt);
  else {
    p.strT -= dt;
    if (p.strT <= 0) { p.strT = rnd.range(0.6, 1.6); p.strDir = rnd.pick([-1, 0, 1]); }
    if (p.strDir) { const a = Math.atan2(ty - p.y, tx - p.x) + Math.PI / 2 * p.strDir; pedMove(p, p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30, p.run * 0.5, dt); } else p.moving = false;
  }
  if (see && d < wd.range * 0.9) {
    const aim = Math.atan2(ty - p.y, tx - p.x);
    p.a = aim;
    if (p.cd <= 0) { fire(p, wd, aim + (rnd() - 0.5) * p.acc, isLaw(p) ? 'cop' : 'gang'); p.cd = wd.rate * rnd.range(p.rateK, p.rateK * 1.7) + 0.25; }
  }
}
// A bystander in the way of a fast car throws themselves clear. The cars that count are yours and the ones
// that chase or race you: ordinary traffic brakes for people instead. Anyone in its path jumps, and at highway
// speed so do the people it would only brush past. Not everybody sees it coming, least of all from behind.
function carComing(p) {
  for (const v of G.fast) {
    const dx = p.x - v.x, dy = p.y - v.y, sp = Math.hypot(v.vx, v.vy), ux = v.vx / sp, uy = v.vy / sp;
    const along = dx * ux + dy * uy, side = -dx * uy + dy * ux;
    if (along < 0 || along > v.t.len / 2 + sp * 0.62 || Math.abs(side) > v.t.wid / 2 + (sp > 300 ? 22 : 10)) continue;
    p.lookT = 1.1;
    const behind = Math.cos(p.a) * ux + Math.sin(p.a) * uy > 0.3;   // walking the same way as the car: it is at their back
    if (rnd() > (behind ? 0.55 : 0.88)) return;
    const g = Math.abs(side) < 3 ? (rnd() < 0.5 ? 1 : -1) : Math.sign(side), k = rnd.range(215, 275);
    p.dvx = -uy * g * k + ux * 40; p.dvy = ux * g * k + uy * 40; p.diveT = 0.3; p.a = Math.atan2(p.dvy, p.dvx); p.fx = v.x; p.fy = v.y;
    return;
  }
}
function stepPed(p, dt) {
  if (p.dead) { p.deadT += dt; if (p.deadT > 26) p.gone = true; return; }
  p.cd -= dt; p.t += dt; p.punch = Math.max(0, p.punch - dt);
  if (p.diveT > 0) {   // in the air, then face down on the pavement for a moment
    p.diveT -= dt;
    const o = pushOut(p.x + p.dvx * dt, p.y + p.dvy * dt, p.r, M_PED);
    p.x = o.x; p.y = o.y; p.moving = false;
    if (p.diveT <= 0) { p.downT = rnd.range(0.55, 1); sfxAt('thud', p.x, p.y); }
    return;
  }
  if (p.downT > 0) {
    p.downT -= dt; p.moving = false;
    if (p.downT <= 0 && (p.state === 'wander' || p.state === 'flee')) { p.state = 'flee'; p.fleeT = rnd.range(2.5, 4.5); p.jit = 0; }   // up, and away from the road
    return;
  }
  if (p.kind === 'civ' && !p.q && G.fast.length && (p.lookT -= dt) <= 0) carComing(p);
  const d = dist(p.x, p.y, P.x, P.y);
  if (p.state === 'flee') {
    p.fleeT -= dt;
    const a = Math.atan2(p.y - p.fy, p.x - p.fx) + p.jit;
    pedMove(p, p.x + Math.cos(a) * 60, p.y + Math.sin(a) * 60, p.speed * 2.7, dt);
    if (_po.hit) p.jit = clamp(p.jit + (rnd() - 0.5) * 3 * dt * 20, -1.6, 1.6);
    if (p.kind === 'target' && d < 500) { p.fx = P.x; p.fy = P.y; p.fleeT = 2; }
    if (p.fleeT <= 0) { p.state = 'wander'; p.jit = 0; pickWander(p); }
    return;
  }
  switch (p.kind) {
    case 'cop': case 'swat': {
      const h = G.heat;
      if (h.level < 1 || P.dead || (d > 640 && !p.home)) { if (p.home && h.level < 1 && !onScreen(p.x, p.y, 40)) p.gone = true; pedWander(p, dt); return; }
      if (h.level >= 2 || p.kind === 'swat') pedCombat(p, dt); else pedMove(p, P.x, P.y, p.run, dt);
      if (h.level <= 2 && !P.swim && (P.veh ? d < 42 && Math.abs(P.veh.speed) < 45 && !P.veh.t.boat : d < 25)) G.arrest += dt * 1.6;
      return;
    }
    case 'gang': case 'target': {
      if (!p.hostile) {
        if (p.aggro && d < p.aggro && !P.dead && (p.q || G.heat.level > 0) && losClear(p.x, p.y, P.x, P.y)) { p.hostile = true; rally(p); }
        if (p.t > 2.5) { p.t = rnd() * 1.5; p.tx = p.ax + rnd.range(-34, 34); p.ty = p.ay + rnd.range(-34, 34); }
        if (pedMove(p, p.tx, p.ty, 30, dt) < 3) p.moving = false;
        return;
      }
      if (P.dead || d > 950) { p.hostile = false; return; }
      if (p.kind === 'target' && !p.boss && p.hp < p.maxHp * 0.45) { p.state = 'flee'; p.fleeT = 2; p.fx = P.x; p.fy = P.y; return; }
      pedCombat(p, dt);
      return;
    }
  }
  switch (p.state) {
    case 'wait': p.moving = false; if (d < 300) p.a += clamp(angDiff(p.a, Math.atan2(P.y - p.y, P.x - p.x)), -4 * dt, 4 * dt); break;
    case 'toCar': {
      const v = p.car;
      if (!v || v.gone || v.wreck) { p.state = 'wait'; break; }
      if (pedMove(p, v.x, v.y, p.run, dt) < v.t.len / 2 + 12) { p.boarded = true; p.gone = true; sfxAt('door', p.x, p.y); }
      break;
    }
    case 'brawl': {
      p.fleeT -= dt; pedMove(p, P.x, P.y, 125, dt);
      if (d < 23 && !P.veh && !P.swim && p.cd <= 0) { p.cd = 0.9; p.punch = 0.16; hurtPlayer(6); sfxAt('punch', p.x, p.y); }
      if (p.fleeT <= 0 || P.dead || d > 400) { p.state = 'flee'; p.fleeT = 6; p.fx = P.x; p.fy = P.y; }
      break;
    }
    case 'leave': pedWander(p, dt, 70); if (p.t > 4 && !onScreen(p.x, p.y, 30)) p.gone = true; break;
    default: pedWander(p, dt);
  }
}
function rally(p) { for (const o of G.peds) if (!o.dead && (o.kind === 'gang' || o.kind === 'target') && o.q === p.q && dist(o.x, o.y, p.x, p.y) < 420) o.hostile = true; }

// Gunfire and explosions scare bystanders and spook traffic.
function alarm(x, y, rad, team) {
  for (const p of G.peds) {
    if (p.dead || p.state === 'flee' || dist(p.x, p.y, x, y) > rad) continue;
    if (p.kind === 'civ' && p.state !== 'brawl') { p.state = 'flee'; p.fleeT = rnd.range(5, 9); p.fx = x; p.fy = y; }
    else if ((p.kind === 'gang' || p.kind === 'target') && team === 'player' && !p.hostile && dist(p.x, p.y, x, y) < rad * 0.7) { p.hostile = true; }
  }
  for (const v of G.vehicles) if (v.npc && v.ai && (v.ai.kind === 'traffic' || v.ai.kind === 'sail') && dist(v.x, v.y, x, y) < rad) v.ai.panic = Math.max(v.ai.panic, 5);
}

function hurtPed(p, dmg, team, runover) {
  if (p.dead) return;
  p.hp -= dmg; blood(p.x, p.y, runover ? 8 : 4);
  if (team === 'player') {
    if (isLaw(p)) crime(1.1, 1);
    else if (p.kind === 'gang' || p.kind === 'target') { p.hostile = true; rally(p); }
    else if (p.hp > 0) { crime(0.35, 0.15); if (p.kind === 'civ') { if (!runover && rnd.chance(0.18)) { p.state = 'brawl'; p.fleeT = 7; } else { p.state = 'flee'; p.fleeT = 8; p.fx = P.x; p.fy = P.y; } } }
  }
  if (p.hp <= 0) killPed(p, team, runover);
}
// Bystanders carry nothing worth taking, and nobody who was run over drops cash: hurting people on the
// pavement never pays. Gang members and marked targets do drop it, when they go down in a fight.
function killPed(p, team, runover) {
  p.dead = true; p.deadT = 0; p.moving = false; decal({ k: 1, x: p.x, y: p.y, r: 9 + rnd() * 5 });
  const drop = (k, o) => G.pickups.push(Object.assign({ k, x: p.x + rnd.range(-10, 10), y: p.y + rnd.range(-10, 10), life: 40 }, o));
  const lucky = 1 + 0.25 * S.perks.deep;
  if (p.kind === 'civ') { /* nothing */ }
  else if (p.kind === 'gang') { if (!runover) drop('cash', { amt: Math.round(rnd.range(30, 110) * lucky) }); if (p.weapon && rnd.chance(0.55)) drop('ammo', { w: p.weapon }); if (rnd.chance(0.2)) drop('med', {}); }
  else if (isLaw(p)) { if (rnd.chance(0.6)) drop('ammo', { w: p.weapon }); if (rnd.chance(p.kind === 'swat' ? 0.4 : 0.1)) drop('armor', {}); }
  else if (p.kind === 'target' && !runover) drop('cash', { amt: Math.round(rnd.range(150, 380) * lucky) });
  if (team === 'player') {
    S.stats.kills++;
    if (isLaw(p)) crime(1.6, 1, 3);
    else if (p.kind === 'civ' || p.kind === 'vip' || p.kind === 'crew') crime(1, 0.35);
    else addXp(4);
  }
  sfxAt('thud', p.x, p.y);
  questEvent('kill', p);
}

// ---- bullets, grenades and pickups -------------------------------------------
function fire(src, wd, ang, team) {
  const mx = src.x + Math.cos(ang) * 13, my = src.y + Math.sin(ang) * 13, k = team === 'player' ? 1 + 0.12 * S.perks.sharp : NPC_DMG;
  for (let i = 0; i < (wd.pellets || 1); i++) {
    const a = ang + (rnd() - 0.5) * 2 * wd.spread;
    G.bullets.push({ x: mx, y: my, vx: Math.cos(a) * wd.speed, vy: Math.sin(a) * wd.speed, life: wd.range / wd.speed, max: wd.range / wd.speed, dmg: wd.dmg * k, team, rocket: !!wd.rocket, nade: !!wd.nade, h: 0, src });
  }
  if (wd.nade) { sfxAt('swing', src.x, src.y); return; }
  part('flash', mx, my, 0, 0, 0.06, 26, '#fff');
  sfxAt(wd.rocket ? 'rocket' : wd.pellets ? 'shotgun' : 'shot', src.x, src.y);
  alarm(src.x, src.y, 380, team);
}
function stepBullets(dt) {
  const B = G.bullets, hl = G.heli;
  outer: for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i];
    const kill = boom => { if ((b.rocket || b.nade) && boom !== false) explode(b.x, b.y, b.nade ? 105 : 115, b.dmg, b.team); B[i] = B[B.length - 1]; B.pop(); };
    b.life -= dt;
    if (b.life <= 0) { kill(); continue; }
    if (b.nade) { const k = b.life / b.max; b.h = Math.sin(k * Math.PI) * 26; b.vx *= Math.exp(-0.9 * dt); b.vy *= Math.exp(-0.9 * dt); }
    for (let s = 0; s < 2; s++) {
      b.x += b.vx * dt / 2; b.y += b.vy * dt / 2;
      if (b.rocket && rnd() < 0.5) smoke(b.x, b.y, false);
      if (M_CAR[W.tileAt(b.x, b.y)]) { if (b.nade) { b.x -= b.vx * dt / 2; b.y -= b.vy * dt / 2; b.vx *= -0.4; b.vy *= -0.4; continue; } sparks(b.x, b.y, 3); kill(); continue outer; }
      if (hl && b.team === 'player' && !b.nade) { const dx = b.x - hl.x, dy = b.y - hl.y; if (dx * dx + dy * dy < 1300) { if (b.rocket) kill(); else { hurtHeli(b.dmg * 0.6); kill(false); } continue outer; } }
      if (b.nade && b.h > 9) continue;
      for (const v of G.vehicles) {
        if (v.gone || b.src === v || (b.src === P && v === P.veh)) continue;
        const dx = b.x - v.x, dy = b.y - v.y, hlf = v.t.len / 2;
        if (Math.abs(dx) > hlf + 4 || Math.abs(dy) > hlf + 4) continue;
        const c = Math.cos(v.a), sn = Math.sin(v.a), lx = dx * c + dy * sn, ly = -dx * sn + dy * c;
        if (Math.abs(lx) > hlf + 1 || Math.abs(ly) > v.t.wid / 2 + 1) continue;
        if (!b.rocket && !b.nade) { damageVehicle(v, b.dmg * 0.5, b.team); sparks(b.x, b.y, 3); sfxAt('tink', b.x, b.y, 0.5); }
        if (b.team === 'player' && v.npc && isCop(v)) crime(0.8, 1);
        if (v === P.veh && b.team !== 'player' && rnd.chance(v.t.bike || v.t.boat ? 0.5 : 0.25)) hurtPlayer(b.dmg * 0.5);
        kill(); continue outer;
      }
      for (const p of G.peds) {
        if (p.dead || p.gone || p === b.src) continue;
        if (b.team === 'cop' && isLaw(p)) continue;
        if (b.team === 'gang' && (p.kind === 'gang' || p.kind === 'target')) continue;
        const dx = b.x - p.x, dy = b.y - p.y;
        if (dx * dx + dy * dy > 90) continue;
        if (!b.rocket && !b.nade) hurtPed(p, b.team === 'player' ? b.dmg : b.dmg / NPC_DMG, b.team);
        kill(); continue outer;
      }
      if (b.team !== 'player' && !P.dead && !P.veh) { const dx = b.x - P.x, dy = b.y - P.y; if (dx * dx + dy * dy < 95) { if (!b.rocket) hurtPlayer(b.dmg * (P.swim ? 0.6 : 1)); kill(); continue outer; } }
    }
  }
}
function stepPickups(dt) {
  const reach = P.veh ? 34 : 22;
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const p = G.pickups[i];
    p.life -= dt;
    let take = !P.dead && dist(p.x, p.y, P.x, P.y) < (p.k === 'crate' || p.k === 'bag' ? 46 : reach);
    if (take) {
      if (p.k === 'cash') { addCash(p.amt); floater(p.x, p.y - 10, '+' + fmtCash(p.amt), '#8ff0a8'); sfx('cash'); }
      else if (p.k === 'ammo') { const w = S.weapons[p.w] ? p.w : 'pistol'; if (S.weapons[w]) { const n = Math.round(WEAPONS[w].pack / 3 * (1 + 0.25 * S.perks.deep)); S.ammo[w] += n; floater(p.x, p.y - 10, '+' + n + ' ' + WEAPONS[w].name, '#ffe08a'); sfx('pick'); } else take = false; }
      else if (p.k === 'med') { if (P.hp < P.maxHp) { P.hp = Math.min(P.maxHp, P.hp + 40); floater(p.x, p.y - 10, '+40 health', '#ff9a9a'); sfx('pick'); } else take = false; }
      else if (p.k === 'armor') { if (P.armor < 100) { P.armor = Math.min(100, P.armor + 50); floater(p.x, p.y - 10, '+50 armor', '#9cc0ee'); sfx('pick'); } else take = false; }
      else if (p.k === 'crate' || p.k === 'bag') { if (p.boat && !(P.veh && P.veh.t.boat)) take = false; else { sfx('cash'); floater(p.x, p.y - 14, p.k === 'bag' ? 'Got the bag' : 'Crate aboard', '#ffe08a', 17); questEvent('pickup', p); } }
    }
    if (take || p.life <= 0) G.pickups.splice(i, 1);
  }
  if (!P.dead) for (const t of W.tapes) if (!S.tapes[t.id] && Math.abs(t.x - P.x) < 30 && Math.abs(t.y - P.y) < 30) collectTape(t);
}
