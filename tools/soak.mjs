// Soak test: lets the world run at several places and reports traffic that is stuck or lost,
// broken numbers and page errors. At the toll booth, `near` and `still` count the traffic within
// 300 px of it and the part of that standing still.   node tools/drive.mjs tools/soak.mjs
export default async ({ evaluate, sleep }) => {
  const ev = s => evaluate(`(() => { const h = __hb, G = h.G, P = h.P, W = h.W; try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  await evaluate('document.getElementById("seedIn").value="harbor"; document.getElementById("btnNew").click()');
  await sleep(800);
  await evaluate('askLead = () => {}; if (!document.getElementById("overlay").hidden) document.querySelector("#panel [data-act=introskip], #panel .x").click()');
  await evaluate('__hb.weather(' + (+process.env.HB_RAIN || 0) + ')');   // fixed weather, so that runs can be compared: dry, or HB_RAIN=1 for a downpour
  await ev(`G.god = true; window.__err = []; addEventListener('error', e => __err.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
    // Traffic here does not see you: tp leaves you standing in the road, often in the middle of a junction, and
    // traffic waits for a person in its way (or drives round), which is not what this test measures.
    const s0 = window.sensor; window.sensor = function () { const d = P.dead; P.dead = true; try { return s0.apply(this, arguments); } finally { P.dead = d; } };
    window.tp = (x, y) => { if (P.veh) h.exitVehicle(); P.x = x; P.y = y; G.cam.x = x; G.cam.y = y; G.vehicles.length = 0; G.peds.length = 0; for (const s of W.spots) s.v = null; for (const m of W.moor) m.v = null; };
    // with a place (the toll booth): also the traffic within 300 px of it, and how much of that is standing still
    window.census = (cx, cy) => { let n = 0, slow = 0, off = 0, bad = 0, sum = 0, near = 0, still = 0; for (const v of G.vehicles) { if (!v.npc || !v.ai || v.ai.kind !== 'traffic') continue; n++; sum += Math.abs(v.speed); if (Math.abs(v.speed) < 8) slow++; if (h.surfaceAt(v.x, v.y) !== 0) off++; if (!isFinite(v.x + v.y + v.a)) bad++; if (cx != null && Math.hypot(v.x - cx, v.y - cy) < 300) { near++; if (Math.abs(v.speed) < 8) still++; } } return Object.assign({ n, slow, off, bad, avg: n ? Math.round(sum / n) : 0, peds: G.peds.length, all: G.vehicles.length, wrecks: G.vehicles.filter(v => v.wreck).length }, cx != null ? { near, still } : {}); }`);
  const places = await ev(`const hw = W.edges.filter(e => e.kind === 'highway').sort((a, b) => b.len - a.len)[0], rd = W.edges.filter(e => e.kind === 'road').sort((a, b) => b.len - a.len)[0], mid = e => e.pts[e.pts.length >> 1];
    const jn = W.nodes.filter(n => n.rural && n.adj.length >= 3)[0], dn = W.districts.find(d => d.type === 'downtown'), ind = W.districts.find(d => d.type === 'industrial'), st = W.districts[W.starter], gate = W.towns[0].gates.find(g => g.used);
    return [['highway', mid(hw).x, mid(hw).y], ['back road', mid(rd).x, mid(rd).y], ['rural junction', jn.x, jn.y], ['downtown', dn.cx, dn.cy], ['industrial', ind.cx, ind.cy], ['starter town', st.cx, st.cy], ['city gate', gate.node.x, gate.node.y], ...(W.toll ? [['toll booth', W.toll.x, W.toll.y]] : [])]`);
  for (const [name, x, y] of places) {
    await ev(`tp(${x}, ${y})`);
    await sleep(9000);
    const at = name === 'toll booth' ? x + ', ' + y : '';   // the booth: does traffic queue at the arms?
    const a = await ev(`return census(${at})`);
    await sleep(6000);
    const b = await ev(`return census(${at})`);
    console.log(name.padEnd(15), JSON.stringify(a), JSON.stringify(b));
  }
  console.log('errors:', await evaluate('JSON.stringify(window.__err || [])'));
};
