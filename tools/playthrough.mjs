// Plays every job type to the end with a crude autopilot (teleports to markers, removes targets)
// and reports whether each one paid out.   node tools/drive.mjs tools/playthrough.mjs [seed]
export default async ({ evaluate, sleep }) => {
  const seed = process.argv[3] || 'harbor';
  const ev = s => evaluate(`(() => { try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  await evaluate(`document.getElementById("seedIn").value=${JSON.stringify(seed)}; document.getElementById("btnNew").click()`);
  await sleep(800);
  await evaluate('if (!document.getElementById("overlay").hidden) document.querySelector("#panel .x").click()');
  await ev(`G.god = true; S.rank = 12; S.cash = 5000; window.__err = []; addEventListener('error', e => __err.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
    window.go = (x, y) => { const v = P.veh; if (v) { v.x = x; v.y = y; v.vx = v.vy = 0; v.speed = 0; } P.x = x; P.y = y; };
    window.needCar = (type) => { if (P.veh && !P.veh.t.boat && !P.veh.t.bike) return P.veh; if (P.veh) exitVehicle(); const v = makeVehicle(type || 'sports', P.x, P.y, 0, {}); enterVehicle(v); return v; };
    window.onFoot = () => { if (P.veh) exitVehicle(); };
    // one autopilot tick: do whatever moves the current job forward
    window.auto = () => {
      const q = G.quest; if (!q) return;
      G.heat.v = 0; G.heat.level = 0;
      const m = q.markers.find(m => !m.dim) || q.markers[0], mx = m && (m.e ? m.e.x : m.x), my = m && (m.e ? m.e.y : m.y), t = q.type;
      if (t === 'courier' || t === 'rounds' || t === 'heist') { onFoot(); if (m) go(mx, my); }
      else if (t === 'sprint') { needCar(); go(mx, my); }
      else if (t === 'fare' || t === 'cab') { if (t === 'fare') needCar('sedan'); if (q.stage === 0) go(q.vip.x + 50, q.vip.y); else if (m) go(mx, my); }
      else if (t === 'haul' || t === 'boost') { if (P.veh !== q.car) { onFoot(); P.x = q.car.x; P.y = q.car.y + 30; enterVehicle(q.car); } else if (m && !m.e) go(mx, my); }
      else if (t === 'race') { needCar(); if (q.stage !== 1 && m) go(mx, my); }
      else if (t === 'circuit') { needCar(); if (q.stage === 0) go(mx, my); else if (q.stage === 2 && q.t > q.raceT) { const p = q.pts[(q.pp + 1) % q.pts.length]; go(p.x, p.y); } }
      else if (t === 'smuggle') { if (!P.veh || !P.veh.t.boat) { onFoot(); const b = q.data.a.v || makeVehicle('speedboat', q.data.a.x, q.data.a.y, 0, {}); P.x = b.x; P.y = b.y; enterVehicle(b); } else if (m) go(mx, my); }
      else if (t === 'wreck') { for (const v of q.cars) if (!v.wreck) { damageVehicle(v, 9999, 'player'); break; } }
      else if (t === 'turf' || t === 'takeover') { onFoot(); if (t === 'takeover' && q.wave === 0) go(q.data.hq.x + 40, q.data.hq.y); for (const p of q.gang) if (!p.dead) { hurtPed(p, 9999, 'player'); break; } }
      else if (t === 'hit') { if (q.target) hurtPed(q.target, 9999, 'player'); else if (q.car) damageVehicle(q.car, 9999, 'player'); }
      else if (t === 'convoy') { if (q.stage === 0) { go(q.van.x + 120, q.van.y); if (q.t > 4) damageVehicle(q.van, 200, 'player'); } else if (m) { onFoot(); go(mx, my); } }
      else if (t === 'getaway') { needCar('sedan'); if (m) go(mx, my); }
    };
    return 1`);
  const run = async (name, startJs, maxS, tickMs) => {
    const before = await ev(`return { jobs: S.stats.jobs, failed: S.stats.failed, cash: S.cash }`);
    const st = await ev(startJs);
    if (typeof st === 'string') { console.log('FAIL ' + name.padEnd(9), st); return false; }
    let t = 0, last = '';
    while (t < maxS * 1000) {
      const r = await ev(`if (!G.quest) return null; auto(); const q = G.quest; return q ? q.stage + ' · ' + q.obj + (q.hud ? ' · ' + q.hud : '') : null`);
      if (r === null) break;
      if (typeof r === 'string' && r.startsWith('ERR')) { console.log('FAIL ' + name.padEnd(9), r); await ev(`failQuest('test')`); return false; }
      last = r; await sleep(tickMs || 250); t += tickMs || 250;
    }
    const after = await ev(`const o = { jobs: S.stats.jobs, failed: S.stats.failed, cash: S.cash, open: !!G.quest, banner: document.querySelector('#banner h2').textContent + ' / ' + document.querySelector('#banner p').textContent }; if (G.quest) failQuest('test timeout'); return o`);
    const ok = after.jobs > before.jobs && !after.open;
    console.log((ok ? 'ok   ' : 'FAIL ') + name.padEnd(9), ok ? '+$' + (after.cash - before.cash) + ' in ' + (t / 1000).toFixed(1) + ' s · ' + after.banner : 'last: ' + last + ' · ' + after.banner);
    await sleep(300);
    return ok;
  };
  const contact = `const poi = W.pois.find(p => p.type === 'contact' && W.towns[W.districts[p.d].town].metro); onFoot(); P.x = poi.x; P.y = poi.y;`;
  let bad = 0;
  for (const [t, maxS] of [['courier', 20], ['sprint', 25], ['fare', 40], ['rounds', 20], ['haul', 30], ['race', 40], ['boost', 30], ['smuggle', 30], ['wreck', 20], ['turf', 25], ['hit', 20], ['convoy', 40], ['getaway', 50], ['heist', 50]])
    if (!await run(t, `${contact} const o = genOffer('${t}', poi); if (!o) return 'no offer generated'; startQuest(o); return 1`, maxS)) bad++;
  // circuit: let the rivals run a while first so their driving is tested, then lap by teleport
  if (!await run('circuit', `const poi = W.pois.find(p => p.type === 'race'); if (!poi) return 'no speedway'; P.x = poi.x; P.y = poi.y; needCar(); const o = genOffer('circuit', poi, { cls: 0 }); startQuest(o); G.quest.raceT = 16; return 1`, 60)) bad++;
  // a cab shift has no end: run it for a while, then count the fares
  await ev(`onFoot(); const d = W.districts[W.starter]; P.x = d.fronts[0].rx; P.y = d.fronts[0].ry; const v = makeVehicle('taxi', P.x, P.y, 0, {}); enterVehicle(v); window.cab0 = S.stats.fares; startCab(); return 1`);
  for (let i = 0; i < 24; i++) { await ev(`auto(); return 1`); await sleep(250); }
  const fares = await ev(`const n = S.stats.fares - cab0, e = G.quest ? G.quest.earned : 0; failQuest(''); return [n, e]`);
  if (!(fares[0] >= 2)) bad++;
  console.log((fares[0] >= 2 ? 'ok   ' : 'FAIL ') + 'cab      ', fares[0] + ' fares, $' + fares[1]);
  if (!await run('takeover', `const d = W.districts[W.starter]; S.districts[d.id].inf = 100; const o = takeoverOffer(d); startQuest(o); return 1`, 40)) bad++;
  console.log('owned', await ev(`return S.districts.filter(d => d.owned).length + ' district, perk points ' + S.perkPts + ', rank ' + S.rank`));
  console.log('errors:', await evaluate('JSON.stringify(window.__err || [])'), bad ? '· ' + bad + ' job(s) did not complete' : '· all jobs complete', '· seed ' + seed);
};
