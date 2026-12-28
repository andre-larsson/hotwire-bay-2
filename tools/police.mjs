// The police: checks that they know only what they have seen, and measures how a chase ends.
//   node tools/drive.mjs tools/police.mjs [seed] [--part rules|hide|drive]
// The parts do not depend on each other: run them at the same time to save time. Without --part it does all three.
// First the rules: officers and new cars go to the place you were last seen and not to you, the cars share out the
// circle they search, roadblocks stand on its edge from heat 3, a crime behind a wall is not seen, a look takes a
// moment, one who half saw you comes to look, and another car is known only from close by. Then the odds, printed:
// hiding still in a car, the same car or another; and driving off with a bot that plays the chase as a person would:
// it turns off away from the police, leaves the ring, and stops where none of them is near. "First try" counts the
// chases in which they never saw it again: the user found getting away too easy (2026-12-28) when that was most of them.
export default async ({ evaluate, sleep, shot }) => {
  const seed = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : 'harbor';
  const pi = process.argv.indexOf('--part'), only = pi > 0 ? process.argv[pi + 1] : '', part = k => !only || only === k;
  const ev = s => evaluate(`(() => { try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  let bad = 0;
  const check = (name, v, ok) => { const f = typeof v === 'string' && v.startsWith('ERR') || !ok(v); if (f) bad++; console.log((f ? 'FAIL ' : 'ok   ') + name.padEnd(24), typeof v === 'string' ? v : JSON.stringify(v)); };
  await evaluate(`document.getElementById("seedIn").value=${JSON.stringify(seed)}; document.getElementById("btnNew").click()`);
  await sleep(800);
  await evaluate('askLead = () => {}; if (!document.getElementById("overlay").hidden) document.querySelector("#panel [data-act=introskip], #panel .x").click()');
  await ev(`__hb.weather(0); G.god = true; G.paused = true; window.__err = []; addEventListener('error', e => __err.push(e.message));
    const zoom = () => { G.cam.x = P.x; G.cam.y = P.y; for (let i = 0; i < 40; i++) stepCamera(0.05); };
    window.clear = (x, y, L) => { if (P.veh) exitVehicle(); clearStreets(); G.heliT = 0; G.quest = null; G.waypoint = null; IN.k = {}; Object.assign(P, { x, y, dead: false, hp: P.maxHp, swim: false, moving: false, spd: 0 }); G.arrest = 0; G.clock = 720; G.polT = 1; G.blockT = 9; G.spawnT = 0; resetHunt(); G.heat.v = G.heat.level = 0; zoom(); };
    window.ride = (type, color, o) => { const v = makeVehicle(type, P.x, P.y, 0, Object.assign({ owned: true, color }, o)); v.hp = v.maxHp = 1e6; enterVehicle(v); zoom(); return v; };
    // heat L, last seen at (x, y) in what you are in, with two cars there and the search begun
    window.lost = (L, x, y, n) => { const h = G.heat; addHeat(L, L); h.v = h.level = L; h.lastX = x; h.lastY = y; h.dir = null; h.search = false; for (let k = 0; k < (n == null ? 2 : n); k++) startPolice(makeVehicle('police', x + k * 60, y, 0)); startSearch(); };
    window.tick = () => { step(1 / 30); G.arrest = Math.min(G.arrest, 1); P.hp = P.maxHp; };
    window.law = () => { const o = []; eachEye(u => o.push(u)); return o; };
    // hiding places: parking spots, one in each district, and for each a junction out of sight between r0 and r1 px off
    window.spots = []; for (const s of W.spots) if (s.d >= 0 && !spots.some(q => q.d === s.d)) spots.push(s);
    window.junction = (s, r0, r1) => W.nodes.find(n => { const d = dist(n.x, n.y, s.x, s.y); return d > r0 && d < r1 && !losClear(n.x, n.y, s.x, s.y); });
    window.hides = spots.filter(s => junction(s, 550, 800)).slice(0, 10);`);

  // ---- the rules
  if (part('rules')) {
  check('they go to the place', await ev(`const o = { runs: 0, n: 0, bad: 0 };
    for (const s of hides) { const j = junction(s, 550, 800); clear(s.x, s.y); ride('sedan', '#e2574c'); lost(2, j.x, j.y, 2); o.runs++;
      for (let i = 0; i < 400; i++) { tick(); if (!G.heat.level || G.heat.seen) break; for (const v of G.vehicles) if (v.ai && v.ai.kind === 'police' && v.ai.goal) { o.n++; if (!v.ai.goal.look && dist(v.ai.goal.x, v.ai.goal.y, G.heat.lastX, G.heat.lastY) > G.heat.cap + 70) o.bad++; } for (const p of G.peds) if (isLaw(p) && p.sg && !p.sg.look && dist(p.sg.x, p.sg.y, G.heat.lastX, G.heat.lastY) > 430) o.bad++; } }
    return o`), r => r.n > 200 && r.bad === 0);
  check('share out the circle', await ev(`const s = hides[1], j = junction(s, 550, 800); clear(s.x, s.y); lost(4, j.x, j.y, 4); G.heat.desc = { type: 'van', color: '#3f8fc4' }; G.polT = 1e9; G.heliT = 1e9; G.spawnT = 1e9; G.heat.sT = 5; stepSearch(0.01); P.x = 200; P.y = 200; const gap = [];
    const cars = G.vehicles.filter(v => v.ai && v.ai.kind === 'police'); for (let i = 0; i < 90 && (i < 5 || cars.some(v => !v.ai.goal)); i++) stepWorld(1 / 30); const g = cars.map(v => v.ai.goal).filter(Boolean); for (const a of g) gap.push(Math.round(Math.min(...g.filter(b => b !== a).map(b => dist(a.x, a.y, b.x, b.y))))); return { cars: g.length, first: g.filter(a => a.first).length, gap }`), r => r.cars === 4 && r.first <= 1 && r.gap.every(d => d > 200));
  check('roadblocks', await ev(`const o = [], h = G.heat; for (const s of hides.slice(0, 6)) { const j = junction(s, 550, 800); clear(s.x, s.y); lost(4, j.x, j.y, 0); G.polT = 1e9; planNet(); const net = h.net.slice(), px = P.x, py = P.y; if (net.length > 4) o.push('too many'); for (const n of net) { const a = Math.atan2(n.y - h.lastY, n.x - h.lastX), r = h.cap - G.viewR - 700; P.x = h.lastX + Math.cos(a) * r; P.y = h.lastY + Math.sin(a) * r; G.cam.x = P.x; G.cam.y = P.y; placeNet(); } const b = G.vehicles.filter(v => v.ai && v.ai.block > 0); o.push(new Set(b.map(v => v.ai.net)).size); if (b.some(v => Math.abs(dist(v.x, v.y, h.lastX, h.lastY) - h.cap) > 180 || onScreen(v.x, v.y, 100))) o.push('off the edge'); } return o`), r => r.every(n => typeof n === 'number' && n <= 4) && r.reduce((a, b) => a + b, 0) >= 9);
  check('no roadblocks at heat 2', await ev(`const s = hides[1], j = junction(s, 550, 800); clear(s.x, s.y); lost(2, j.x, j.y, 0); for (let i = 0; i < 90; i++) tick(); return G.vehicles.filter(v => v.ai && v.ai.block > 0).length`), n => n === 0);
  check('a wedge', await ev(`const e = W.edges.filter(e => e.kind === 'highway').sort((a, b) => b.len - a.len)[0], q = { ...edgeAt(e, e.len / 2) }; clear(q.x, q.y); const o = {}, at = (d, a) => { const v = makeVehicle('police', P.x - Math.cos(0) * d, P.y, a); v.npc = true; const r = eyeOn(v, 1) >= 0; v.gone = true; return r; };
    o.ahead = at(450, 0); o.behind = at(450, Math.PI); o.side = at(300, Math.PI / 2); o.close = at(100, Math.PI); o.far = at(560, 0); return o`), r => r.ahead && !r.behind && !r.side && r.close && !r.far);
  check('a crime needs an eye', await ev(`const b = W.buildings.find(b => b.w >= 3 && b.h >= 3 && W.tileAt((b.x - 1) * TILE + 20, (b.y + 1) * TILE + 20) !== T.WATER && !M_CAR[W.tile(b.x - 1, b.y + 1)] && !M_CAR[W.tile(b.x + b.w, b.y + 1)] && losClear((b.x - 0.5) * TILE, (b.y + 1.5) * TILE, (b.x - 0.5) * TILE - 200, (b.y + 1.5) * TILE)), y = (b.y + 1.5) * TILE, o = {};
    const go = (x, a, loud) => { clear((b.x - 0.5) * TILE, y); makePed('cop', x, y, { a }); const was = rnd.chance; crime(0.5, 0, 0, loud); return G.heat.level; };
    o.wall = go((b.x + b.w + 0.5) * TILE, Math.PI, false); o.heard = go((b.x + b.w + 0.5) * TILE, Math.PI, true); o.back = go((b.x - 0.5) * TILE - 200, Math.PI, false); o.sees = go((b.x - 0.5) * TILE - 200, 0, false); return o`), r => r.wall === 0 && r.heard === 1 && r.back === 0 && r.sees === 1);
  check('a look takes a moment', await ev(`const e = W.edges.filter(e => e.kind === 'highway').sort((a, b) => b.len - a.len)[0], q = { ...edgeAt(e, e.len / 2) }, o = {}; const t = (d, other) => { clear(q.x, q.y); const v = ride('sedan', '#e2574c'); addHeat(1, 1); G.polT = G.spawnT = 1e9; if (other) G.heat.desc = { type: 'van', color: '#3f8fc4' }; const c = makePed('cop', P.x - d, P.y, { a: 0 }); for (let i = 1; i < 200; i++) { stepHeat(1 / 60); if (G.heat.seen) return +(i / 60).toFixed(2); } return 0; };
    o.near = t(60); o.far = t(400); o.otherNear = t(60, true); o.otherFar = t(250, true);
    clear(q.x, q.y); ride('sedan', '#e2574c'); addHeat(2, 2); G.polT = G.spawnT = 1e9; G.heat.unseen = 8; const c = makePed('cop', P.x - 400, P.y, { a: 0 }); for (let i = 0; i < 30; i++) stepHeat(1 / 60); c.gone = true; o.glimpse = +(G.heat.unseen).toFixed(1); o.seen = G.heat.seen; return o`), r => r.near > 0.2 && r.near < 0.8 && r.far > 1 && r.far < 1.8 && r.otherNear > r.near * 1.6 && r.otherFar === 0 && !r.seen && r.glimpse > 5 && r.glimpse < 8);
  check('comes to look', await ev(`const e = W.edges.filter(e => e.kind === 'highway').sort((a, b) => b.len - a.len)[0], q = { ...edgeAt(e, e.len / 2) }, o = {};
    const t = (L, secs, foot) => { clear(q.x, q.y); ride('sedan', '#e2574c'); addHeat(L, L); G.heat.v = L; G.polT = G.spawnT = 1e9; G.heat.lastX = q.x + 500; G.heat.lastY = q.y; const c = foot ? makePed('cop', P.x - 380, P.y, { a: 0 }) : makeVehicle('police', P.x - 450, P.y, 0); if (!foot) startPolice(c);
      for (let i = 0; i < secs * 60; i++) stepHeat(1 / 60); const g = foot ? c.sg : c.ai.goal, r = { look: !!(g && g.look), off: g ? Math.round(dist(g.x, g.y, P.x, P.y)) : -1, mark: checking(c), seen: G.heat.seen }; P.x += 3000; for (let i = 0; i < 30; i++) stepHeat(1 / 60); r.stays = g ? Math.round(dist(g.x, g.y, P.x, P.y)) > 2500 : false; return r; };
    o.car = t(2, 0.7); o.foot = t(2, 0.7, true); o.blink = t(2, 0.2); o.calm = t(1, 0.7); return o`), r => [r.car, r.foot].every(c => c.look && c.off < 5 && c.mark && !c.seen && c.stays) && !r.blink.look && !r.calm.look);
  check('another car', await ev(`const s = hides[1], j = junction(s, 550, 800), o = {}; clear(s.x, s.y); const a = ride('sedan', '#e2574c'); lost(2, j.x, j.y, 0); o.same = sightK(); exitVehicle(); o.foot = sightK(); const n = P.spd; const b = makeVehicle('van', P.x + 60, P.y, 0, { owned: true, color: '#3f8fc4' }); enterVehicle(b); o.other = sightK(); o.twin = (() => { const c = makeVehicle('sedan', P.x, P.y, 0, { owned: true, color: '#e2574c' }); const w = P.veh; P.veh = c; const k = sightK(); P.veh = w; return k; })();
    updateHud(0.1); o.says = document.getElementById('wantedFor').textContent.replace(/\\s+/g, ' ').trim(); o.struck = document.getElementById('wantedFor').className;
    const c = makePed('cop', P.x - 80, P.y, { a: 0 }); c.eye = 1; stepHeat(1 / 60); o.now = G.heat.desc.type; return o`), r => r.same === 1 && r.foot === 0.7 && r.other === 0.4 && r.twin === 1 && r.struck === 'other' && /red Tern/.test(r.says) && r.now === 'van');

  }

  // ---- the odds
  await ev(`window.hide = (s, L, r0, r1, how) => { const j = junction(s, r0, r1); if (!j) return null; clear(s.x, s.y); ride('sedan', '#e2574c'); lost(L, j.x, j.y); if (how === 'other') G.heat.desc = { type: 'van', color: '#3f8fc4' }; if (how === 'foot') { const v = P.veh; exitVehicle(); v.gone = true; G.heat.desc = { foot: true }; }
      for (let t = 0; t < 90; t += 1 / 30) { tick(); if (!G.heat.level) return { t }; if (G.heat.seen) return { found: t }; } return { t: 90 }; };
    // The way on: of a dozen ways by road to a junction 900 to 3000 px off, the one that keeps clear of the police, does
    // not turn back into them, has corners while they see you and leads out of the ring once they do not.
    window.plan = v => { const C = law(), h = G.heat, near = W.nodes.filter(n => { const d = dist(n.x, n.y, v.x, v.y); return d > 900 && d < 3000; }), dirOf = (a, b) => Math.atan2(b.y - a.y, b.x - a.x); let best = null, bs = -Infinity;
      for (let i = 0; i < 14; i++) { const go = near[Math.floor(Math.random() * near.length)], r = go && routePts(v.x, v.y, go.x, go.y); if (!r || r.pts.length < 3) continue; const p = r.pts; let s = 0, len = 0, turns = 0;
        if (v.speed > 60 || C.some(u => dist(u.x, u.y, v.x, v.y) < 500)) s -= Math.abs(angDiff(v.a, dirOf(v, p[1]))) * 350;
        for (let k = 1; k < p.length && len < 2200; k++) { len += dist(p[k].x, p[k].y, p[k - 1].x, p[k - 1].y); let m = 900; for (const u of C) m = Math.min(m, dist(u.x, u.y, p[k].x, p[k].y)); s -= (900 - m) * (len < 900 ? 0.6 : 0.3) / Math.sqrt(p.length); if (k < p.length - 1 && Math.abs(angDiff(dirOf(p[k - 1], p[k]), dirOf(p[k], p[k + 1]))) > 0.7) turns++; }
        s += h.seen ? Math.min(turns, 3) * 90 : Math.min(1600, dist(go.x, go.y, h.lastX, h.lastY)) * 0.4; if (s > bs) { bs = s; best = p; } }
      return best; };
    // drives off from a chase: heat L, with a car 200 px behind
    window.flee = (s, L, car) => { const n0 = nearestNode(s.x, s.y); clear(n0.x, n0.y); G.blockT = 0; const v = ride(car, '#e2574c'); let pts = plan(v), pi = 1; if (!pts) return null; const p1 = pts[2] && dist(pts[1].x, pts[1].y, v.x, v.y) < 60 ? pts[2] : pts[1]; v.a = Math.atan2(p1.y - v.y, p1.x - v.x);
      const c = makeVehicle('police', v.x - Math.cos(v.a) * 200, v.y - Math.sin(v.a) * 200, v.a); startPolice(c); addHeat(L, L, c); G.heat.v = L; let seen = 0, back = 0, stuck = 0, wait = 0, t = 0;
      for (; t < 120; t += 1 / 30) {
        const h = G.heat, C = law(); let close = Infinity, ahead = false; for (const u of C) { const d = dist(u.x, u.y, v.x, v.y); close = Math.min(close, d); if (d < 800 && d > 60 && Math.abs(angDiff(v.a, Math.atan2(u.y - v.y, u.x - v.x))) < 0.5) ahead = true; }
        wait -= 1 / 30; while (pi < pts.length - 1 && dist(v.x, v.y, pts[pi].x, pts[pi].y) < 90) pi++;
        if ((pi >= pts.length - 1 && dist(v.x, v.y, pts[pi].x, pts[pi].y) < 200) || (ahead && wait < 0)) { const q = plan(v); if (q) { pts = q; pi = 1; } wait = 2.5; }
        const g = pts[pi], d = angDiff(v.a, Math.atan2(g.y - v.y, g.x - v.x)); IN.k = {};
        if (!h.seen && h.search && h.out && close > 800) { if (v.speed > 15) IN.k.KeyS = true; }
        else if (stuck > 1) { IN.k.KeyS = true; IN.k[d > 0 ? 'KeyA' : 'KeyD'] = true; stuck += 1 / 30; if (stuck > 2) stuck = 0; }
        else { IN.k.KeyW = !(Math.abs(d) > 0.6 && v.speed > 190); if (Math.abs(d) > 0.6 && v.speed > 260) IN.k.KeyS = true; if (d > 0.06) IN.k.KeyD = true; else if (d < -0.06) IN.k.KeyA = true; stuck = Math.abs(v.speed) < 14 ? stuck + 1 / 30 : 0; }
        const was = h.seen; step(1 / 30); P.hp = P.maxHp; if (G.arrest > 1.2) { IN.k = {}; return { t, seen, back, bust: true }; } if (h.seen) { seen += 1 / 30; if (!was) back++; } if (!h.level) break;
      } IN.k = {}; return { t, seen, back }; };`);
  const n = await evaluate('hides.length'), odds = {};
  const row = async (name, fn) => { const o = [], from = Date.now(); for (let i = 0; i < n; i++) o.push(...(await evaluate(fn(i))).filter(Boolean)); const f = o.filter(r => r.found != null), t = o.filter(r => r.found == null && r.t < 90).map(r => r.t).sort((a, b) => a - b); odds[name] = f.length / o.length; console.log('     ' + name.padEnd(30), 'found', String(f.length).padStart(2) + '/' + o.length, ' lost them after', t.length ? Math.round(t[t.length >> 1]) + ' s' : '-', ' [' + (Date.now() - from) + ' ms]'); };
  if (part('hide')) {
  for (const L of [1, 2, 3, 4]) for (const [nm, a, b] of [['55-80 m off', 550, 800], ['150-200 m off', 1500, 2000]]) await row(`heat ${L}, still, ${nm}`, i => `Array.from({ length: 4 }, () => hide(hides[${i}], ${L}, ${a}, ${b}))`);
  for (const L of [2, 4]) for (const how of ['other', 'foot']) await row(`heat ${L}, still, near, ${how === 'other' ? 'other car' : 'on foot'}`, i => `Array.from({ length: 4 }, () => hide(hides[${i}], ${L}, 550, 800, '${how}'))`);
  }
  if (part('drive')) for (const car of ['sedan', 'sports']) for (const L of [1, 2, 3, 4, 5]) {
    const o = []; for (let i = 0; i < n; i++) o.push(...(await evaluate(`[window.flee(hides[${i}], ${L}, '${car}'), window.flee(hides[${i}], ${L}, '${car}')]`)).filter(Boolean));
    if (!o.length || o.some(r => !Number.isFinite(r.seen + r.back + r.t))) throw new Error("Missing chase measurements");
    const got = o.filter(r => r.t < 119 && !r.bust), t = got.map(r => r.t).sort((a, b) => a - b), avg = k => (o.reduce((a, r) => a + r[k], 0) / o.length).toFixed(1);
    console.log('     ' + `heat ${L}, driving off, ${car}`.padEnd(30), 'got away', String(got.length).padStart(2) + '/' + o.length, ' first try', String(got.filter(r => !r.back).length).padStart(2), ' after', t.length ? Math.round(t[t.length >> 1]) + ' s' : '-', ' in sight', avg('seen') + ' s,', 'seen again', avg('back') + ' times, arrested', o.filter(r => r.bust).length);
  }
  window: {
    const e = await evaluate('JSON.stringify(window.__err || [])'); check('errors', e, v => v === '[]');
  }
  console.log(bad ? bad + ' FAILED' : 'all good'); if (bad) process.exitCode = 1;
};
