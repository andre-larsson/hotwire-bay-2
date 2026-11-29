// Smoke test: starts a game, generates and runs every job type for a few seconds each,
// opens every panel, raises heat to the top, and reports errors.
//   node tools/drive.mjs tools/smoke.mjs
export default async ({ evaluate, sleep }) => {
  const ev = s => evaluate(`(() => { const h = __hb, G = h.G, P = h.P, W = h.W, S = h.S; try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  await evaluate('document.getElementById("seedIn").value="harbor"; document.getElementById("btnNew").click()');
  await sleep(800);
  await evaluate('if (!document.getElementById("overlay").hidden) document.querySelector("#panel [data-act=introskip], #panel .x").click()');
  await evaluate('setInterval(() => { __hb.G.retry = null; }, 50)');   // jobs fail here on purpose: keep the retry panel away
  await ev(`G.god = true; S.rank = 12; S.cash = 1e6; window.__err = []; addEventListener('error', e => __err.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); return 1`);
  let fails = 0;
  const check = (name, r) => { const bad = typeof r === 'string' && r.startsWith('ERR'); if (bad) fails++; console.log((bad ? 'FAIL ' : 'ok   ') + name.padEnd(12), typeof r === 'string' ? r : JSON.stringify(r)); };
  // every job type: generate from a contact, start, run, then fail it
  const types = ['courier', 'sprint', 'fare', 'rounds', 'haul', 'race', 'boost', 'smuggle', 'wreck', 'turf', 'hit', 'convoy', 'getaway', 'heist'];
  for (const t of types) {
    const r = await ev(`const poi = W.pois.find(p => p.type === 'contact' && W.towns[W.districts[p.d].town].metro); P.x = poi.x; P.y = poi.y; if (P.veh) h.exitVehicle();
      const o = h.genOffer('${t}', poi); if (!o) return 'no offer'; h.startQuest(o); const q = G.quest, m = q.markers[0]; if (m) { P.x = (m.e ? m.e.x : m.x) + 60; P.y = (m.e ? m.e.y : m.y) + 60; }
      return { cash: o.cash, km: Math.round(o.travel / 100) / 10, obj: q.obj, markers: q.markers.length, ents: q.ents.length }`);
    await sleep(1500);
    const r2 = await ev(`const q = G.quest; const out = q ? { stage: q.stage, obj: q.obj, hud: q.hud } : 'ended'; h.failQuest('test'); return out`);
    check(t, r); check('  after', r2);
    await sleep(200);
  }
  // circuit from the speedway
  check('circuit', await ev(`const poi = W.pois.find(p => p.type === 'race'); if (!poi) return 'no speedway'; P.x = poi.x; P.y = poi.y; const v = h.makeVehicle('sports', poi.x, poi.y, 0, {}); h.enterVehicle(v); const o = h.genOffer('circuit', poi, { cls: 1 }); h.startQuest(o); return { obj: G.quest.obj, rivals: G.quest.rivals.length, pts: G.quest.pts.length }`));
  await sleep(5000);
  check('  after', await ev(`const q = G.quest; const out = q ? { stage: q.stage, obj: q.obj, hud: q.hud, prog: q.rivals.map(v => v.ai ? v.ai.prog : -1), spd: q.rivals.map(v => Math.round(v.speed)) } : 'ended'; h.failQuest('test'); return out`));
  // cab shift
  check('cab', await ev(`h.exitVehicle(); const d = W.districts[W.starter]; P.x = d.fronts[0].rx; P.y = d.fronts[0].ry; const v = h.makeVehicle('taxi', P.x, P.y, 0, {}); h.enterVehicle(v); h.startCab(); return G.quest ? G.quest.obj : 'no quest'`));
  await sleep(800); await ev(`h.failQuest('')`);
  // panels at each kind of POI
  for (const k of ['contact', 'phone', 'hardware', 'garage', 'modshop', 'dealer', 'clinic', 'chop', 'safehouse', 'motel', 'race']) {
    check('panel ' + k, await ev(`const poi = W.pois.find(p => p.type === '${k}'); if (!poi) return 'none in this county'; h.openPanel(['contact', 'phone', 'race'].includes('${k}') ? 'jobs' : '${k}', poi); const n = document.querySelectorAll('#panel .btn').length; document.querySelector('#panel .x').click(); return n + ' buttons'`));
  }
  // a contact at every level of trust, with the big job on offer at the end, and every landmark event
  for (const inf of [0, 40, 70, 100]) check('trust ' + inf, await ev(`const poi = W.pois.find(p => p.type === 'contact'); S.districts[poi.d].inf = ${inf}; h.openPanel('jobs', poi); const t = document.querySelector('#panel .story').textContent, big = !!document.querySelector('#panel .offer.big'); document.querySelector('#panel .x').click(); return (big ? 'BIG JOB · ' : '') + t`));
  for (const p of await ev(`return W.pois.filter(p => p.type === 'event').map(p => p.id)`)) check('panel event', await ev(`const poi = W.pois[${p}]; h.openPanel('event', poi); const t = document.querySelector('#panel h2').textContent, n = document.querySelectorAll('#panel .btn').length; document.querySelector('#panel .x').click(); return t + ' · ' + n + ' button'`));
  for (const tab of ['map', 'city', 'perks', 'record', 'help']) check('status ' + tab, await ev(`h.openPanel('status', null, '${tab}'); const n = document.getElementById('panel').textContent.length; document.querySelector('#panel .x').click(); return n + ' chars'`));
  // upgrades, garage
  check('garage', await ev(`const v = P.veh; h.buyUpgrade(v, 'nos'); h.buyUpgrade(v, 'eng'); const ok = h.storeCar(v); const poi = W.pois.find(p => p.type === 'safehouse'); const c = h.takeCar(0, poi); return { stored: ok, back: c.type, up: c.up }`));
  // heat to the top, in the city, for a while
  await ev(`const d = W.districts.find(d => d.type === 'downtown'); P.x = d.fronts[3].rx; P.y = d.fronts[3].ry; const v = h.makeVehicle('muscle', P.x, P.y, 0, {}); h.enterVehicle(v); h.addHeat(5, 5); return 1`);
  await sleep(9000);
  check('heat', await ev(`return { level: G.heat.level, cops: G.vehicles.filter(v => v.ai && v.ai.kind === 'police').length, law: G.peds.filter(p => p.kind === 'cop' || p.kind === 'swat').length, heli: !!G.heli }`));
  // heat on the water
  await ev(`const m = W.moor[0]; h.exitVehicle(); const v = h.makeVehicle('speedboat', m.x, m.y, m.a, {}); h.enterVehicle(v); h.addHeat(3, 3); return 1`);
  await sleep(9000);
  check('sea heat', await ev(`return { level: G.heat.level, boats: G.vehicles.filter(v => v.type === 'pboat').length, inBoat: !!(P.veh && P.veh.t.boat), wet: h.surfaceAt(P.x, P.y) }`));
  const errs = await evaluate('JSON.stringify(window.__err || [])');
  console.log('errors:', errs, fails ? '· ' + fails + ' FAILED' : '');
};
