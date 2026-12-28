'use strict';
// ---------------------------------------------------------------------------
// World generation, part 3: the road graph. City streets become straight
// edges. Highways and country roads are routed across the land on a coarse
// grid, smoothed into curves and joined to the towns at their gates.
// Below that: the queries the game uses at run time (nearest road, routes).
// ---------------------------------------------------------------------------
const ROAD_SPEED = { street: 170, avenue: 215, road: 285, highway: 370, dirt: 150 };
const RMAP = { dirt: 1, road: 2, highway: 3, track: 4 };

function measureEdge(e) {
  const p = e.pts, cum = e.cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + dist(p[i - 1].x, p[i - 1].y, p[i].x, p[i].y));
  e.len = cum[cum.length - 1];
}
const _sd = { t: 0 };
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 > 0 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  _sd.t = t;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

function genGraph(g) {
  const { strips } = g, nodes = g.nodes = [], edges = g.edges = [], nodeAt = g.nodeAt = new Map();
  const getNode = (tx, ty) => { const k = tx * 4096 + ty; let n = nodeAt.get(k); if (!n) { n = { id: nodes.length, tx, ty, x: tx * TILE, y: ty * TILE, hwH: 0, hwV: 0, adj: [], d: -1, r: 0, rural: false }; nodes.push(n); nodeAt.set(k, n); } return n; };
  g.newNode = (x, y) => { const n = { id: nodes.length, tx: Math.round(x / TILE), ty: Math.round(y / TILE), x, y, hwH: 0, hwV: 0, adj: [], d: -1, r: 0, rural: true }; nodes.push(n); return n; };
  g.link = e => { const a = nodes[e.a], b = nodes[e.b]; a.adj.push({ to: b.id, e, hw: e.hw, len: e.len, fwd: true }); b.adj.push({ to: a.id, e, hw: e.hw, len: e.len, fwd: false }); };
  g.unlink = e => { for (const id of [e.a, e.b]) nodes[id].adj = nodes[id].adj.filter(a => a.e !== e); };
  g.addEdge = (a, b, pts, hw, kind) => {
    const e = { id: edges.length, a: a.id, b: b.id, pts, hw, kind, speed: ROAD_SPEED[kind], cum: null, len: 0, rural: kind !== 'street' && kind !== 'avenue', spur: false };
    measureEdge(e); edges.push(e); g.link(e);
    return e;
  };
  for (const s of strips) {
    s.nodes = [...new Set(s.nodes)].sort((a, b) => a - b);
    s.nodeIds = s.nodes.map(p => { const n = s.o === 'h' ? getNode(p, s.c) : getNode(s.c, p); if (s.o === 'h') n.hwH = Math.max(n.hwH, s.hw); else n.hwV = Math.max(n.hwV, s.hw); return n.id; });
  }
  for (const s of strips) for (let i = 0; i + 1 < s.nodeIds.length; i++) {
    const a = nodes[s.nodeIds[i]], b = nodes[s.nodeIds[i + 1]];
    g.addEdge(a, b, [{ x: a.x, y: a.y }, { x: b.x, y: b.y }], s.hw, s.hw > 1 ? 'avenue' : 'street');
  }
}

function genRural(g) {
  const { R, noise, TW, TH, tiles, towns, nodes, edges, wdep, rmap } = g, CS = 4, GW = TW / CS, GH = TH / CS, NC = GW * GH;
  const base = new Float32Array(NC), wet = new Float32Array(NC), pen = new Float32Array(NC), blocked = new Uint8Array(NC), roadCell = new Int32Array(NC).fill(-1), gateCell = new Map();
  for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
    const c = cy * GW + cx, tx = cx * CS + 2, ty = cy * CS + 2;
    if (cx < 3 || cy < 3 || cx >= GW - 3 || cy >= GH - 3 || g.nearTown(tx, ty, 5)) { blocked[c] = 1; continue; }
    let wc = 0, deep = 0;
    for (const [ox, oy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const i = (ty + oy) * TW + tx + ox; if (tiles[i] === T.WATER) { wc++; if (wdep[i] >= 5) deep++; } }
    const t = tiles[ty * TW + tx];
    base[c] = 1 + noise(cx * 0.14 + 50, cy * 0.14) * 2.2 + (t === T.ROCK ? 7 : t === T.FOREST ? 0.4 : 0);
    wet[c] = wc ? (deep ? 30 : 9) : 0;
  }
  const cellOf = (px, py) => clamp(Math.floor(py / TILE / CS), 0, GH - 1) * GW + clamp(Math.floor(px / TILE / CS), 0, GW - 1);
  const cellPt = c => ({ x: ((c % GW) * CS + 2) * TILE, y: (((c / GW) | 0) * CS + 2) * TILE });
  for (const o of towns) for (const gt of o.gates) {
    gt.node = g.nodeAt.get(gt.tx * 4096 + gt.ty);
    gt.nx = gt.side === 'w' ? -1 : gt.side === 'e' ? 1 : 0; gt.ny = gt.side === 'n' ? -1 : gt.side === 's' ? 1 : 0;
    gt.ax = (gt.tx + gt.nx * 7) * TILE; gt.ay = (gt.ty + gt.ny * 7) * TILE;
    gt.cell = cellOf(gt.ax, gt.ay);
    blocked[gt.cell] = 0; if (!base[gt.cell]) base[gt.cell] = 1.2;
    gateCell.set(gt.cell, gt);
  }
  g.blockRect = (x0, y0, x1, y1) => { for (let cy = Math.floor(y0 / CS); cy <= Math.floor((y1 - 1) / CS); cy++) for (let cx = Math.floor(x0 / CS); cx <= Math.floor((x1 - 1) / CS); cx++) blocked[cy * GW + cx] = 1; };

  // Cheapest way over the land from one cell to the first cell that isGoal accepts.
  const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];
  // With `all`, it returns every goal cell it can reach instead: [{ c, cost, path }].
  const route = (start, isGoal, wetK, all) => {
    const dd = new Float64Array(NC).fill(Infinity), prev = new Int32Array(NC).fill(-1), heap = new Heap(), ends = [];
    const trace = (c, d0) => { const path = []; for (let u = c; u >= 0; u = prev[u]) path.push(u); path.reverse(); path.cost = d0; return path; };
    dd[start] = 0; heap.push(0, start);
    while (heap.size) {
      const d0 = heap.peekKey(), c = heap.pop();
      if (d0 > dd[c]) continue;
      if (c !== start && isGoal(c, d0)) { if (!all) return trace(c, d0); ends.push({ c, cost: d0, path: trace(c, d0) }); continue; }
      if (all && d0 > 380) break;
      if (roadCell[c] >= 0 && c !== start) continue;      // a new road ends at an existing one; it never crosses or follows it
      for (let k = 0; k < 8; k++) {
        const dx = DX[k], dy = DY[k], n = c + dy * GW + dx;
        if (blocked[n]) continue;
        if (dx && dy && roadCell[c + dx] >= 0 && roadCell[c + dy * GW] >= 0) continue;
        const nd = d0 + (dx && dy ? 1.414 : 1) * (base[n] + wet[n] * wetK + pen[n]);
        if (nd < dd[n]) { dd[n] = nd; prev[n] = c; heap.push(nd, n); }
      }
    }
    return all ? ends : null;
  };
  const chaikin = pts => {
    const out = [pts[0]];
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 }); }
    out.push(pts[pts.length - 1]);
    return out;
  };
  const tidy = pts => {   // drop points that sit on a straight line
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
      if (dist(a.x, a.y, b.x, b.y) < 4) continue;
      if (segDist(b.x, b.y, a.x, a.y, c.x, c.y) < 1.2 && dist(a.x, a.y, c.x, c.y) < 260) continue;
      out.push(b);
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  // Mark the road in the tile maps: bridges over water, cuttings through rock and forest.
  g.redge = new Uint8Array(TW * TH);
  const stamp = e => {
    const hwPx = (e.kind === 'dirt' ? 0.7 : e.hw) * TILE, p = e.pts, m = hwPx + 2.2 * TILE;
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1];
      const x0 = Math.max(1, Math.floor((Math.min(a.x, b.x) - m) / TILE)), x1 = Math.min(TW - 2, Math.floor((Math.max(a.x, b.x) + m) / TILE));
      const y0 = Math.max(1, Math.floor((Math.min(a.y, b.y) - m) / TILE)), y1 = Math.min(TH - 2, Math.floor((Math.max(a.y, b.y) + m) / TILE));
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (g.nearTown(tx, ty, 2)) continue;
        const d = segDist((tx + 0.5) * TILE, (ty + 0.5) * TILE, a.x, a.y, b.x, b.y), ti = ty * TW + tx, t = tiles[ti];
        if (d <= hwPx + 0.3 * TILE) rmap[ti] = Math.max(rmap[ti], RMAP[e.kind]);
        else if (d <= hwPx + 0.75 * TILE) g.redge[ti] = 1;   // the road may clip this tile: surfaceAt measures
        if (t === T.WATER) { if (d <= hwPx + 0.8 * TILE) tiles[ti] = T.BRIDGE; }
        else if (t === T.ROCK) { if (d <= hwPx + 1.6 * TILE) tiles[ti] = T.DIRT; }
        else if (t === T.FOREST) { if (d <= hwPx + 1.1 * TILE) tiles[ti] = T.GRASS; }
      }
    }
  };
  const cells = e => {
    const p = e.pts;
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1], n = Math.max(1, Math.ceil(dist(a.x, a.y, b.x, b.y) / 30));
      for (let k = 0; k <= n; k++) { const c = cellOf(lerp(a.x, b.x, k / n), lerp(a.y, b.y, k / n)); if (!blocked[c]) roadCell[c] = e.id; }
    }
    for (let c = 0; c < NC; c++) if (roadCell[c] === e.id) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const n = c + dy * GW + dx; if (n >= 0 && n < NC && roadCell[n] < 0) pen[n] = 4; }
  };
  const widen = (gt, hw) => { if (gt.ny) gt.node.hwV = Math.max(gt.node.hwV, hw); else gt.node.hwH = Math.max(gt.node.hwH, hw); gt.used = true; };
  // Where a new road meets the network at cell c: a free gate, or a T-junction cut into an existing road.
  const endAt = (c, hw) => {
    const gt = gateCell.get(c);
    if (gt && !gt.used) { widen(gt, hw); return { node: gt.node, pts: [{ x: gt.ax, y: gt.ay }, { x: gt.node.x, y: gt.node.y }] }; }
    const e = edges[roadCell[c]], cp = cellPt(c), p = e.pts;
    let k = 0, bd = Infinity;
    for (let i = 0; i < p.length; i++) { const d = dist(cp.x, cp.y, p[i].x, p[i].y); if (d < bd) { bd = d; k = i; } }
    if (p.length < 9) { const n = nodes[k < p.length / 2 ? e.a : e.b]; return { node: n, pts: [{ x: n.x, y: n.y }] }; }
    k = clamp(k, 3, p.length - 4);
    const n = g.newNode(p[k].x, p[k].y), far = nodes[e.b], tail = p.slice(k);
    g.unlink(e); e.pts = p.slice(0, k + 1); e.b = n.id; measureEdge(e); g.link(e);
    const e2 = g.addEdge(n, far, tail, e.hw, e.kind); e2.spur = e.spur; e2.bay = e.bay;
    cells(e); cells(e2);
    return { node: n, pts: [{ x: n.x, y: n.y }] };
  };
  const build = (from, lead, path, kind, hw) => {
    const end = endAt(path[path.length - 1], hw);
    let pts = lead.slice();
    for (let i = 1; i < path.length - 1; i++) pts.push(cellPt(path[i]));
    pts.push(...end.pts);
    if (from === end.node) return null;
    pts = tidy(chaikin(chaikin(pts)));
    const e = g.addEdge(from, end.node, pts, hw, kind);
    stamp(e); cells(e);
    return e;
  };
  const fromGate = (gt, isGoal, kind, hw, wetK) => {
    const path = route(gt.cell, isGoal, wetK);
    if (!path) return null;
    widen(gt, hw);
    return build(gt.node, [{ x: gt.node.x, y: gt.node.y }, { x: gt.ax, y: gt.ay }], path, kind, hw);
  };

  // ---- highways: every town is joined to the network, nearest town first
  const linked = new Set([0]), mc = { x: (towns[0].X0 + towns[0].X1) / 2, y: (towns[0].Y0 + towns[0].Y1) / 2 };
  const order = towns.slice(1).sort((a, b) => Math.hypot((a.X0 + a.X1) / 2 - mc.x, (a.Y0 + a.Y1) / 2 - mc.y) - Math.hypot((b.X0 + b.X1) / 2 - mc.x, (b.Y0 + b.Y1) / 2 - mc.y));
  const goalFor = (o, minCost) => (c, d) => { if (d < minCost) return false; if (roadCell[c] >= 0) return true; const gt = gateCell.get(c); return !!gt && !gt.used && gt.town !== o.id && linked.has(gt.town); };
  for (const o of order) {
    let best = null, bc = Infinity;
    for (const gt of o.gates) { const p = route(gt.cell, goalFor(o, 0), 1); if (p && p.cost < bc) { bc = p.cost; best = gt; } }
    if (best) fromGate(best, goalFor(o, 0), 'highway', 2, 1);
    linked.add(o.id);
  }
  // ---- country roads. A second way out of each town, to somewhere well away from its first road.
  const anyEnd = o => c => { if (roadCell[c] >= 0) return true; const gt = gateCell.get(c); return !!gt && !gt.used && gt.town !== o.id; };
  const cellGap = (a, b) => Math.hypot(a % GW - b % GW, ((a / GW) | 0) - ((b / GW) | 0));
  for (const o of [...order, towns[0]]) {
    let best = null, bg = null, bc = 250;
    for (const gt of o.gates) {
      if (gt.used) continue;
      for (const en of route(gt.cell, anyEnd(o), 1, true)) if (cellGap(en.c, gt.cell) >= (o.metro ? 34 : 26) && en.cost < bc) { bc = en.cost; best = en; bg = gt; }
    }
    if (best) { widen(bg, 1); build(bg.node, [{ x: bg.node.x, y: bg.node.y }, { x: bg.ax, y: bg.ay }], best.path, 'road', 1); }
  }
  // ---- back roads through the emptiest land: from a point far from everything to two distant parts of the network
  for (let k = 0; k < 4; k++) {
    const far = new Int16Array(NC).fill(-1), q = [];
    for (let c = 0; c < NC; c++) if (roadCell[c] >= 0 || (blocked[c] && c % GW > 2 && c % GW < GW - 3)) { far[c] = 0; q.push(c); }
    for (let h = 0; h < q.length; h++) { const c = q[h]; for (let d = 0; d < 8; d += 2) { const n = c + DY[d] * GW + DX[d]; if (n >= 0 && n < NC && far[n] < 0 && Math.abs(n % GW - c % GW) <= 1) { far[n] = far[c] + 1; q.push(n); } } }
    let wp = -1, ws = 16;
    for (let c = 0; c < NC; c++) if (!blocked[c] && wet[c] === 0 && base[c] < 6) { const sc = far[c] + R() * 5; if (sc > ws) { ws = sc; wp = c; } }
    if (wp < 0) break;
    const ends = route(wp, c => roadCell[c] >= 0 || (gateCell.has(c) && !gateCell.get(c).used), 1, true).sort((a, b) => a.cost - b.cost);
    if (!ends.length) { blocked[wp] = 1; continue; }
    const e1 = ends[0], wx = wp % GW, wy = (wp / GW) | 0;
    const e2 = ends.find(en => cellGap(en.c, e1.c) >= 34 && Math.abs(angDiff(Math.atan2(((en.c / GW) | 0) - wy, en.c % GW - wx), Math.atan2(((e1.c / GW) | 0) - wy, e1.c % GW - wx))) > 1.1);
    if (!e2) { const e = build(g.newNode(cellPt(wp).x, cellPt(wp).y), [cellPt(wp)], e1.path, 'dirt', 1); if (e) e.spur = true; continue; }
    const A = endAt(e1.c, 1), B = endAt(e2.c, 1);
    if (A.node === B.node) continue;
    let pts = A.pts.slice().reverse();
    for (let i = e1.path.length - 2; i >= 0; i--) pts.push(cellPt(e1.path[i]));
    for (let i = 1; i < e2.path.length - 1; i++) pts.push(cellPt(e2.path[i]));
    pts.push(...B.pts);
    const e = g.addEdge(A.node, B.node, tidy(chaikin(chaikin(pts))), 1, 'road');
    stamp(e); cells(e);
  }

  // ---- the bay bridge: one long crossing over the mouth of the bay, when both shores have a road
  {
    const bay = g.bay, wx = (bay.x - bay.rx) * TILE, wy = (bay.y + bay.sg * 16) * TILE;
    let be = null, bk = 0, bd = 90 * TILE;
    for (const e of edges) if (e.rural && !e.spur) for (let k = 3; k < e.pts.length - 3; k++) { const p = e.pts[k]; if (p.x > (bay.x - bay.rx * 0.5) * TILE) continue; const d = dist(p.x, p.y, wx, wy); if (d < bd) { bd = d; be = e; bk = k; } }
    if (be && roadCell[cellOf(be.pts[bk].x, be.pts[bk].y)] >= 0) {
      const p = be.pts[bk], c0 = cellOf(p.x, p.y), east = (bay.x + bay.rx * 0.5) / CS;
      const path = route(c0, c => roadCell[c] >= 0 && c % GW > east, 0.08);
      if (path && path.length < 110 && path.length > 8) {
        const st = endAt(c0, 2);
        const e = build(st.node, [{ x: st.node.x, y: st.node.y }], path, 'highway', 2);
        if (e) e.bay = true;
      }
    }
  }
  // Sites call this for their driveway: a small road from (px, py) to the nearest road.
  g.spur = (px, py, kind) => {
    const c0 = cellOf(px, py);
    blocked[c0] = 0; if (!base[c0]) base[c0] = 1.2;
    const path = route(c0, c => roadCell[c] >= 0, 1);
    if (!path) return null;
    const e = build(g.newNode(px, py), [{ x: px, y: py }], path, kind, 1);
    if (e) e.spur = true;
    return e;
  };
}

// Node sizes, districts, and the drawing data of the curved roads.
function finishGraph(g) {
  const { nodes, edges, TW, TH, dmap, districts, tiles } = g;
  for (const n of nodes) {
    if (n.rural) { let hw = 1, jr = 0; for (const a of n.adj) { hw = Math.max(hw, a.e.kind === 'dirt' ? 1 : a.hw); jr = Math.max(jr, a.e.kind === 'dirt' ? 0.7 : a.hw); } n.r = hw * TILE + 12; n.hwH = n.hwV = hw; n.jr = jr * TILE; n.jd = n.adj.every(a => a.e.kind === 'dirt'); continue; }
    n.hwH = n.hwH || 1; n.hwV = n.hwV || 1; n.r = Math.max(n.hwH, n.hwV) * TILE + 10;
    let d = dmap[clamp(n.ty, 0, TH - 1) * TW + clamp(n.tx, 0, TW - 1)];
    if (d < 0) { let bd = 1e9; for (const q of districts) { const dd = Math.hypot(q.cx - n.x, q.cy - n.y); if (dd < bd) { bd = dd; d = q.id; } } }
    n.d = d; districts[d].nodeIds.push(n.id);
  }
  for (const e of edges) {
    if (!e.rural) continue;
    const p = e.pts, nrm = e.nrm = [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      nrm.push({ x: -(b.y - a.y) / l, y: (b.x - a.x) / l });
      x0 = Math.min(x0, p[i].x); y0 = Math.min(y0, p[i].y); x1 = Math.max(x1, p[i].x); y1 = Math.max(y1, p[i].y);
    }
    e.bb = [x0, y0, x1, y1];
    e.m0 = Math.min(nodes[e.a].r, e.len * 0.4); e.m1 = e.len - Math.min(nodes[e.b].r, e.len * 0.4);
    // where the road meets a town it stops at the edge of the ring road
    const trim = (n, q0, q1) => (n.rural ? 0 : Math.min(e.len * 0.3, (Math.abs(q1.y - q0.y) > Math.abs(q1.x - q0.x) ? n.hwH : n.hwV) * TILE));
    e.d0 = trim(nodes[e.a], p[0], p[1]); e.d1 = e.len - trim(nodes[e.b], p[p.length - 1], p[p.length - 2]);
    // bridge spans, as ranges of arc length
    e.br = [];
    let open = -1;
    for (let i = 0; i < p.length; i++) {
      const t = tiles[clamp(Math.floor(p[i].y / TILE), 0, TH - 1) * TW + clamp(Math.floor(p[i].x / TILE), 0, TW - 1)], on = t === T.BRIDGE;
      if (on && open < 0) open = Math.max(0, e.cum[i] - 50);
      if (!on && open >= 0) { e.br.push([open, Math.min(e.len, e.cum[i] + 10)]); open = -1; }
    }
    if (open >= 0) e.br.push([open, e.len]);
  }
}

// ---- run-time queries ---------------------------------------------------------
const EG = 8 * TILE;   // cell size of the road lookup grid
const _ea = { x: 0, y: 0, tx: 1, ty: 0, i: 0 };
// Point and direction on an edge at arc length s, measured from node a.
function edgeAt(e, s) {
  const c = e.cum, p = e.pts;
  let i = 0;
  if (p.length > 2) { let lo = 0, hi = p.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m] <= s) lo = m; else hi = m - 1; } i = lo; }
  const a = p[i], b = p[i + 1], l = c[i + 1] - c[i] || 1, t = clamp((s - c[i]) / l, 0, 1);
  _ea.x = a.x + (b.x - a.x) * t; _ea.y = a.y + (b.y - a.y) * t; _ea.tx = (b.x - a.x) / l; _ea.ty = (b.y - a.y) / l; _ea.i = i;
  return _ea;
}
// Points along an edge between two arc lengths, in travel order.
function spanPts(e, s0, s1, out) {
  out = out || [];
  const c = e.cum, p = e.pts, push = (x, y) => { const l = out[out.length - 1]; if (!l || Math.abs(l.x - x) + Math.abs(l.y - y) > 1) out.push({ x, y }); };
  let q = edgeAt(e, s0); push(q.x, q.y);
  if (s1 >= s0) { for (let i = 1; i < p.length - 1; i++) if (c[i] > s0 && c[i] < s1) push(p[i].x, p[i].y); }
  else for (let i = p.length - 2; i > 0; i--) if (c[i] < s0 && c[i] > s1) push(p[i].x, p[i].y);
  q = edgeAt(e, s1); push(q.x, q.y);
  return out;
}
function buildRoadIndex(w) {
  const GW = w.GW = Math.ceil(w.PW / EG), GH = w.GH = Math.ceil(w.PH / EG);
  const eg = w.eg = Array.from({ length: GW * GH }, () => []), ng = w.ng = Array.from({ length: GW * GH }, () => []);
  for (const e of w.edges) for (let i = 0; i + 1 < e.pts.length; i++) {
    const a = e.pts[i], b = e.pts[i + 1];
    const x0 = clamp(Math.floor(Math.min(a.x, b.x) / EG), 0, GW - 1), x1 = clamp(Math.floor(Math.max(a.x, b.x) / EG), 0, GW - 1), y0 = clamp(Math.floor(Math.min(a.y, b.y) / EG), 0, GH - 1), y1 = clamp(Math.floor(Math.max(a.y, b.y) / EG), 0, GH - 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) eg[y * GW + x].push(e.id * 4096 + i);
  }
  for (const n of w.nodes) ng[clamp(Math.floor(n.y / EG), 0, GH - 1) * GW + clamp(Math.floor(n.x / EG), 0, GW - 1)].push(n);
}
// The closest point on any road. Returns { e, s, d, x, y } or null when nothing is within maxR.
function nearestEdge(x, y, maxR, skipSpur) {
  const GW = W.GW, GH = W.GH, gx = Math.floor(x / EG), gy = Math.floor(y / EG), rings = Math.ceil((maxR || 2400) / EG);
  let best = null, bd = maxR || 2400;
  for (let r = 0; r <= rings; r++) {
    if (best && bd <= (r - 1) * EG) break;
    for (let cy = gy - r; cy <= gy + r; cy++) {
      if (cy < 0 || cy >= GH) continue;
      for (let cx = gx - r; cx <= gx + r; cx++) {
        if (cx < 0 || cx >= GW || Math.max(Math.abs(cx - gx), Math.abs(cy - gy)) !== r) continue;
        for (const code of W.eg[cy * GW + cx]) {
          const e = W.edges[(code / 4096) | 0], i = code % 4096, a = e.pts[i], b = e.pts[i + 1];
          if (skipSpur && e.spur) continue;
          const d = segDist(x, y, a.x, a.y, b.x, b.y);
          if (d < bd) { bd = d; const t = _sd.t; best = { e, s: e.cum[i] + (e.cum[i + 1] - e.cum[i]) * t, d, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
        }
      }
    }
  }
  return best;
}
function nearestNode(x, y) {
  const GW = W.GW, GH = W.GH, gx = clamp(Math.floor(x / EG), 0, GW - 1), gy = clamp(Math.floor(y / EG), 0, GH - 1);
  let best = null, bd = Infinity;
  for (let r = 0; r < Math.max(GW, GH); r++) {
    if (best && bd <= (r - 1) * EG) break;
    for (let cy = gy - r; cy <= gy + r; cy++) {
      if (cy < 0 || cy >= GH) continue;
      for (let cx = gx - r; cx <= gx + r; cx++) {
        if (cx < 0 || cx >= GW || Math.max(Math.abs(cx - gx), Math.abs(cy - gy)) !== r) continue;
        for (const n of W.ng[cy * GW + cx]) { const d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = n; } }
      }
    }
  }
  return best;
}
function nodesInRing(x, y, rMin, rMax) {
  const GW = W.GW, GH = W.GH, out = [];
  for (let cy = Math.max(0, Math.floor((y - rMax) / EG)); cy <= Math.min(GH - 1, Math.floor((y + rMax) / EG)); cy++) for (let cx = Math.max(0, Math.floor((x - rMax) / EG)); cx <= Math.min(GW - 1, Math.floor((x + rMax) / EG)); cx++)
    for (const n of W.ng[cy * GW + cx]) { const d = Math.hypot(n.x - x, n.y - y); if (d >= rMin && d <= rMax) out.push(n); }
  return out;
}

// A* over the road graph. srcs: [[node id, starting cost]], goals: Map(node id -> cost from there to the target).
const _as = { g: null, prev: null, pe: null, stamp: null, n: 0, gen: 0 };
function astar(srcs, goals, hx, hy) {
  const N = W.nodes, n = N.length, A = _as;
  if (A.n !== n) { A.g = new Float64Array(n); A.prev = new Int32Array(n); A.pe = new Array(n); A.stamp = new Uint32Array(n); A.n = n; A.gen = 0; }
  const gen = ++A.gen, G = A.g, heap = new Heap();
  const h = id => Math.hypot(N[id].x - hx, N[id].y - hy);
  for (const [id, c] of srcs) if (A.stamp[id] !== gen || c < G[id]) { A.stamp[id] = gen; G[id] = c; A.prev[id] = -1; A.pe[id] = null; heap.push(c + h(id), id); }
  let best = -1, bc = Infinity;
  while (heap.size) {
    const f = heap.peekKey(), u = heap.pop();
    if (f >= bc) break;
    const gu = G[u];
    if (f > gu + h(u) + 0.01) continue;
    if (goals.has(u)) { const c = gu + goals.get(u); if (c < bc) { bc = c; best = u; } }
    for (const a of N[u].adj) {
      const nd = gu + a.len * (a.e.kind === 'dirt' ? 1.6 : 1);
      if (A.stamp[a.to] !== gen || nd < G[a.to]) { A.stamp[a.to] = gen; G[a.to] = nd; A.prev[a.to] = u; A.pe[a.to] = a.e; heap.push(nd + h(a.to), a.to); }
    }
  }
  if (best < 0) return null;
  const ns = [], es = [];
  for (let u = best; u >= 0; u = A.prev[u]) { ns.push(u); if (A.pe[u]) es.push(A.pe[u]); }
  ns.reverse(); es.reverse();
  return { nodes: ns, edges: es, cost: bc };
}
// Node-to-node path, as a list of node ids with .len and .edges.
function findPath(from, to) {
  const r = astar([[from, 0]], new Map([[to, 0]]), W.nodes[to].x, W.nodes[to].y);
  if (!r) return null;
  const path = r.nodes; path.len = r.cost; path.edges = r.edges;
  return path;
}
// A drivable polyline from one point to another along the roads: { pts, len } or null. The points are on the
// centre lines, and each carries o, how far right of it lane 0 is (as lanePoint has it): 0 at the two ends.
const laneOff = e => (e.kind === 'dirt' ? 0.2 : 0.5) * TILE;
function routePts(ax, ay, bx, by) {
  const A = nearestEdge(ax, ay, 3200), B = nearestEdge(bx, by, 3200);
  if (!A || !B) return null;
  const pts = [{ x: ax, y: ay, o: 0 }], span = (e, s0, s1) => { const n = pts.length; spanPts(e, s0, s1, pts); for (let i = n; i < pts.length; i++) pts[i].o = laneOff(e); };
  if (A.e === B.e) { span(A.e, A.s, B.s); pts.push({ x: bx, y: by, o: 0 }); return { pts, len: Math.abs(A.s - B.s) + A.d + B.d, nodes: [] }; }
  const r = astar([[A.e.a, A.s], [A.e.b, A.e.len - A.s]], new Map([[B.e.a, B.s], [B.e.b, B.e.len - B.s]]), bx, by);
  if (!r) return null;
  const first = r.nodes[0], last = r.nodes[r.nodes.length - 1];
  span(A.e, A.s, first === A.e.a ? 0 : A.e.len);
  for (let i = 0; i < r.edges.length; i++) { const e = r.edges[i], fwd = e.a === r.nodes[i]; span(e, fwd ? 0 : e.len, fwd ? e.len : 0); }
  span(B.e, last === B.e.a ? 0 : B.e.len, B.s);
  pts.push({ x: bx, y: by, o: 0 });
  return { pts, len: r.cost + A.d + B.d, nodes: r.nodes };   // nodes: the junctions on the way, for the sat-nav
}
// A route moved into the lane a car drives in: each point right of the way by its o. The way at a point is the
// mean of the two segments that meet there, and the move is stretched so that the two moved segments meet at a
// corner (at most twice o, for a hairpin): a right turn cuts tight and a left turn swings wide. A point next to
// an end (o = 0, the car or the goal) moves square to its road segment, so the line does not hook back there.
function lanePts(pts) {
  const n = pts.length, dx = [], dy = [], out = [];
  for (let i = 0; i + 1 < n; i++) { const x = pts[i + 1].x - pts[i].x, y = pts[i + 1].y - pts[i].y, l = Math.hypot(x, y); dx.push(l > 0.5 ? x / l : NaN); dy.push(l > 0.5 ? y / l : NaN); }
  for (let i = 1; i < dx.length; i++) if (isNaN(dx[i])) { dx[i] = dx[i - 1]; dy[i] = dy[i - 1]; }   // a segment too short to have a way takes its neighbour's
  for (let i = dx.length - 2; i >= 0; i--) if (isNaN(dx[i])) { dx[i] = dx[i + 1]; dy[i] = dy[i + 1]; }
  for (let i = 0; i < n; i++) {
    const p = pts[i], o = p.o || 0;
    if (!o || isNaN(dx[0])) { out.push({ x: p.x, y: p.y }); continue; }
    const inn = i > 0 && pts[i - 1].o, outw = i < n - 1 && pts[i + 1].o;
    let ax = i > 0 ? dx[i - 1] : dx[i], ay = i > 0 ? dy[i - 1] : dy[i], bx = i < n - 1 ? dx[i] : ax, by = i < n - 1 ? dy[i] : ay;
    if (inn && !outw) { bx = ax; by = ay; } else if (outw && !inn) { ax = bx; ay = by; }
    const mx = ax + bx, my = ay + by, ml = Math.hypot(mx, my);
    if (ml < 0.01) { out.push({ x: p.x - ay * o, y: p.y + ax * o }); continue; }   // straight back the way it came: square to the way in
    const k = o * Math.min(2, 2 / ml);   // ml / 2 is the cosine of half the angle between the two ways
    out.push({ x: p.x - my / ml * k, y: p.y + mx / ml * k });
  }
  return out;
}
// A route as it is drawn: on the road only, from the point of it nearest to you. Its first point is you, or where you
// were when it was made, and a line from there across the grass to the road is what the user asked to have removed.
function routeAhead(pts) {
  if (!pts || pts.length < 3) return null;
  let at = 1, bx = pts[1].x, by = pts[1].y, bd = Infinity;
  for (let i = 1, run = 0; i + 1 < pts.length && run < 420; i++) {
    const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy, k = l2 ? clamp(((P.x - a.x) * dx + (P.y - a.y) * dy) / l2, 0, 1) : 0, x = a.x + dx * k, y = a.y + dy * k, d = dist(P.x, P.y, x, y);
    if (d < bd - 0.01) { bd = d; at = i; bx = x; by = y; }
    run += Math.sqrt(l2);
  }
  return [{ x: bx, y: by }, ...pts.slice(at + 1)];
}
const roadDist = (ax, ay, bx, by) => { const r = routePts(ax, ay, bx, by); return r ? r.len + 200 : dist(ax, ay, bx, by) * 1.4; };
