// Drives every landmark event with a crude bot (full throttle, steer at the next marker) in several
// vehicles and prints each time next to the medal times. The bot is slower than a person who knows
// the course, so use it to compare vehicles and to see that the medals are in reach, not to set records.
//   node tools/drive.mjs tools/events.mjs [seed] [event or vehicle ...]     e.g. harbor derby truck
const RIDES = {
  drag: [['sedan'], ['muscle'], ['sports'], ['bike'], ['super'], ['sports', { eng: 3, nos: 3 }], ['super', { eng: 3, nos: 3 }], ['ecity'], ['esedan'], ['cruiser'], ['scooter'], ['bicycle']],
  rally: [['sedan'], ['pickup'], ['suv'], ['bike'], ['buggy'], ['buggy', { eng: 3, tire: 3 }], ['epickup'], ['dirtbike'], ['mtb']],
  regatta: [['skiff'], ['speedboat'], ['jetski']],
  derby: [['compact'], ['sedan'], ['muscle'], ['suv'], ['truck']],
};
export default async ({ evaluate, sleep }) => {
  const seed = process.argv[3] || 'harbor', pick = process.argv.slice(4), only = pick.filter(a => RIDES[a]), rides = pick.filter(a => !RIDES[a]);
  const ev = s => evaluate(`(() => { try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  await evaluate(`document.getElementById("seedIn").value=${JSON.stringify(seed)}; document.getElementById("btnNew").click()`);
  await sleep(800);
  await evaluate('askLead = () => {}; if (!document.getElementById("overlay").hidden) document.querySelector("#panel [data-act=introskip], #panel .x").click()');
  await evaluate('__hb.weather(' + (+process.env.HB_RAIN || 0) + ')');   // fixed weather, so that runs can be compared: dry, or HB_RAIN=1 for a downpour
  await evaluate('setInterval(() => { __hb.G.retry = null; }, 50)');   // jobs fail here on purpose: keep the retry panel away
  await ev(`G.god = true; window.__err = []; addEventListener('error', e => __err.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
    recordEvent = (e, secs) => { window.__t = secs; };
    // the bot: throttle down, steer at the first marker, handbrake when it is far off the nose
    setInterval(() => {
      const q = G.quest, v = P.veh;
      if (!q || !q.ev || !v) return;
      window.__last = q.obj + ' · car ' + Math.round(v.hp / v.maxHp * 100) + '% at ' + Math.round(v.speed) + ' px/s' + (q.junk ? ' · junkers ' + q.junk.filter(j => !j.dead).map(j => Math.round(dist(j.x, j.y, v.x, v.y)) + 'px/' + Math.round(j.speed)).join(' ') : '');
      IN.k = {};
      if (q.stage !== 2) return;
      const m = q.markers.find(m => !m.dim);
      if (!m) return;
      const tx = m.e ? m.e.x : m.x, ty = m.e ? m.e.y : m.y, d = angDiff(v.a, Math.atan2(ty - v.y, tx - v.x));
      IN.k.KeyW = true; IN.k.ShiftLeft = true;
      if (d > 0.05) IN.k.KeyD = true; else if (d < -0.05) IN.k.KeyA = true;
      if (Math.abs(d) > 1.2 && Math.abs(v.speed) > 200) { IN.k.KeyW = false; IN.k.Space = true; }
      if (Math.abs(v.speed) < 12 && q.clock > 2) { window.__stuck = (window.__stuck || 0) + 1; if (window.__stuck > 40) { IN.k.KeyW = false; IN.k.KeyS = true; IN.k.KeyD = true; if (window.__stuck > 90) window.__stuck = 0; } } else if (!(window.__stuck > 40)) window.__stuck = 0;
    }, 16);
    return 1`);
  const events = await ev(`return W.events.map(e => ({ id: e.id, title: e.title, par: e.par, len: Math.round((e.len || 0) / 10), gates: e.pts ? e.pts.length - 1 : 0, jump: !!e.jump }))`);
  for (const e of events) {
    if (only.length && !only.includes(e.id)) continue;
    console.log(`${e.title}: bronze ${e.par[0]} s, silver ${e.par[1]} s, gold ${e.par[2]} s` + (e.len ? ` · ${e.len} m, ${e.gates} gates` + (e.jump ? ', jump finish' : '') : ''));
    for (const [type, up] of RIDES[e.id]) {
      if (rides.length && !rides.includes(type)) continue;
      const st = await ev(`const E = W.events.find(x => x.id === '${e.id}'), p = E.pts ? E.pts[0] : E, n = E.pts ? E.pts[1] : { x: E.x + 1, y: E.y };
        if (G.quest) failQuest('next'); if (P.veh) exitVehicle();
        G.vehicles.length = 0; G.peds.length = 0; for (const s of W.spots) s.v = null; for (const m of W.moor) m.v = null;
        P.x = p.x; P.y = p.y; G.cam.x = p.x; G.cam.y = p.y; G.heat.v = 0; G.heat.level = 0; window.__t = 0; window.__stuck = 0;
        const v = makeVehicle('${type}', p.x, p.y, Math.atan2(n.y - p.y, n.x - p.x), ${up ? `{ up: ${JSON.stringify(up)} }` : '{}'}); enterVehicle(v); startEvent(E); return 1`);
      if (typeof st === 'string') { console.log('  FAIL', st); continue; }
      let t = 0;
      while (t < e.par[0] * 2.6 + 8) { await sleep(500); t += 0.5; if (!await ev(`return !!G.quest`)) break; }
      const r = await ev(`const q = G.quest, o = { t: window.__t, open: !!q, at: window.__last, why: document.querySelector('#banner p').textContent + (q ? ' · stage ' + q.stage + ' · ' + q.obj + ' · ' + Math.round(dist(P.x, P.y, q.markers[0] ? (q.markers[0].e || q.markers[0]).x : P.x, q.markers[0] ? (q.markers[0].e || q.markers[0]).y : P.y)) + ' px away at ' + Math.round(P.veh ? P.veh.speed : 0) + ' px/s' : ''), hp: P.veh ? Math.round(P.veh.hp / P.veh.maxHp * 100) : 0 }; if (G.quest) failQuest('timeout'); return o`);
      const medal = r.t ? (r.t <= e.par[2] ? 'gold' : r.t <= e.par[1] ? 'silver' : r.t <= e.par[0] ? 'bronze' : 'no medal') : 'did not finish: ' + r.why;
      console.log('  ' + (type + (up ? ' ' + JSON.stringify(up) : '')).padEnd(32), r.t ? r.t.toFixed(1).padStart(6) + ' s  ' + medal + '  (car at ' + r.hp + '%)' : medal + ' · last seen: ' + r.at);
    }
  }
  console.log('errors:', await evaluate('JSON.stringify(window.__err || [])'));
};
