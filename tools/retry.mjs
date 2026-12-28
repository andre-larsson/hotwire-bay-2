// Retry: fails every job type and runs it again from its checkpoint. Also checks the timed checkpoint
// (a courier run restarts at the pickup), that a hot parcel waits until the police are lost, the knocked-out flow (retry instead of the clinic, or the clinic
// when the offer is turned down) and that walking away from a job offers nothing.
//   node tools/drive.mjs tools/retry.mjs
export default async ({ evaluate, sleep }) => {
  const ev = s => evaluate(`(() => { const run = s => { for (let i = 0; i < s * 60; i++) step(1 / 60); }; try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  let fails = 0;
  const check = (name, r, ok) => { const good = !(typeof r === 'string' && r.startsWith('ERR')) && (ok ? ok(r) : true); if (!good) fails++; console.log((good ? 'ok   ' : 'FAIL ') + name.padEnd(20), typeof r === 'string' ? r : JSON.stringify(r)); };
  await evaluate('localStorage.clear(); document.getElementById("seedIn").value="harbor"; document.getElementById("btnNew").click()');
  for (let i = 0; i < 100 && !await evaluate('!!document.querySelector("#panel [data-act=introskip]")'); i++) await sleep(100);   // the county takes longer on a busy computer
  await evaluate('askLead = () => {}; document.querySelector("#panel [data-act=introskip]").click()');
  await evaluate('__hb.weather(' + (+process.env.HB_RAIN || 0) + ')');   // fixed weather, so that runs can be compared: dry, or HB_RAIN=1 for a downpour
  await ev(`S.rank = 12; S.cash = 5000; S.ammo.pistol = 40; S.weapons.pistol = 1; window.__err = []; addEventListener('error', e => __err.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); return 1`);
  const contact = `const poi = W.pois.find(p => p.type === 'contact' && W.towns[W.districts[p.d].town].metro); if (P.veh) exitVehicle(); P.x = poi.x; P.y = poi.y;`;
  // The cars are the player's own (owned): getting into another is a theft if an officer sees it, and a car that stands
  // beside one is then booked within two seconds, which holds the retry panel back and cost this test one run in three.
  for (const t of ['courier', 'sprint', 'fare', 'rounds', 'haul', 'race', 'boost', 'smuggle', 'wreck', 'turf', 'hit', 'convoy', 'getaway', 'heist', 'calm courier', 'calm fare', 'calm haul']) {
    // G.god: a hit's guards or a gang shoot at you in the seconds before the job fails, and now and then you went down
    const r = await ev(`${contact} G.god = true; G.heat.v = 0; G.heat.level = 0; P.hp = P.maxHp; const car = makeVehicle('sedan', P.x, P.y, 0, { owned: true }); enterVehicle(car);
      const o = genOffer('${t.split(' ').pop()}', poi, ${t.startsWith('calm') ? '{ calm: true }' : 'null'}); if (!o) return 'ERR no offer'; startQuest(o); const q0 = G.quest, x0 = P.x, y0 = P.y;
      const m0 = q0.markers[0], off = m0 && m0.x > P.x ? -300 : 300;   // away from the first marker: reaching it can start the clock, and that takes a new checkpoint there
      car.x += off; P.x += off; car.hp = 5; for (const e of [...G.vehicles, ...G.peds]) if (e !== car && e !== q0.car && e.q !== q0 && !q0.ents.includes(e) && dist(e.x, e.y, P.x, P.y) < 900) e.gone = true;   // dropped onto a police car, it had rammed one
      run(1); if (!G.quest) return 'ERR ended by itself';
      failQuest('test'); if (!G.retry) return 'ERR no retry record'; run(2);
      if (!UI.panel || UI.panel.kind !== 'retry') return 'ERR no retry panel';
      document.querySelector('#panel [data-act=retry]').click(); run(1);
      const q = G.quest; if (!q) return 'ERR no job after retry';
      const out = { same: q.title === q0.title && q !== q0, back: Math.round(dist(P.x, P.y, x0, y0)), car: P.veh ? P.veh.type + ' ' + Math.round(P.veh.hp / P.veh.maxHp * 100) + '%' : 'on foot', obj: q.obj, ents: q.ents.length };
      failQuest('', true); G.god = false; return out`);
    check(t, r, o => o.same && o.back < 120);
    await sleep(150);
  }
  // jobs with no clock (calm): every contact's board has one at rank 1, which says so; each runs on after the
  // old limits, out of the car too, with nothing counting down, and pays cash and pull at the end
  // (a fourth offer: the three others stay, the one outside the contact's trade too)
  check('no-clock boards', await ev(`const r0 = S.rank, cs = W.pois.filter(p => p.type === 'contact'), out = { contacts: cs.length };
    for (const r of [1, 12]) { S.rank = r; G.boards = {}; out['miss' + r] = cs.filter(p => !boardOffers(p).some(o => o.calm)).length; out['others' + r] = Math.min(...cs.map(p => boardOffers(p).filter(o => !o.calm).length)); }
    out.offTrade = cs.filter(p => boardOffers(p).some(o => !o.calm && !DKIND[poiDistrict(p).key].jobs.includes(o.type))).length;
    openPanel('jobs', cs[0]); out.says = [...document.querySelectorAll('#panel .offer p')].filter(p => p.textContent.includes('No clock')).length; closePanel(); S.rank = r0; G.boards = {}; return out`),
    o => !o.miss1 && !o.miss12 && o.others1 >= 3 && o.others12 >= 3 && o.says === 1);   // offTrade is reported only: a contact with three trades can roll all three
  for (const t of ['courier', 'fare', 'haul']) {
    check('no clock ' + t, await ev(`${contact} G.god = true; G.heat.v = 0; G.heat.level = 0; const go = (x, y) => { const v = P.veh; if (v) { v.x = x; v.y = y; v.vx = v.vy = 0; v.speed = 0; } P.x = x; P.y = y; };
      if ('${t}' === 'fare') enterVehicle(makeVehicle('sedan', P.x, P.y, 0, { owned: true }));
      const o = genOffer('${t}', poi, { calm: true }); if (!o) return 'ERR no offer'; startQuest(o); const q = G.quest, D = q.data, ds = S.districts[q.d], inf0 = ds.inf, c0 = S.cash;
      if ('${t}' === 'courier') go(D.a.x, D.a.y); else if ('${t}' === 'fare') go(q.vip.x + 50, q.vip.y); else { P.x = q.car.x; P.y = q.car.y + 30; enterVehicle(q.car); }
      run(8); if (G.quest !== q || q.stage < 1 || ('${t}' === 'fare' && q.stage < 2)) return 'ERR not under way: stage ' + q.stage + ' · ' + q.obj;
      const car = P.veh; if (car) exitVehicle(); const px = P.x, py = P.y; P.x += 6000; run(45);   // far off, where a car left alone would be cleared away
      const wait = { alive: G.quest === q, timed: q.timed, hud: q.hud, obj: q.obj, toCar: !!(q.markers[0] && q.markers[0].e), kept: !car || (G.vehicles.includes(car) && !car.gone) }; P.x = px; P.y = py;
      if (car) { P.x = car.x; P.y = car.y + 30; enterVehicle(car); run(0.5); }
      const m = q.markers[0]; go(m.x, m.y); run(1.5);
      return Object.assign(wait, { done: !G.quest, pay: S.cash - c0, of: o.cash, pull: ds.inf - inf0 })`),
      o => o.alive && o.kept && !o.timed && !/\d+ s/.test(o.hud) && o.done && o.pay > 0 && o.pull > 0 && (t === 'courier' || o.toCar));
    await ev(`if (G.quest) failQuest('', true); G.god = false; if (P.veh) exitVehicle(); return 1`);
  }
  check('walked away', await ev(`${contact} startQuest(genOffer('courier', poi)); failQuest('You walked away from it.', true); run(2.5); return { retry: !!G.retry, panel: !!UI.panel }`), o => !o.retry && !o.panel);
  check('timed checkpoint', await ev(`${contact} const car = makeVehicle('sedan', P.x, P.y, 0, { owned: true }); enterVehicle(car); const o = genOffer('courier', poi); o.data.variant = 'plain'; startQuest(o);
    const q0 = G.quest, a = o.data.a; car.x = a.x; car.y = a.y; P.x = a.x; P.y = a.y; run(0.5); if (q0.stage !== 1) return 'ERR pickup not reached';
    car.x += 500; P.x += 500; run(0.5); q0.timer = 0.01; run(2.2); if (!UI.panel || UI.panel.kind !== 'retry') return 'ERR no retry panel after time ran out';
    const txt = document.querySelector('#panel .row p').textContent; document.querySelector('#panel [data-act=retry]').click(); run(0.5);
    const q = G.quest; return { atPickup: Math.round(dist(P.x, P.y, a.x, a.y)), stage: q.stage, timer: Math.round(q.timer), full: o.data.time, text: txt.slice(0, 40) }`), o => o.atPickup < 60 && o.stage === 1 && o.timer >= o.full - 2);
  await ev(`failQuest('', true); return 1`);
  // a hot parcel: no marker, route or clock while the police are after you, and the drop does not take it
  check('hot parcel', await ev(`${contact} G.god = true; G.heat.v = G.heat.level = 0; const real = stepPolice, eyes = eachEye; stepPolice = () => {}; eachEye = () => {}; const car = makeVehicle('sedan', P.x, P.y, 0, { owned: true }); enterVehicle(car); const o = genOffer('courier', poi); o.data.variant = 'hot'; startQuest(o);
    try {
      const q = G.quest, a = o.data.a, b = o.data.b, go = (x, y) => { car.x = P.x = x; car.y = P.y = y; car.vx = car.vy = car.speed = 0; }, at = () => { updateHud(0.1); return { obj: q.obj, heat: G.heat.level, marks: q.markers.length, timed: q.timed, clock: document.getElementById('jobTime').textContent, says: !!q.hud }; }, lose = () => { G.heat.unseen = 1e3; run(0.2); };
      go(a.x, a.y); run(0.2); const out = { taken: at() }; go(b.x, b.y); run(1); out.atDrop = { open: G.quest === q, heat: G.heat.level, marks: q.markers.length };
      go(a.x + 500, a.y); run(0.2); lose(); out.lost = at(); out.enough = q.timer >= roadDist(P.x, P.y, b.x, b.y) / 225; run(3); const t = q.timer; addHeat(1, 1); run(2); out.again = at(); out.waits = q.timer === t || t - q.timer < 0.05; lose(); out.lost2 = at(); out.kept = q.timer >= t - 0.5;
      q.timer = 0.01; run(2.2); if (!UI.panel || UI.panel.kind !== 'retry') return 'ERR no retry panel after time ran out'; out.text = document.querySelector('#panel .row p').textContent; document.querySelector('#panel [data-act=retry]').click(); run(0.3);
      const r = G.quest; out.retry = { back: Math.round(dist(P.x, P.y, a.x, a.y)), obj: r.obj, heat: G.heat.level, timed: r.timed }; const c0 = S.cash; G.heat.unseen = 1e3; run(0.2); const v = P.veh; v.x = P.x = b.x; v.y = P.y = b.y; v.vx = v.vy = v.speed = 0; run(1); out.paid = !G.quest && S.cash > c0; return out;
    } finally { stepPolice = real; eachEye = eyes; }`), o => o.taken.obj === 'Lose the police' && o.taken.heat === 2 && !o.taken.marks && !o.taken.timed && !o.taken.clock && o.taken.says && o.atDrop.open && o.atDrop.heat > 0 && !o.atDrop.marks
      && o.lost.obj.startsWith('Now deliver to ') && o.lost.marks === 1 && o.lost.timed && !!o.lost.clock && o.enough && o.again.obj === 'Lose the police' && !o.again.marks && !o.again.clock && o.waits && o.lost2.marks === 1 && o.kept
      && /^Back to the pickup/.test(o.text) && o.retry.back < 60 && o.retry.obj === 'Lose the police' && o.retry.heat === 2 && o.paid);
  await ev(`if (G.quest) failQuest('', true); G.god = false; G.heat.v = G.heat.level = 0; clearStreets(); if (P.veh) exitVehicle(); return 1`);
  check('down, then retry', await ev(`${contact} G.god = false; P.hp = 80; S.ammo.pistol = 40; const c0 = S.cash, o = genOffer('courier', poi); startQuest(o); const x0 = P.x, y0 = P.y; P.x += 400; S.ammo.pistol = 3;
    playerDown('bust'); run(3.6); if (!UI.panel || UI.panel.kind !== 'retry') return 'ERR no retry panel when down';
    document.querySelector('#panel [data-act=retry]').click(); run(0.5);
    return { dead: P.dead, quest: !!G.quest, back: Math.round(dist(P.x, P.y, x0, y0)), fee: c0 - S.cash, ammo: S.ammo.pistol, hp: P.hp }`), o => !o.dead && o.quest && o.back < 60 && o.fee === 0 && o.ammo === 40 && o.hp === 80);
  await ev(`failQuest('', true); return 1`);
  check('down, then give up', await ev(`${contact} const c0 = S.cash; startQuest(genOffer('courier', poi)); playerDown('ko'); run(3.6); if (!UI.panel || UI.panel.kind !== 'retry') return 'ERR no retry panel when down';
    document.querySelector('#panel [data-act=close]').click(); run(0.5); const near = W.pois.some(p => p.type === 'clinic' && dist(p.x, p.y, P.x, P.y) < 60);
    return { dead: P.dead, quest: !!G.quest, retry: !!G.retry, clinic: near, fee: c0 - S.cash }`), o => !o.dead && !o.quest && !o.retry && o.clinic && o.fee > 0);
  check('event', await ev(`const E = W.events.find(e => e.kind !== 'derby' && e.need !== 'boat'), p = E.pts[0]; if (P.veh) exitVehicle(); P.x = p.x; P.y = p.y; const v = makeVehicle('sports', p.x, p.y, 0, { owned: true }); enterVehicle(v); startEvent(E); run(1);
    failQuest('test'); run(2); if (!UI.panel || UI.panel.kind !== 'retry') return 'ERR no retry panel'; document.querySelector('#panel [data-act=retry]').click(); run(0.5);
    const o = { quest: G.quest && G.quest.type, car: P.veh && P.veh.type }; failQuest('', true); return o`), o => o.quest === 'trial' && o.car === 'sports');
  console.log('errors:', await evaluate('JSON.stringify(window.__err || [])'), fails ? '· ' + fails + ' check(s) failed' : '· all checks pass');
};
