'use strict';
// ---------------------------------------------------------------------------
// World generation, part 4: landmarks in the countryside, points of interest,
// street furniture, stunt ramps, hidden tapes and the landmark events. Then
// generateWorld(), which runs all the parts, and the collision and placement queries.
// ---------------------------------------------------------------------------
function genSites(g) {
  const { R, TW, TH, tiles, rmap, fill, get } = g, sites = g.sites;
  const dR = g.bfs(i => rmap[i] > 0, 60);     // tiles to the nearest country road
  const okRect = (x0, y0, x1, y1) => {
    if (x0 < 16 || y0 < 16 || x1 > TW - 16 || y1 > TH - 16) return false;
    for (const o of g.towns) if (x0 < o.X1 + 18 && x1 > o.X0 - 18 && y0 < o.Y1 + 18 && y1 > o.Y0 - 18) return false;
    for (const s of sites) if (x0 < s.x1 + 6 && x1 > s.x0 - 6 && y0 < s.y1 + 6 && y1 > s.y0 - 6) return false;
    for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) { const i = y * TW + x, t = tiles[i]; if (t === T.WATER || t === T.BRIDGE || rmap[i]) return false; }
    return true;
  };
  const place = (kind, w, h, tries, score) => {
    let best = null, bs = -1e8;
    for (let i = 0; i < tries; i++) {
      const x0 = R.int(16, TW - 16 - w), y0 = R.int(16, TH - 16 - h);
      if (!okRect(x0, y0, x0 + w, y0 + h)) continue;
      const s = score(x0, y0);
      if (s > bs) { bs = s; best = { kind, x0, y0, x1: x0 + w, y1: y0 + h }; }
    }
    if (!best) return null;
    best.x = (best.x0 + best.x1) / 2 * TILE; best.y = (best.y0 + best.y1) / 2 * TILE; best.pois = []; best.name = ''; best.road = 'dirt';
    sites.push(best);
    return best;
  };
  const rd = (x, y, w, h) => dR[(y + (h >> 1)) * TW + x + (w >> 1)];
  const nearRoad = (w, h) => (x, y) => -Math.abs(rd(x, y, w, h) - 14) + R() * 8;
  // the driveway starts on the side that faces the nearest road
  const entrance = s => {
    const mx = (s.x0 + s.x1) >> 1, my = (s.y0 + s.y1) >> 1;
    let bd = 1e9;
    for (const [ex, ey, ox, oy] of [[mx, s.y0, 0, -4], [mx, s.y1 - 1, 0, 4], [s.x0, my, -4, 0], [s.x1 - 1, my, 4, 0]]) {
      const d = dR[(ey + oy) * TW + ex + ox] + (get(ex + ox, ey + oy) === T.WATER ? 500 : 0);
      if (d < bd) { bd = d; s.ex = ex; s.ey = ey; }
    }
  };
  const spot = (tx, ty, a, type) => g.spots.push({ x: tx * TILE, y: ty * TILE, a, d: -1, type: type || null });
  let s;

  for (let i = 0; i < 3; i++) if ((s = place('gas', 10, 7, 600, (x, y) => { const d = rd(x, y, 10, 7); return d >= 5 && d <= 11 ? R() : -1e9; }))) {
    fill(s.x0, s.y0, s.x1, s.y1, T.PLAZA, 2);
    g.addBuilding(s.x0 + 3, s.y0 + 1, 4, 2, 'shop', -1, 2);
    s.name = 'Roadside Paint & Plates'; s.road = 'road';
    s.pois.push(['garage', s.x0 + 5, s.y0 + 4, s.name], ['phone', s.x0 + 8, s.y0 + 2, 'Payphone']);
    entrance(s);
  }
  if ((s = place('motel', 18, 9, 400, nearRoad(18, 9)))) {
    fill(s.x0, s.y0, s.x1, s.y1, T.PLAZA, 2);
    g.addBuilding(s.x0 + 2, s.y0 + 1, 14, 2, 'shop', -1, 2);
    g.parkingRect(s.x0 + 2, s.y0 + 5, s.x0 + 16, s.y0 + 7, -1);
    s.name = R.pick(NM.motel); s.road = 'road';
    s.pois.push(['motel', s.x0 + 9, s.y0 + 3, s.name], ['phone', s.x0 + 16, s.y0 + 3, 'Payphone']);
    entrance(s);
  }
  // the derby is fought in the open round the scrapyard, so it keeps away from rock, which pins cars against it
  const rocky = (x, y, w, h, m) => { let n = 0; for (let yy = y - m; yy < y + h + m; yy += 2) for (let xx = x - m; xx < x + w + m; xx += 2) if (get(xx, yy) === T.ROCK) n++; return n; };
  if ((s = place('scrapyard', 16, 12, 400, (x, y) => nearRoad(16, 12)(x, y) - rocky(x, y, 16, 12, 18) * 4))) {
    fill(s.x0, s.y0, s.x1, s.y1, T.PLAZA, 0);
    for (let y = s.y0 + 1; y < s.y1 - 1; y += 2) for (let x = s.x0 + 1; x + 2 <= s.x0 + 9; x += 3) if (R.chance(0.7)) g.addBuilding(x, y, 2, 1, 'container', -1, 0);
    g.addBuilding(s.x0 + 11, s.y0 + 1, 4, 3, 'warehouse', -1, 2);
    s.name = R.pick(NM.last) + ' Scrap & Salvage';
    s.pois.push(['chop', s.x0 + 13, s.y0 + 5, s.name]);
    entrance(s);
  }
  const farmNames = R.shuffle(NM.farm.slice());
  for (let i = 0; i < 2; i++) if ((s = place('farm', 14, 11, 400, (x, y) => nearRoad(14, 11)(x, y) + (get(x + 7, y + 5) === T.FIELD ? 12 : 0)))) {
    for (let y = s.y0 - 12; y < s.y1 + 12; y++) for (let x = s.x0 - 12; x < s.x1 + 12; x++) { const t = get(x, y), ii = y * TW + x; if ((t === T.GRASS || t === T.DIRT || t === T.FOREST) && !rmap[ii] && thash(x >> 3, y >> 3) % 5) tiles[ii] = T.FIELD; }
    fill(s.x0, s.y0, s.x1, s.y1, T.YARD);
    fill(s.x0 + 1, s.y0 + 6, s.x1 - 1, s.y1 - 1, T.PLAZA, 0);
    g.addBuilding(s.x0 + 1, s.y0 + 1, 5, 4, 'barn', -1, 2);
    g.addBuilding(s.x0 + 9, s.y0 + 1, 3, 3, 'house', -1, 2);
    g.addBuilding(s.x0 + 7, s.y0 + 2, 1, 1, 'hangar', -1, 0);
    spot(s.x0 + 4, s.y0 + 8, 0, 'tractor'); spot(s.x0 + 10, s.y0 + 8, 0, 'pickup');
    s.name = farmNames[i];
    entrance(s);
  }
  // quarry: a rock rim round a gravel floor, with a pond to jump. The way in lines up with the ramps.
  if ((s = place('quarry', 26, 14, 500, (x, y) => { let n = 0; for (let k = 0; k < 24; k++) if (get(x + R.int(-16, 42), y + R.int(-16, 30)) === T.ROCK) n++; return n * 2 + nearRoad(26, 14)(x, y); }))) {
    fill(s.x0, s.y0, s.x1, s.y1, T.ROCK);
    fill(s.x0 + 2, s.y0 + 2, s.x1 - 2, s.y1 - 2, T.PLAZA, 0);
    const my = (s.y0 + s.y1) >> 1, mx = (s.x0 + s.x1) >> 1, west = dR[my * TW + s.x0 - 4] <= dR[my * TW + s.x1 + 3];
    fill(west ? s.x0 : s.x1 - 2, my - 1, west ? s.x0 + 2 : s.x1, my + 2, T.PLAZA, 0);
    fill(mx - 3, my - 2, mx + 2, my + 3, T.WATER);
    g.ramps.push({ x: (mx - 3.5) * TILE, y: (my + 0.5) * TILE, a: 0, need: 6 * TILE }, { x: (mx + 2.5) * TILE, y: (my + 0.5) * TILE, a: Math.PI, need: 6 * TILE });
    s.name = 'The Diggings'; s.ex = west ? s.x0 : s.x1 - 1; s.ey = my;
  }
  // airstrip: the longest straight in the county, and a ramp off the end of it
  if ((s = place('airstrip', 60, 11, 600, (x, y) => nearRoad(60, 11)(x, y) - rocky(x, y, 60, 11, 6) * 4))) {   // no rock beside the runway to catch a wide turn
    fill(s.x0, s.y0, s.x1, s.y0 + 6, T.TARMAC, 1);
    fill(s.x0 + 2, s.y0 + 7, s.x0 + 24, s.y1, T.PLAZA, 2);
    fill(s.x0 + 16, s.y0 + 6, s.x0 + 22, s.y0 + 7, T.TARMAC, 0);
    g.addBuilding(s.x0 + 3, s.y0 + 8, 5, 3, 'hangar', -1, 0); g.addBuilding(s.x0 + 9, s.y0 + 8, 5, 3, 'hangar', -1, 0);
    spot(s.x0 + 17, s.y0 + 9, Math.PI / 2, 'super'); spot(s.x0 + 19, s.y0 + 9, Math.PI / 2, 'sports'); spot(s.x0 + 21, s.y0 + 9, Math.PI / 2, 'bike');
    g.ramps.push({ x: (s.x1 - 2.5) * TILE, y: (s.y0 + 3) * TILE, a: 0, need: 5 * TILE });
    s.name = 'Gull Field airstrip'; s.road = 'road'; s.ex = s.x0 + 15; s.ey = s.y1 - 1;
  }
  // speedway: an oval that is not part of the road network
  if ((s = place('speedway', 46, 28, 600, nearRoad(46, 28)))) {
    fill(s.x0, s.y0, s.x1, s.y1, T.GRASS);
    const cx = s.x, cy = s.y, L = 13 * TILE, r = 8.5 * TILE, pts = [];
    for (let k = 0; k <= 4; k++) pts.push({ x: cx - L + 2 * L * k / 4, y: cy - r });
    for (let k = 1; k < 12; k++) { const a = -Math.PI / 2 + Math.PI * k / 12; pts.push({ x: cx + L + Math.cos(a) * r, y: cy + Math.sin(a) * r }); }
    for (let k = 0; k <= 4; k++) pts.push({ x: cx + L - 2 * L * k / 4, y: cy + r });
    for (let k = 1; k < 12; k++) { const a = Math.PI / 2 + Math.PI * k / 12; pts.push({ x: cx - L + Math.cos(a) * r, y: cy + Math.sin(a) * r }); }
    pts.push({ x: pts[0].x, y: pts[0].y });
    const tr = { id: g.tracks.length, pts, hw: 1.7, kind: 'track', site: sites.length - 1 };
    measureEdge(tr); g.tracks.push(tr);
    for (let y = s.y0; y < s.y1; y++) for (let x = s.x0; x < s.x1; x++) for (let k = 0; k + 1 < pts.length; k++) if (segDist((x + 0.5) * TILE, (y + 0.5) * TILE, pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y) < 2 * TILE) { rmap[y * TW + x] = RMAP.track; break; }
    const mx = (s.x0 + s.x1) >> 1;
    fill(mx - 2, s.y1 - 5, mx + 2, s.y1, T.TARMAC, 0);
    g.addBuilding(mx - 10, s.y0, 20, 2, 'shop', -1, 2);
    g.addBuilding(mx - 3, ((s.y0 + s.y1) >> 1) - 1, 6, 2, 'warehouse', -1, 0);
    spot(mx - 6, ((s.y0 + s.y1) >> 1) + 3, 0, 'muscle'); spot(mx + 6, ((s.y0 + s.y1) >> 1) + 3, 0, 'sports');
    s.name = 'Hotwire Speedway'; s.road = 'road'; s.ex = mx; s.ey = s.y1 - 1; s.track = tr.id;
    s.pois.push(['race', mx, s.y1 - 2, s.name]);
  }
  // lighthouse on the coast
  if ((s = place('lighthouse', 6, 6, 900, (x, y) => { const d = g.dW[(y + 3) * TW + x + 3]; return d >= 4 && d <= 7 ? R() + (g.wdep[0] ? 0 : 0) : -1e9; }))) {
    fill(s.x0, s.y0, s.x1, s.y1, T.SAND);
    fill(s.x0 + 1, s.y0 + 1, s.x1 - 1, s.y1 - 1, T.PLAZA, 1);
    g.addBuilding(s.x0 + 2, s.y0 + 2, 2, 2, 'light', -1, 0);
    s.name = 'Lantern Point light';
    entrance(s);
  }
  // boat ramps: a small lot with a pier
  for (let i = 0; i < 2; i++) {
    let side = null;
    const probe = (x, y) => { for (const [sd, px, py, dx, dy] of [['n', x + 4, y, 0, -1], ['s', x + 4, y + 5, 0, 1], ['w', x, y + 3, -1, 0], ['e', x + 7, y + 3, 1, 0]]) { let ok = true, first = 0; for (let k = 2; k <= 13; k++) { const w = get(px + dx * k, py + dy * k) === T.WATER; if (w && !first) first = k; if (k >= 6 && !w) ok = false; } if (ok && first && first <= 5) return sd; } return null; };
    if ((s = place('marina', 8, 6, 2500, (x, y) => (probe(x, y) ? R() : -1e9)))) {
      side = probe(s.x0, s.y0);
      fill(s.x0, s.y0, s.x1, s.y1, T.PLAZA, 2);
      const horiz = side === 'n' || side === 's', dir = side === 'n' || side === 'w' ? -1 : 1, along = horiz ? s.x0 + 3 : s.y0 + 2, base = side === 'n' ? s.y0 - 1 : side === 's' ? s.y1 : side === 'w' ? s.x0 - 1 : s.x1;
      for (let k = 0; k < 13; k++) for (let wv = 0; wv < 2; wv++) { const q = base + dir * k, x = horiz ? along + wv : q, y = horiz ? q : along + wv; tiles[y * TW + x] = T.DOCK; }
      for (const sg of [-1, 1]) for (const k of [8, 11]) { const q = base + dir * k, c = along + (sg < 0 ? -1 : 2), x = horiz ? c : q, y = horiz ? q : c; if (get(x, y) === T.WATER) g.moor.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, a: horiz ? Math.PI / 2 * dir : (dir > 0 ? 0 : Math.PI), town: -1 }); }
      g.addBuilding(side === 'w' ? s.x1 - 3 : s.x0, side === 'n' ? s.y1 - 2 : s.y0, 3, 2, 'shop', -1, 2);
      s.name = 'County boat ramp';
      const opp = { n: [s.x0 + 4, s.y1 - 1], s: [s.x0 + 4, s.y0], w: [s.x1 - 1, s.y0 + 3], e: [s.x0, s.y0 + 3] }[side];
      s.ex = opp[0]; s.ey = opp[1];
    }
  }
  for (const st of sites) g.blockRect(st.x0, st.y0, st.x1, st.y1);
  for (const st of sites) st.edge = g.spur((st.ex + 0.5) * TILE, (st.ey + 0.5) * TILE, st.road);
}

function genDetail(g) {
  const { R, noise, seed, TW, TH, tiles, aux, rmap, bmap, strips, nodes, districts, buildings, spots, blocks, towns, get } = g;
  // ---- zebra crossings and lane-marking segments (city streets)
  const marks = g.marks = [];
  for (const s of strips) {
    const perp = i => { const n = nodes[s.nodeIds[i]]; return s.o === 'h' ? n.hwV : n.hwH; };
    const inBox = t => s.nodes.some((p, i) => t + 0.5 > p - perp(i) && t + 0.5 < p + perp(i));
    const zebra = t => {
      if (t < s.a || t >= s.b || inBox(t)) return;
      for (let q = s.c - s.hw; q < s.c + s.hw; q++) { const x = s.o === 'h' ? t : q, y = s.o === 'h' ? q : t, i = y * TW + x; if (tiles[i] === T.ROAD) { tiles[i] = T.XWALK; aux[i] = s.o === 'h' ? 0 : 1; } }
    };
    s.nodes.forEach((p, i) => { zebra(p - perp(i) - 1); zebra(p + perp(i)); });
    for (let i = 0; i + 1 < s.nodes.length; i++) {
      const a = s.nodes[i] + perp(i) + 1, b = s.nodes[i + 1] - perp(i + 1) - 1;
      if (b - a >= 1) marks.push({ o: s.o, c: s.c, a, b, hw: s.hw });
    }
  }
  // ---- street lamps and trees
  const lamps = g.lamps = [], trees = g.trees = [];
  for (const m of marks) {
    let k = 0;
    for (let t = m.a + 2; t < m.b - 1; t += 6, k++) {
      const sgn = k % 2 ? 1 : -1, q = sgn > 0 ? m.c + m.hw : m.c - m.hw - 1, tx = m.o === 'h' ? t : q, ty = m.o === 'h' ? q : t;
      if (get(tx, ty) === T.WALK) lamps.push({ x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, dead: false });
    }
  }
  for (let y = 1; y < TH - 1; y++) for (let x = 1; x < TW - 1; x++) {
    const i = y * TW + x, t = tiles[i];
    if (t !== T.FOREST && t !== T.GRASS && t !== T.PARK && t !== T.YARD && t !== T.SAND && t !== T.DIRT && !(t === T.PLAZA && aux[i] === 1)) continue;
    if (rmap[i] || rmap[i - 1] || rmap[i + 1] || rmap[i - TW] || rmap[i + TW]) continue;
    const h = (thash(x, y) ^ seed) >>> 0, u = (h % 1000) / 1000;
    let p = 0, k = (h >>> 3) % 3, r = 15 + ((h >>> 5) % 12);
    if (t === T.FOREST) { p = 0.36; k = 4 + (h >>> 3) % 2; r = 19 + ((h >>> 5) % 13); }
    else if (t === T.PARK) p = 0.3; else if (t === T.YARD) p = 0.2;
    else if (t === T.GRASS) p = 0.025 + (noise(x * 0.15 + 9, y * 0.15) > 0.6 ? 0.26 : 0);
    else if (t === T.SAND) { p = 0.014; k = 3; r = 20; }
    else if (t === T.DIRT) { p = 0.02; k = 6; r = 9 + ((h >>> 5) % 5); }
    else p = 0.05;
    if (u < p) trees.push({ x: (x + 0.2 + ((h >>> 10) % 60) / 100) * TILE, y: (y + 0.2 + ((h >>> 17) % 60) / 100) * TILE, r, k });
  }
  // ---- frontages: pavement tiles facing a street, used for markers and jobs
  const fronts = g.fronts = [];
  for (const blk of blocks) {
    const d = districts[blk.d];
    const add = (tx, ty, nx, ny) => {
      const rt = get(tx + nx, ty + ny);
      if (rt !== T.ROAD && rt !== T.XWALK) return;
      const f = { tx, ty, nx, ny, x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, rx: (tx + nx + 0.5) * TILE, ry: (ty + ny + 0.5) * TILE, bld: get(tx - nx, ty - ny) === T.BLDG, d: d.id, used: false };
      fronts.push(f); d.fronts.push(f);
    };
    for (let x = blk.x0 + 1; x < blk.x1 - 1; x += 2) { add(x, blk.y0, 0, -1); add(x, blk.y1 - 1, 0, 1); }
    for (let y = blk.y0 + 1; y < blk.y1 - 1; y += 2) { add(blk.x0, y, -1, 0); add(blk.x1 - 1, y, 1, 0); }
  }
  for (const s of spots) if (s.d >= 0) districts[s.d].spots.push(s);

  // ---- tiers: you start in the fishing village and work towards downtown
  const townD = districts.filter(d => !towns[d.town].metro), metroD = districts.filter(d => towns[d.town].metro);
  const startD = townD.find(d => towns[d.town].kind === 'village') || townD[0] || metroD.find(d => d.type === 'residential') || districts[0];
  const down = metroD.find(d => d.type === 'downtown') || metroD[0], ind = metroD.find(d => d.type === 'industrial') || metroD[0];
  const byTier = [startD, ...districts.filter(d => d !== startD && d !== down).sort((a, b) => Math.hypot(a.cx - startD.cx, a.cy - startD.cy) - Math.hypot(b.cx - startD.cx, b.cy - startD.cy))];
  if (down !== startD) byTier.push(down);
  byTier.forEach((d, k) => { d.tier = k; });
  g.starter = startD.id;
  // Roles use the existing geography without drawing a random number or moving an old save's districts.
  down.campaign = 'exchange';
  const candidates = byTier.filter(d => d !== down && d !== startD);
  for (const [role, preferred] of [['capital', 'commercial'], ['league', 'resort'], ['campus', 'industrial']]) {
    const d = candidates.find(d => !d.campaign && d.key === preferred) || candidates.find(d => !d.campaign);
    d.campaign = role;
  }
  // How hard each is to take (d.diff, 1 to 4: DIFF in 12-jobs.js) and the level of its jobs (d.lv). The user asked for
  // districts that differ in difficulty and can be taken in any order (2026-12-28), so nothing else holds one back. The
  // gangs' districts get harder with the way from home, over the whole range; the stories have theirs from what they ask.
  const gangs = byTier.filter(d => !d.campaign && d !== startD);
  startD.diff = 1; gangs.forEach((d, i) => { d.diff = Math.round(1 + 3 * i / Math.max(1, gangs.length - 1)); });
  for (const d of districts) if (d.campaign) d.diff = { campus: 1, capital: 2, league: 2, exchange: 4 }[d.campaign];
  for (const d of districts) d.lv = d === startD ? 0 : [0, 1, 3, 5, 7][d.diff];

  // ---- points of interest
  const pois = g.pois = [];
  const addPOI = (type, dId, x, y, name, nx, ny, rx, ry) => {
    const p = { id: pois.length, type, d: dId, x, y, rx: rx == null ? x : rx, ry: ry == null ? y : ry, nx: nx || 0, ny: ny == null ? 1 : ny, name: name || '' };
    pois.push(p);
    if (dId >= 0) (districts[dId].pois[type] = districts[dId].pois[type] || []).push(p);
    return p;
  };
  const placePOI = (type, d, name) => {
    const cands = d.fronts.filter(f => f.bld && !f.used), pool = cands.length ? cands : d.fronts;
    let f = pool[0], best = -1;
    for (let i = 0; i < 40; i++) {
      const c = R.pick(pool);
      let m = 1e9; for (const p of pois) m = Math.min(m, Math.abs(p.x - c.x) + Math.abs(p.y - c.y));
      if (m > best) { best = m; f = c; }
      if (m > 12 * TILE) break;
    }
    f.used = true;
    const p = addPOI(type, d.id, f.x, f.y, name, f.nx, f.ny, f.rx, f.ry);
    const bi = bmap[(f.ty - f.ny) * TW + (f.tx - f.nx)];
    if (bi >= 0 && !buildings[bi].poi) buildings[bi].poi = type;
    return p;
  };
  for (const d of districts) {
    placePOI('safehouse', d, d.name + (towns[d.town].metro ? ' walk-up' : ' bungalow'));
    placePOI('contact', d, d.contact.name);
    placePOI('hq', d, d.gang.name);
    placePOI('phone', d, 'Payphone'); placePOI('phone', d, 'Payphone');
  }
  const mid = byTier[Math.floor(byTier.length / 2)], others = townD.filter(d => d !== startD);
  const uniq = arr => [...new Set(arr.filter(Boolean))];
  for (const d of uniq([byTier[1], down, mid])) placePOI('hardware', d, R.pick(NM.last) + (d === down ? ' & Sons Hardware' : ' Hardware'));
  for (const d of uniq([startD, ...others, ind, down])) placePOI('garage', d, 'Paint & Plates');
  for (const d of uniq([startD, down, mid, others[1]])) placePOI('clinic', d, d === startD ? 'St. ' + R.pick(NM.first) + ' Clinic' : d.name + ' Clinic');
  for (const d of uniq([down, byTier[1], metroD.find(x => x !== down && x !== ind), others[others.length - 1]])) placePOI('precinct', d, d === down ? 'Central Precinct' : d.name + ' Precinct');
  placePOI('chop', ind, R.pick(NM.last) + ' Salvage');
  for (const d of uniq([metroD.find(x => x.type === 'commercial') || ind, byTier[2]])) placePOI('modshop', d, R.pick(NM.nick) + ' Speed Shop');
  placePOI('dealer', down, 'Bayline Motors');
  for (const s of g.sites) for (const [type, tx, ty, name] of s.pois) { const p = addPOI(type, -1, (tx + 0.5) * TILE, (ty + 0.5) * TILE, name); p.site = g.sites.indexOf(s); const bi = bmap[(ty - 1) * TW + tx]; if (bi >= 0 && !buildings[bi].poi) buildings[bi].poi = type; }

  // ---- street furniture that a car can knock over
  const knock = g.knock = [];
  for (const f of fronts) {
    if (f.used) continue;
    const h = thash(f.tx * 3 + 1, f.ty * 7 + 5) ^ seed;
    if ((h >>> 0) % 100 < 22) knock.push({ id: knock.length, x: f.x + f.nx * 11, y: f.y + f.ny * 11, k: ['hydrant', 'bin', 'box', 'bench', 'bin', 'cone'][(h >>> 8) % 6], dead: false });
  }

  // ---- stunt ramps: wherever a strip of water can be cleared with a run-up
  const ramps = g.ramps, drv = t => t !== T.WATER && t !== T.BLDG && t !== T.ROCK && t !== T.BRIDGE;
  const hard = (x, y) => { const t = get(x, y); return t === T.ROAD || t === T.XWALK || t === T.WALK || t === T.PLAZA || t === T.TARMAC || rmap[y * TW + x] > 0; };
  const cands = [];
  for (let y = 16; y < TH - 16; y++) for (let x = 16; x < TW - 16; x++) {
    const t0 = tiles[y * TW + x];
    if (!drv(t0) || t0 === T.DOCK || t0 === T.YARD) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (get(x + dx, y + dy) !== T.WATER) continue;
      let w = 1; while (w < 9 && get(x + dx * (w + 1), y + dy * (w + 1)) === T.WATER) w++;
      if (w < 3 || w > 7) continue;
      let ok = true, hardN = 0;
      for (let j = 1; j <= 4; j++) if (!drv(get(x + dx * (w + j), y + dy * (w + j)))) ok = false;
      for (let j = 1; j <= 9 && ok; j++) { if (!drv(get(x - dx * j, y - dy * j))) ok = false; else if (hard(x - dx * j, y - dy * j)) hardN++; }
      if (ok) cands.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, a: Math.atan2(dy, dx), need: (w + 1) * TILE, hardN });
    }
  }
  R.shuffle(cands);
  cands.sort((a, b) => (b.hardN >= 5) - (a.hardN >= 5));
  for (const c of cands) {
    if (ramps.length >= 16) break;
    if (ramps.every(r => dist(r.x, r.y, c.x, c.y) > (c.hardN >= 5 && r.hardN >= 5 ? 44 : 22) * TILE || (dist(r.x, r.y, c.x, c.y) < 9 * TILE && Math.abs(angDiff(r.a, c.a)) > 3))) ramps.push(c);
  }
  ramps.forEach((r, i) => { r.id = i; });
  // The old lift bridge: one jump dressed as a lift bridge that went up for a tug and never came down
  // (drawOldBridge in 07-scene.js), with the tug still in the gap. It has to look like a way across that was cut,
  // which the user asked for (2026-12-05: it stood beside a street's bridge over the same canal, on the pavement):
  // best where a street runs to the water on both banks (4 of the 6 tiles on each side are street), then on one,
  // then any jump with a run-up on hard ground, never within 8 tiles of another bridge; about one county in twenty
  // has none. The jump moves up to three tiles across, onto the middle of the street it serves, where it is still
  // a jump (a run-up of 9 tiles, 3 to 7 of water, 4 to land on). In a tier, a ramp with another facing it across
  // the water comes first (both leaves are jumps), then the one that moves least, then the widest, then the lowest
  // id. A fixed rule with no random number, and the jump moves only after everything else is placed (generateWorld),
  // so the rest of the county stays as it was; it keeps its id, so a saved jump stays landed.
  const street = (x, y) => { const t = get(x, y); return t === T.ROAD || t === T.XWALK || rmap[y * TW + x] > 0; };
  const across = (r, s) => {   // the jump r moved s tiles across (along (dy, -dx)): null if it is no jump there
    const dx = Math.round(Math.cos(r.a)), dy = Math.round(Math.sin(r.a)), x = Math.floor(r.x / TILE) + dy * s, y = Math.floor(r.y / TILE) - dx * s, t0 = get(x, y);
    if (!drv(t0) || t0 === T.DOCK || t0 === T.YARD) return null;
    let w = 1; while (w < 9 && get(x + dx * (w + 1), y + dy * (w + 1)) === T.WATER) w++;
    if (get(x + dx, y + dy) !== T.WATER || w < 3 || w > 7) return null;
    for (let j = 1; j <= 9; j++) if (!drv(get(x - dx * j, y - dy * j))) return null;
    for (let j = 1; j <= 4; j++) if (!drv(get(x + dx * (w + j), y + dy * (w + j)))) return null;
    const mx = x + Math.round(dx * (w + 1) / 2), my = y + Math.round(dy * (w + 1) / 2);
    for (let v = my - 8; v <= my + 8; v++) for (let u = mx - 8; u <= mx + 8; u++) if (get(u, v) === T.BRIDGE) return null;
    let near = 0, far = 0;
    for (let j = 1; j <= 6; j++) { near += street(x - dx * j, y - dy * j); far += street(x + dx * (w + j), y + dy * (w + j)); }
    return { t: near >= 4 && far >= 4 ? 3 : near >= 4 || far >= 4 ? 2 : r.hardN >= 5 ? 1 : 0, need: (w + 1) * TILE };
  };
  const facing = a => { const ux = Math.cos(a.a), uy = Math.sin(a.a); return ramps.find(b => b !== a && b.hardN >= 5 && Math.abs(angDiff(a.a, b.a)) >= 3 && Math.abs((b.x - a.x) * ux + (b.y - a.y) * uy - a.need) < 0.6 * TILE && Math.abs((b.x - a.x) * uy - (b.y - a.y) * ux) < 0.6 * TILE); };
  let old = null;
  for (const r of ramps) {
    if (r.hardN == null) continue;
    const rows = []; for (let s = -3; s <= 3; s++) rows.push(across(r, s));
    const t = Math.max(0, ...rows.map(o => o ? o.t : 0));
    if (!t) continue;
    let spot = null;   // the run of rows of that tier nearest the jump (one row for a jump with no street), and its middle
    for (let i = 0; i < 7; i++) {
      if (!rows[i] || rows[i].t !== t) continue;
      let j = i; if (t > 1) while (j < 6 && rows[j + 1] && rows[j + 1].t === t) j++;
      const d = i > 3 ? i - 3 : j < 3 ? 3 - j : 0;
      if (!spot || d < spot.d) spot = { d, s: (i + j) / 2 - 3, need: Math.max(...rows.slice(i, j + 1).map(o => o.need)), i, j };
      i = j;
    }
    const b = facing(r), pair = !!b && rows.slice(spot.i, spot.j + 1).every((o, k) => across(b, 3 - spot.i - k) !== null);
    const key = [t, pair ? 1 : 0, -spot.d, spot.need, -r.id];
    if (!old || key.some((v, i) => v > old.key[i] && key.slice(0, i).every((u, k) => u === old.key[k]))) old = { key, r, b: pair ? b : null, ...spot };
  }
  if (old) {
    const a = old.r, b = old.b, ux = Math.round(Math.cos(a.a)), uy = Math.round(Math.sin(a.a)), ox = uy * old.s * TILE, oy = -ux * old.s * TILE;
    const ax = a.x + ox, ay = a.y + oy, need = old.need;
    a.bridge = true; if (b) b.bridge = true;
    g.oldBridge = { a: a.id, b: b ? b.id : -1, tier: old.key[0], banks: [{ x: ax, y: ay, a: a.a }, b ? { x: b.x + ox, y: b.y + oy, a: b.a } : { x: ax + ux * need, y: ay + uy * need, a: a.a + Math.PI }],
      x: ax + ux * need / 2, y: ay + uy * need / 2, tug: { x: ax + ux * need / 2, y: ay + uy * need / 2 },
      moves: [{ id: a.id, x: ax, y: ay, need }].concat(b ? [{ id: b.id, x: b.x + ox, y: b.y + oy, need: b.need }] : []) };
  }

  // ---- hidden tapes: one in each part of the map, in a corner worth finding
  const tapes = g.tapes = [], GX = 8, GY = 5, value = (x, y) => { const i = y * TW + x, t = tiles[i]; if (rmap[i]) return -1; return t === T.DOCK ? 6 : t === T.PLAZA && aux[i] === 0 ? 5 : t === T.SAND ? 4 : t === T.PARK ? 3 : t === T.FOREST || t === T.DIRT || t === T.GRASS || t === T.FIELD ? 2 : t === T.PLAZA ? 2 : -1; };
  for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
    let best = null, bs = 0;
    for (let i = 0; i < 70; i++) { const x = R.int(Math.floor(gx * TW / GX) + 6, Math.floor((gx + 1) * TW / GX) - 6), y = R.int(Math.floor(gy * TH / GY) + 6, Math.floor((gy + 1) * TH / GY) - 6), s = value(x, y) + R(); if (s > bs && s >= 1) { bs = s; best = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }; } }
    if (best) tapes.push(best);
  }
  const lh = g.sites.find(s => s.kind === 'lighthouse');
  if (lh) tapes.push({ x: (lh.x0 + 1.5) * TILE, y: (lh.y0 + 4.5) * TILE });
  for (let i = 0; i < 400 && tapes.length < 40; i++) { const x = R.int(20, TW - 20), y = R.int(20, TH - 20); if (value(x, y) >= 3 && tapes.every(t => dist(t.x, t.y, (x + 0.5) * TILE, (y + 0.5) * TILE) > 30 * TILE)) tapes.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }); }
  tapes.forEach((t, i) => { t.id = i; });
}

// ---- landmark events: a course and medal times for the airstrip, the quarry, the lighthouse and the
// scrapyard. They come last and from their own random stream, so they cannot shift anything else in
// the county, and a seed always gives the same courses (best times are kept per save).
// par: seconds for bronze, silver and gold.
const EVENT_PACE = { rally: [172, 238, 322], regatta: [170, 280, 360] };   // px/s that earn each medal, measured with tools/events.mjs
function genEvents(g) {
  const { TW, TH, tiles, rmap, sites } = g, R = makeRng((g.seed ^ 0x2f6e2b1) >>> 0), events = g.events = [];
  const site = k => sites.find(s => s.kind === k), at = (tx, ty) => ({ x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, tx, ty });
  const inMap = (x, y) => x >= 8 && y >= 8 && x < TW - 8 && y < TH - 8;
  const land = (x, y) => { if (!inMap(x, y)) return false; const t = tiles[y * TW + x]; return t !== T.WATER && t !== T.BLDG && t !== T.ROCK && t !== T.BRIDGE && t !== T.DOCK; };
  const sea = (x, y) => { if (!inMap(x, y)) return false; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (tiles[(y + dy) * TW + x + dx] !== T.WATER) return false; return true; };
  // steps from one tile to every tile within rad that `ok` allows; -1 where there is no way
  const flood = (sx, sy, rad, ok) => {
    const x0 = sx - rad, y0 = sy - rad, w = rad * 2 + 1, d = new Int16Array(w * w).fill(-1), qu = [rad * w + rad];
    d[qu[0]] = 0;
    for (let k = 0; k < qu.length; k++) {
      const i = qu[k], x = i % w, y = (i - x) / w;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * w + nx; if (nx < 0 || ny < 0 || nx >= w || ny >= w || d[j] >= 0 || !ok(nx + x0, ny + y0)) continue; d[j] = d[i] + 1; qu.push(j); }
    }
    return (x, y) => (x < x0 || y < y0 || x >= x0 + w || y >= y0 + w ? -1 : d[(y - y0) * w + x - x0]);
  };
  // The ground a vehicle can use within rad tiles of a point, and whether a straight line across it is clear.
  const field = (cx, cy, rad, way) => {
    const x0 = cx - rad, y0 = cy - rad, w = rad * 2 + 1, mask = new Uint8Array(w * w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) mask[y * w + x] = way(x0 + x, y0 + y) ? 1 : 0;
    const free = (x, y) => x >= x0 && y >= y0 && x < x0 + w && y < y0 + w && mask[(y - y0) * w + x - x0] === 1;
    const los = (p, q) => { const k = Math.max(Math.abs(q.tx - p.tx), Math.abs(q.ty - p.ty)) * 2; for (let i = 0; i <= k; i++) if (!free(Math.round(p.tx + (q.tx - p.tx) * i / k), Math.round(p.ty + (q.ty - p.ty) * i / k))) return false; return true; };
    return { free, los };
  };
  // A lap of n gates from st and back, with a clear straight line from each gate to the next, so the next
  // gate is always where it looks to be and never behind a ridge or a headland. `spot` says where a gate
  // may stand. Random walks that turn one way are tried, and the longest lap that closes wins.
  // lo and hi: the length of a leg in tiles.
  const lapOf = ({ free, los }, st, n, lo, hi, spot) => {
    let best = null, bl = 0;
    for (let t = 0; t < 240; t++) {
      const lap = [st], turn = R.chance(0.5) ? 1 : -1;
      let len = 0, a = R() * TAU;
      for (let k = 0; k < n; k++) {
        const cur = lap[lap.length - 1];
        let nx = null;
        for (let j = 0; j < 14 && !nx; j++) { const d = R.range(lo, hi), aa = a + R.range(-0.7, 0.7), c = at(Math.round(cur.tx + Math.cos(aa) * d), Math.round(cur.ty + Math.sin(aa) * d)); if (free(c.tx, c.ty) && spot(c.tx, c.ty) && los(cur, c) && lap.every(p => dist(p.x, p.y, c.x, c.y) > Math.min(8, lo) * TILE)) nx = c; }
        if (!nx) break;
        len += dist(cur.x, cur.y, nx.x, nx.y); lap.push(nx); a += turn * TAU / (n + 1);
      }
      const last = lap[lap.length - 1];
      if (lap.length < 4 || !los(last, st)) continue;
      len += dist(last.x, last.y, st.x, st.y);
      if (len > bl) { bl = len; best = lap; }
    }
    return best ? { gates: best.slice(1), pts: [...best, st], len: bl } : null;
  };
  const par = (len, pace, extra) => pace.map(v => Math.round(len / v + extra));
  const add = (kind, s, o) => { const ev = Object.assign({ id: kind, kind, site: sites.indexOf(s), n: events.length }, o); events.push(ev); g.pois.push({ id: g.pois.length, type: 'event', d: -1, x: ev.x, y: ev.y, rx: ev.x, ry: ev.y, nx: 0, ny: 1, name: ev.title, site: ev.site, ev: ev.n }); };
  let s;

  // airstrip: down the runway towards the ramp, round the far marker and back to the line
  if ((s = site('airstrip'))) {
    const y = (s.y0 + 3) * TILE, p = at(s.x0 + 15, s.y0 + 8), a = { x: (s.x0 + 7) * TILE, y }, b = { x: (s.x1 - 9) * TILE, y }, len = (b.x - a.x) * 2;
    add('drag', s, { title: 'Runway dash', need: 'car', x: p.x, y: p.y, r: 130, pts: [a, b, a], len, par: [14, 11, 9],
      text: 'A standing start, ' + Math.round(len / 20) + ' m of runway, round the far marker and back. It comes down to the car and to how late you brake. Too late, and the ramp at the end takes you.' });
  }
  // quarry: a lap of gates in the rough outside, then in through the gap and over the pond
  if ((s = site('quarry'))) {
    const my = (s.y0 + s.y1) >> 1, mx = (s.x0 + s.x1) >> 1, west = s.ex === s.x0, sg = west ? -1 : 1, ax = west ? s.x0 : s.x1 - 1;
    // clear ground: outside the quarry, with nothing solid beside it
    const clear = (x, y) => { if (x >= s.x0 - 2 && x < s.x1 + 2 && y >= s.y0 - 2 && y < s.y1 + 2) return false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!land(x + dx, y + dy)) return false; return true; };
    const clearRun = k => { for (let j = 1; j <= k + 1; j++) for (let u = -1; u <= 1; u++) if (!land(ax + sg * j, my + u)) return false; return clear(ax + sg * k, my); };
    let gate = null, jump = true;
    for (let k = 9; k >= 6 && !gate; k--) if (clearRun(k)) gate = at(ax + sg * k, my);
    if (!gate) {   // rock in the way of a straight run: start at the nearest clear ground outside, and leave out the jump
      const fe = flood(ax, my, 16, land);
      let bd = 1e9;
      jump = false;
      for (let dy = -16; dy <= 16; dy++) for (let dx = -16; dx <= 16; dx++) { const d = fe(ax + dx, my + dy); if (d >= 4 && d < bd && clear(ax + dx, my + dy)) { bd = d; gate = at(ax + dx, my + dy); } }
    }
    const F = field(mx, my, 90, clear), turf = (x, y) => !rmap[y * TW + x];
    const laps = st => lapOf(F, st, 6, 12, 24, (x, y) => turf(x, y) && tiles[y * TW + x] !== T.FOREST) || lapOf(F, st, 5, 9, 20, turf) || lapOf(F, st, 4, 6, 15, turf) || lapOf(F, st, 3, 5, 12, turf);
    let lap = gate && laps(gate);
    if (!lap) {   // hemmed in by rock: the lap starts on the nearest clear ground that has room for one, and the jump is left out
      const fe = flood(ax, my, 48, land), starts = [];
      for (let dy = -48; dy <= 48; dy += 4) for (let dx = -48; dx <= 48; dx += 4) { const d = fe(ax + dx, my + dy); if (d >= 8 && clear(ax + dx, my + dy)) starts.push({ d, p: at(ax + dx, my + dy) }); }
      starts.sort((p, q) => p.d - q.d);
      jump = false;
      for (let i = 0; i < starts.length && !lap; i += Math.max(1, starts.length >> 4)) { gate = starts[i].p; lap = laps(gate); }
    }
    if (lap) {
      const end = at(mx + (west ? 5 : -6), my), run = jump ? Math.abs(end.tx - gate.tx) * TILE : 0, p = at(gate.tx, gate.ty + (land(gate.tx, gate.ty + 2) ? 2 : -2));
      add('rally', s, { title: 'Diggings rally', need: 'car', x: p.x, y: p.y, r: 95, jump, pts: jump ? [...lap.pts, end] : lap.pts, len: lap.len + run, par: par(lap.len + run, EVENT_PACE.rally, 3),
        text: lap.gates.length + ' gates in the rough outside the quarry' + (jump ? ', then in through the gap and over the pond to the line. Miss the ramp and the car is gone.' : ', and back to the start.') + ' Most cars are slow out here. A Sandflea or a Ridgeback is not.' });
    }
  }
  // lighthouse: a lap of buoys on the water in front of the light
  if ((s = site('lighthouse'))) {
    const cx = (s.x0 + s.x1) >> 1, cy = (s.y0 + s.y1) >> 1, any = () => true;
    let st = null, bd = 1e9;
    for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) if (sea(cx + dx, cy + dy) && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; st = at(cx + dx, cy + dy); }
    const F = st && field(st.tx, st.ty, 90, sea), laps = b => lapOf(F, b, 6, 14, 26, any) || lapOf(F, b, 5, 10, 20, any) || lapOf(F, b, 4, 7, 15, any) || lapOf(F, b, 3, 5, 12, any), p = at(s.x0 + 4, s.y0 + 4);
    // the loaner stays moored close in (dock), but the start and finish buoy goes out to the nearest water with
    // open sea four tiles all round, so that a fast boat running wide at the line does not end up on the beach
    const open = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (!sea(x + dx, y + dy)) return false; return true; };
    let b0 = st;
    if (st) { const fe = flood(st.tx, st.ty, 20, sea); let bo = 1e9; for (let dy = -20; dy <= 20; dy++) for (let dx = -20; dx <= 20; dx++) { const d = fe(st.tx + dx, st.ty + dy); if (d >= 0 && d < bo && open(st.tx + dx, st.ty + dy)) { bo = d; b0 = at(st.tx + dx, st.ty + dy); } } }
    let lap = st && laps(b0);
    if (st && !lap) {   // a narrow inlet: start from the nearest water that has room for a lap
      const fe = flood(st.tx, st.ty, 48, sea), starts = [];
      for (let dy = -48; dy <= 48; dy += 4) for (let dx = -48; dx <= 48; dx += 4) { const d = fe(st.tx + dx, st.ty + dy); if (d >= 8) starts.push({ d, p: at(st.tx + dx, st.ty + dy) }); }
      starts.sort((a, b) => a.d - b.d);
      for (let i = 0; i < starts.length && !lap; i += Math.max(1, starts.length >> 4)) lap = laps(starts[i].p);
    }
    if (lap) add('regatta', s, { title: 'Lantern Point regatta', need: 'boat', x: p.x, y: p.y, r: 105, dock: { x: st.x, y: st.y }, pts: lap.pts, len: lap.len, par: par(lap.len, EVENT_PACE.regatta, 3),
      text: lap.gates.length + ' buoys and back to the start, ' + (lap.len / 10000).toFixed(1) + ' km of open water. Bring a boat, or take the Skeeter that waits off the point.' });
  }
  // scrapyard: wreck the junkers before they wreck you
  if ((s = site('scrapyard'))) {
    const p = at(s.x0 + 11, s.y0 + 9);
    add('derby', s, { title: 'Scrapyard derby', need: 'car', x: p.x, y: p.y, r: 760, cars: 6, par: [60, 38, 26],
      text: 'Six junkers, let loose two at a time. Wreck them all by ramming, as fast as you can, and keep your own car running. They weld a cage on at the gate, so you take less than you give. No guns in the pit. Something heavy helps.' });
  }
}

// ---- the toll booth: on an island in the middle of the road at the west end of the Bay Bridge, with a barrier
// arm across each direction (run by 09-toll.js). Like the events it comes last and from its own random stream.
// The bridge is the longest stretch of the bay road (e.bay) over the bay, island hops included. The booth stands
// on the first straight, dry stretch before it, away from junctions, or past the east end when the west end has
// none. A county whose bay road never crosses the bay gets it at the end of its longest river bridge, if that is
// TOLL_RIVER tiles or more; the rest have no booth.
const TOLL_RIVER = 12;
function genToll(g) {
  const { nodes, edges, bay } = g, R = makeRng((g.seed ^ 0x70e1b00) >>> 0);
  g.toll = null;
  const tile = (x, y) => g.get(Math.floor(x / TILE), Math.floor(y / TILE));
  const inBay = (x, y) => ((x / TILE - bay.x) / bay.rx) ** 2 + ((y / TILE - bay.y) / bay.ry) ** 2 < 1.3;
  const walk = chain => { const S = []; for (const e of chain) for (let u = 0; u < e.len; u += 10) { const q = edgeAt(e, u); S.push({ e, u, x: q.x, y: q.y, tx: q.tx, ty: q.ty }); } return S; };
  // the longest run of samples over water, joining runs less than 40 samples (10 tiles) apart
  const span = (S, wet) => {
    let best = null;
    for (let i = 0, r = null; i < S.length; i++) {
      if (!wet(S[i])) continue;
      let j = i; while (j + 1 < S.length && wet(S[j + 1])) j++;
      if (r && i - r[1] < 40) r[1] = j; else r = [i, j];
      if (!best || r[1] - r[0] > best[1] - best[0]) best = r.slice();
      i = j;
    }
    return best;
  };
  // A booth spot: dry ground under the whole road for 6 m either way, off the bridge deck as it is drawn (e.br,
  // which can run onto the land), no junction within 17 m, and a road that bends less than 0.3 rad over 16 m.
  const place = (chain, S, r, isBay) => {
    const hw = chain[0].hw * TILE, ends = [chain[0].a, ...chain.map(e => e.b)].map(id => nodes[id]);
    const ok = i => {
      const p = S[i], a = S[Math.max(0, i - 8)], b = S[Math.min(S.length - 1, i + 8)];
      if (Math.abs(angDiff(Math.atan2(a.ty, a.tx), Math.atan2(b.ty, b.tx))) > 0.3 || ends.some(n => dist(n.x, n.y, p.x, p.y) < 170) || p.e.br.some(([s0, s1]) => p.u > s0 - 70 && p.u < s1 + 70)) return false;
      for (let u = -60; u <= 60; u += 10) for (let v = -hw - 8; v <= hw + 8; v += 8) { const t = tile(p.x + p.tx * u - p.ty * v, p.y + p.ty * u + p.tx * v); if (t === T.WATER || t === T.BRIDGE || t === T.ROCK || t === T.BLDG) return false; }
      return true;
    };
    // the end of the span that lies west first; dir is the way to walk from that end away from the water
    const west = S[r[0]].x <= S[r[1]].x, tries = west ? [[r[0], -1], [r[1], 1]] : [[r[1], 1], [r[0], -1]];
    for (const [i0, dir] of tries) for (let k = 6; k <= 200; k++) {
      const i = i0 + dir * k;
      if (i < 0 || i >= S.length) break;
      if (!ok(i)) continue;
      const k2 = i + dir * R.int(0, 3), j = k2 >= 0 && k2 < S.length && ok(k2) ? k2 : i, p = S[j], tx = -dir * p.tx, ty = -dir * p.ty;   // a step or three further back; t points at the bridge
      g.toll = { x: p.x, y: p.y, tx, ty, nx: -ty, ny: tx, hw, bay: isBay, west: (dir < 0) === west, roof: R.pick(['#e2463f', '#0f8b8d', '#3b3a5c', '#e2703a']),
        arms: [1, -1].map(sg => ({ sg, lift: 0, dead: false, deb: null })), gullT: -99, payT: 0, paid: 0 };
      return true;
    }
    return false;
  };
  const first = edges.find(e => e.bay);
  if (first) {
    const chain = [first];   // the bay road, west to east: the edge built for it and the pieces split off it by junctions since
    for (let e = first, k = 0; k < 30; k++) { const nx = nodes[e.b].adj.find(a => a.e.bay && a.e !== e && a.e.a === e.b); if (!nx) break; chain.push(e = nx.e); }
    const S = walk(chain), r = span(S, p => tile(p.x, p.y) === T.BRIDGE && inBay(p.x, p.y));
    if (r && place(chain, S, r, true)) return;
  }
  let best = null;
  for (const e of edges) {
    if (!e.rural || e.spur || e.bay || (e.kind !== 'highway' && e.kind !== 'road') || !e.br.length) continue;
    const S = walk([e]), r = span(S, p => tile(p.x, p.y) === T.BRIDGE);
    if (r && r[1] - r[0] >= TOLL_RIVER * 4 && (!best || r[1] - r[0] > best.r[1] - best.r[0])) best = { e, S, r };
  }
  if (best) place([best.e], best.S, best.r, false);
}

// ---- Saltmere light: a second lighthouse, built like the one in Brinelight (the band that plays Brinelight's
// songs on the radio is called Saltmere). A tower and the keeper's cottage on a rock islet off the end of a
// headland, a spit of wet rock to the shore that a car cannot use, and the keepers' stair cut into the rock and
// going down under the sea. It comes after the landmark events, from its own random stream, so it moves nothing
// else in a county. A headland: a point of land with water ahead of it and on both sides, on the mainland, and
// far from Lantern Point and from every course. A natural one is taken first, then one beside a harbour mouth,
// then the corner of the county. Three counties in two hundred have none, and go without.
// The islet, as rows of v from -4 to 4 and columns of u from -4 to 4. u points out to sea from the headland,
// which is off the left end of the middle row. R rock, g open ground, L wet rock (people only), C the cottage,
// T the tower; a space stays water. The spit is SALT_SPIT tiles of wet rock from the headland to the left end of
// the middle row, and the stair goes on under the sea for SALT_STEPS tiles past its right end.
const SALT_ISLE = ['   RRR   ', ' RRRRRRR ', ' RCCTTgR ', 'RgCCTTggR', 'LgggggggL', 'RgggggggR', ' RgggggR ', '  RgggR  ', '   RRR   '], SALT_STEPS = 2, SALT_SPIT = 2;
function genSaltmere(g) {
  const { TW, TH, tiles, aux, rmap, redge, bmap, buildings, sites, events } = g, R = makeRng((g.seed ^ 0x5a17e11) >>> 0);
  g.saltmere = null;
  const lp = sites.find(s => s.kind === 'lighthouse');
  const wet = (x, y) => x >= 1 && y >= 1 && x < TW - 1 && y < TH - 1 && tiles[y * TW + x] === T.WATER && !rmap[y * TW + x] && !redge[y * TW + x];
  const land = (x, y) => x >= 0 && y >= 0 && x < TW && y < TH && tiles[y * TW + x] !== T.WATER && tiles[y * TW + x] !== T.BRIDGE;
  const open = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + r && !wet(x + a, y + b)) return false; return true; };
  // the share of water round a point, at radius r (off the map counts as water)
  const frac = (x, y, r) => { let n = 0, m = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (a * a + b * b > r * r) continue; m++; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= TW || Y >= TH || tiles[Y * TW + X] === T.WATER) n++; } return n / m; };
  const toRect = (x, y, x0, y0, x1, y1) => Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(y0 - y, y - y1, 0));
  // tiles from (x, y) to the nearest course, marker, ramp, mooring, site or town
  const clearance = (x, y) => {
    const X = (x + 0.5) * TILE, Y = (y + 0.5) * TILE;
    let d = 1e9;
    for (const ev of events) {
      if (ev.pts) for (let i = 0; i + 1 < ev.pts.length; i++) d = Math.min(d, segDist(X, Y, ev.pts[i].x, ev.pts[i].y, ev.pts[i + 1].x, ev.pts[i + 1].y) / TILE);
      d = Math.min(d, (dist(X, Y, ev.x, ev.y) - (ev.kind === 'derby' ? ev.r : 0)) / TILE);
      if (ev.dock) d = Math.min(d, dist(X, Y, ev.dock.x, ev.dock.y) / TILE);
    }
    for (const r of g.ramps) d = Math.min(d, dist(X, Y, r.x, r.y) / TILE);
    for (const m of g.moor) d = Math.min(d, dist(X, Y, m.x, m.y) / TILE);
    for (const s of sites) d = Math.min(d, toRect(x, y, s.x0, s.y0, s.x1, s.y1));
    for (const o of g.towns) d = Math.min(d, toRect(x, y, o.X0, o.Y0, o.X1, o.Y1) - 6);
    return d;
  };
  const mainland = new Map(), isMain = (x, y) => {   // a flood of the land from the tip reaches 4000 tiles
    const k = y * TW + x;
    if (mainland.has(k)) return mainland.get(k);
    const seen = new Set([k]), q = [k];
    for (let i = 0; i < q.length && seen.size < 4000; i++) { const j = q[i], jx = j % TW, jy = (j - jx) / TW; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (jy + ay) * TW + jx + ax; if (!seen.has(n) && land(jx + ax, jy + ay)) { seen.add(n); q.push(n); } } }
    mainland.set(k, seen.size >= 4000);
    return seen.size >= 4000;
  };
  const C = SALT_SPIT + 5;   // tiles from the tip of the headland to the middle of the islet
  let best = null, bs = -1;
  for (let y = 30; y < TH - 30; y++) for (let x = 30; x < TW - 30; x++) {
    const t0 = tiles[y * TW + x];
    if (!land(x, y) || t0 === T.BLDG || t0 === T.ROCK || t0 === T.DOCK || rmap[y * TW + x]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!wet(x + dx, y + dy)) continue;
      const px = -dy, py = dx, at = (u, v) => [x + dx * u + px * v, y + dy * u + py * v];
      // open water ahead of the tip, and round the islet
      let ok = true;
      for (let u = 1; u <= 11 && ok; u++) for (let v = -11; v <= 11; v++) if (u * u + v * v <= 121 && !wet(...at(u, v))) { ok = false; break; }
      const [ox, oy] = at(C, 0);
      if (!ok || ox < 28 || oy < 28 || ox >= TW - 28 || oy >= TH - 28 || !open(ox, oy, 6)) continue;
      // water on three sides: the land round the tip is no more than a narrow wedge of it
      const f = [frac(x, y, 10), frac(x, y, 14), frac(x, y, 20)];
      if (f[0] < 0.7 || f[1] < 0.7 || f[2] < 0.68) continue;
      if (lp && dist((ox + 0.5) * TILE, (oy + 0.5) * TILE, lp.x, lp.y) < 100 * TILE) continue;
      if (clearance(ox, oy) < 14 || !isMain(x, y)) continue;
      let town = 1e9; for (const o of g.towns) town = Math.min(town, toRect(x, y, o.X0, o.Y0, o.X1, o.Y1));
      const corner = Math.min(x, TW - x) < 90 && Math.min(y, TH - y) < 90, s = f[0] + f[1] + f[2] + (town >= 45 && !corner ? 2 : town < 45 ? 1 : 0) + R() * 0.05;
      if (s > bs) { bs = s; best = { x, y, dx, dy, ox, oy }; }
    }
  }
  if (!best) return;
  // build it: the tower and the cottage go on one side of the path or the other
  const { x, y, dx, dy, ox, oy } = best, flip = R.chance(0.5) ? 1 : -1, px = -dy * flip, py = dx * flip, at = (u, v) => [ox + dx * u + px * v, oy + dy * u + py * v];
  const set = (u, v, t, a) => { const [tx, ty] = at(u, v), i = ty * TW + tx; tiles[i] = t; aux[i] = a || 0; };
  const cells = { C: [], T: [] };
  for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) {
    const ch = SALT_ISLE[v + 4][u + 4];
    if (ch === 'R') set(u, v, T.ROCK, 1);   // aux 1: drawn as shallows with boulders on them (drawSaltGround)
    else if (ch === 'g') set(u, v, T.GRASS); else if (ch === 'L') set(u, v, T.LEDGE);
    else if (ch === 'C' || ch === 'T') { set(u, v, T.GRASS); cells[ch].push(at(u, v)); }
  }
  for (let u = -4 - SALT_SPIT; u < -4; u++) set(u, 0, T.LEDGE);
  const box = c => { const xs = c.map(p => p[0]), ys = c.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1]; };
  const build = (c, style, ht, col) => {
    const [bx, by, w, h] = box(c), b = { id: buildings.length, x: bx, y: by, w, h, style, ht, col, sd: R.int(1, 1e9), d: -1, face: 0, poi: null, seen: 0 };
    buildings.push(b);
    for (let yy = by; yy < by + h; yy++) for (let xx = bx; xx < bx + w; xx++) { tiles[yy * TW + xx] = T.BLDG; bmap[yy * TW + xx] = b.id; }
    return b;
  };
  const tower = build(cells.T, 'light', 9, '#e6dcc4'), cottage = build(cells.C, 'house', 2, '#a65a3c');
  tower.brine = true; cottage.dark = true;   // a Brinelight tower, and nobody is home
  // the water round it is shallower now: the depth that the ground and the map are drawn with
  const [ax0, ay0] = at(-12, -12), [ax1, ay1] = at(12, 12), bx0 = Math.max(0, Math.min(ax0, ax1)), by0 = Math.max(0, Math.min(ay0, ay1)), bx1 = Math.min(TW - 1, Math.max(ax0, ax1)), by1 = Math.min(TH - 1, Math.max(ay0, ay1));
  for (let yy = by0; yy <= by1; yy++) for (let xx = bx0; xx <= bx1; xx++) {
    const i = yy * TW + xx;
    if (tiles[i] !== T.WATER) { g.wdep[i] = 0; continue; }
    let m = 255; for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { const X = xx + a, Y = yy + b; if (Math.abs(a) + Math.abs(b) <= 9 && X >= 0 && Y >= 0 && X < TW && Y < TH && tiles[Y * TW + X] !== T.WATER) m = Math.min(m, Math.abs(a) + Math.abs(b)); }
    g.wdep[i] = Math.min(g.wdep[i], m);
  }
  const pt = (u, v) => ({ x: (ox + 0.5 + dx * u + px * v) * TILE, y: (oy + 0.5 + dy * u + py * v) * TILE });
  const ua = Math.atan2(dy, dx), va = Math.atan2(py, px);
  // a bell-buoy off the islet, in open water and clear of the courses, on whichever side has room
  let buoy = null;
  for (const [u, v] of [[9, 5], [9, -5], [10, 0], [7, 8], [7, -8]]) { const [bx, by] = at(u, v); if (open(bx, by, 3) && clearance(bx, by) >= 12) { buoy = pt(u, v); break; } }
  const [tx0, ty0] = at(-4, -4), [tx1, ty1] = at(4, 4);
  sites.push({ kind: 'lighthouse', name: 'Saltmere light', x0: Math.min(tx0, tx1), y0: Math.min(ty0, ty1), x1: Math.max(tx0, tx1) + 1, y1: Math.max(ty0, ty1) + 1, x: (tower.x + tower.w / 2) * TILE, y: (tower.y + tower.h / 2) * TILE, pois: [], road: null, beams: 2 });
  g.saltmere = {
    site: sites.length - 1, x: pt(0, 0).x, y: pt(0, 0).y, ua, va, flip, tip: pt(-C, 0), tower: tower.id, cottage: cottage.id, buoy,
    lantern: pt(4.22, -0.3), dog: pt(4.04, 0.16),   // both on the last dry step of the stair, whose waterline is at u = 4.5
  };
}

function generateWorld(seedText) {
  const seed = hashStr(String(seedText)) || 1, R = makeRng(seed), noise = valueNoise(seed), TW = WORLD_W, TH = WORLD_H, N = TW * TH;
  const g = { seed, R, noise, TW, TH, tiles: new Uint8Array(N), aux: new Uint8Array(N), dmap: new Int8Array(N).fill(-1), bmap: new Int16Array(N).fill(-1), rmap: new Uint8Array(N),
    strips: [], districts: [], buildings: [], spots: [], props: [], blocks: [], moor: [], sites: [], tracks: [], ramps: [] };
  const { tiles, aux, dmap, bmap, rmap, buildings, spots } = g;
  const get = g.get = (x, y) => (x >= 0 && y >= 0 && x < TW && y < TH ? tiles[y * TW + x] : T.WATER);
  const fill = g.fill = (x0, y0, x1, y1, t, a) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { tiles[y * TW + x] = t; if (a !== undefined) aux[y * TW + x] = a; } };
  g.pres = R.shuffle(NM.dPre.slice()); g.gcol = R.shuffle(GANG_COLORS.slice()); g.gA = R.shuffle(NM.gangA.slice()); g.gB = R.shuffle(NM.gangB.slice());
  g.addBuilding = (x, y, w, h, style, d, face) => {
    if (w < 1 || h < 1) return;
    const ht = style === 'tower' ? R.int(4, 15) : style === 'house' ? R.int(1, 2) : style === 'warehouse' || style === 'barn' || style === 'hangar' ? R.int(2, 3) : style === 'container' ? 1 : style === 'shop' ? R.int(1, 3) : style === 'light' ? 9 : R.int(2, 4);
    const b = { id: buildings.length, x, y, w, h, style, ht, col: style === 'light' ? '#ece8dc' : R.pick(ROOF[style]), sd: R.int(1, 1e9), d, face, poi: null, seen: 0 };
    buildings.push(b);
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { tiles[yy * TW + xx] = T.BLDG; bmap[yy * TW + xx] = b.id; }
  };
  g.parkingRect = (x0, y0, x1, y1, d) => {
    fill(x0, y0, x1, y1, T.PLAZA, 2);
    if (x1 - x0 >= y1 - y0) { for (let y = y0; y + 2 <= y1; y += 4) for (let x = x0; x < x1; x++) spots.push({ x: (x + 0.5) * TILE, y: (y + 1) * TILE, a: Math.PI / 2 * (R.chance(0.5) ? 1 : -1), d, type: null }); }
    else { for (let x = x0; x + 2 <= x1; x += 4) for (let y = y0; y < y1; y++) spots.push({ x: (x + 1) * TILE, y: (y + 0.5) * TILE, a: R.chance(0.5) ? 0 : Math.PI, d, type: null }); }
  };
  genTerrain(g);
  for (const o of g.towns) genTown(g, o);
  genGraph(g); genRural(g); genSites(g); finishGraph(g); genDetail(g); genEvents(g); genToll(g); genSaltmere(g);
  if (g.oldBridge) { for (const m of g.oldBridge.moves) Object.assign(g.ramps[m.id], { x: m.x, y: m.y, need: m.need }); delete g.oldBridge.moves; }   // the old lift bridge's jump onto its street, last (genDetail)

  // ---- chunk lookup tables
  const CW = Math.ceil(TW / CH), CHH = Math.ceil(TH / CH);
  const bucket = () => Array.from({ length: CW * CHH }, () => []);
  const cB = bucket(), cT = bucket(), cL = bucket(), cS = bucket(), cM = bucket(), cP = bucket(), cE = bucket(), cK = bucket(), cR = bucket();
  const ci = (px, py) => clamp(Math.floor(py / CPX), 0, CHH - 1) * CW + clamp(Math.floor(px / CPX), 0, CW - 1);
  for (const b of buildings) for (let y = Math.floor(b.y / CH); y <= Math.floor((b.y + b.h - 1) / CH); y++) for (let x = Math.floor(b.x / CH); x <= Math.floor((b.x + b.w - 1) / CH); x++) cB[y * CW + x].push(b);
  for (const t of g.trees) cT[ci(t.x, t.y)].push(t);
  for (const l of g.lamps) cL[ci(l.x, l.y)].push(l);
  for (const k of g.knock) cK[ci(k.x, k.y)].push(k);
  for (const r of g.ramps) cR[ci(r.x, r.y)].push(r);
  spots.forEach((s, i) => { s.id = i; s.v = null; s.taken = false; cS[ci(s.x, s.y)].push(s); });
  for (const p of g.props) cP[ci(p.x, p.y)].push(p);
  for (const m of g.marks) {
    const x0 = m.o === 'h' ? m.a : m.c - m.hw, x1 = m.o === 'h' ? m.b : m.c + m.hw, y0 = m.o === 'h' ? m.c - m.hw : m.a, y1 = m.o === 'h' ? m.c + m.hw : m.b;
    for (let y = Math.floor(y0 / CH); y <= Math.floor(y1 / CH); y++) for (let x = Math.floor(x0 / CH); x <= Math.floor(x1 / CH); x++) if (x < CW && y < CHH) cM[y * CW + x].push(m);
  }
  const bbChunks = (bb, m, fn) => { for (let y = clamp(Math.floor((bb[1] - m) / CPX), 0, CHH - 1); y <= clamp(Math.floor((bb[3] + m) / CPX), 0, CHH - 1); y++) for (let x = clamp(Math.floor((bb[0] - m) / CPX), 0, CW - 1); x <= clamp(Math.floor((bb[2] + m) / CPX), 0, CW - 1); x++) fn(y * CW + x); };
  for (const e of g.edges) if (e.rural) bbChunks(e.bb, 140, c => cE[c].push(e));
  for (const tr of g.tracks) { const xs = tr.pts.map(p => p.x), ys = tr.pts.map(p => p.y); tr.bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; bbChunks(tr.bb, 140, c => cE[c].push(tr)); }
  g.moor.forEach((m, i) => { m.id = i; m.v = null; });

  const w = {
    seed, seedText: String(seedText), TW, TH, PW: TW * TILE, PH: TH * TILE, CW, CHH, tiles, aux, dmap, rmap, redge: g.redge, wdep: g.wdep, strips: g.strips, nodes: g.nodes, edges: g.edges, marks: g.marks,
    buildings, trees: g.trees, lamps: g.lamps, spots, props: g.props, pois: g.pois, districts: g.districts, fronts: g.fronts, blocks: g.blocks, towns: g.towns, sites: g.sites, tracks: g.tracks,
    ramps: g.ramps, tapes: g.tapes, events: g.events, toll: g.toll, saltmere: g.saltmere, moor: g.moor, knock: g.knock, bay: g.bay, oldBridge: g.oldBridge || null, starter: g.starter, home: g.districts[g.starter].pois.safehouse[0],
    cB, cT, cL, cS, cM, cP, cE, cK, cR,
    tile: get,
    tileAt: (px, py) => get(Math.floor(px / TILE), Math.floor(py / TILE)),
    auxAt: (tx, ty) => aux[ty * TW + tx],
    roadAt: (px, py) => { const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE); return tx >= 0 && ty >= 0 && tx < TW && ty < TH ? rmap[ty * TW + tx] : 0; },
    districtAt: (px, py) => { const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE); return tx >= 0 && ty >= 0 && tx < TW && ty < TH ? dmap[ty * TW + tx] : -1; },
  };
  buildRoadIndex(w);
  return w;
}

// ---- world queries --------------------------------------------------------
const tileMask = (...ts) => { const m = new Uint8Array(32); for (const t of ts) m[t] = 1; return m; };
const M_CAR = tileMask(T.BLDG, T.ROCK);                 // solid for bullets, sight lines and a player on foot or swimming
const M_WHEELS = tileMask(T.BLDG, T.ROCK, T.LEDGE);     // solid for anything on wheels: the wet rock of Saltmere light is for people
const M_PED = tileMask(T.BLDG, T.ROCK, T.WATER);        // people on foot stay out of the water
const M_BOAT = (() => { const m = new Uint8Array(32).fill(1); m[T.WATER] = 0; m[T.BRIDGE] = 0; return m; })();
const _po = { x: 0, y: 0, hit: false, nx: 0, ny: 0 };
// Push a circle out of the tiles that the mask calls solid.
function pushOut(cx, cy, r, mask) {
  const o = _po; o.x = cx; o.y = cy; o.hit = false;
  const tx0 = Math.floor((cx - r) / TILE), tx1 = Math.floor((cx + r) / TILE), ty0 = Math.floor((cy - r) / TILE), ty1 = Math.floor((cy + r) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    if (!mask[W.tile(tx, ty)]) continue;
    const ax = tx * TILE, ay = ty * TILE, qx = clamp(o.x, ax, ax + TILE), qy = clamp(o.y, ay, ay + TILE);
    let dx = o.x - qx, dy = o.y - qy;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 > 1e-6) { const d = Math.sqrt(d2), pn = r - d; dx /= d; dy /= d; o.x += dx * pn; o.y += dy * pn; o.nx = dx; o.ny = dy; }
    else {
      const l = o.x - ax, rr = ax + TILE - o.x, u = o.y - ay, dn = ay + TILE - o.y, m = Math.min(l, rr, u, dn);
      if (m === l) { o.x = ax - r; o.nx = -1; o.ny = 0; } else if (m === rr) { o.x = ax + TILE + r; o.nx = 1; o.ny = 0; }
      else if (m === u) { o.y = ay - r; o.nx = 0; o.ny = -1; } else { o.y = ay + TILE + r; o.nx = 0; o.ny = 1; }
    }
    o.hit = true;
  }
  return o;
}
// Things that stand on the ground: fountains, for everyone, and for people on foot the street furniture and the
// lamp posts too. Cars knock the furniture and the lamps down (vehProps in 08-vehicles.js). Trees stop nobody:
// cars always passed under them (trunks in their way would wall off the woods and the rally course), and the user
// asked for people on foot to do the same, so a walker goes under the canopy, which thins round you. Pushes the
// circle in _po (as pushOut leaves it) out of them, and sets hit and the normal when it does.
const KNOCK_R = { hydrant: 4.2, bin: 5, box: 5, cone: 4.5 };                         // a bench is a box of its own
function pushProps(o, r, foot) {
  const m = r + 20, cx0 = clamp(Math.floor((o.x - m) / CPX), 0, W.CW - 1), cx1 = clamp(Math.floor((o.x + m) / CPX), 0, W.CW - 1);
  const cy0 = clamp(Math.floor((o.y - m) / CPX), 0, W.CHH - 1), cy1 = clamp(Math.floor((o.y + m) / CPX), 0, W.CHH - 1);
  const round = (x, y, rad) => {
    const dx = o.x - x, dy = o.y - y, rr2 = r + rad;
    if (Math.abs(dx) >= rr2 || Math.abs(dy) >= rr2) return;
    const d2 = dx * dx + dy * dy;
    if (d2 >= rr2 * rr2) return;
    const d = Math.sqrt(d2) || 0.01, nx = d2 ? dx / d : 1, ny = d2 ? dy / d : 0;
    o.x = x + nx * rr2; o.y = y + ny * rr2; o.nx = nx; o.ny = ny; o.hit = true;
  };
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const ci = cy * W.CW + cx;
    for (const f of W.cP[ci]) if (f.k === 'fountain') round(f.x, f.y, 18.5);
    if (!foot) continue;
    for (const l of W.cL[ci]) if (!l.dead) round(l.x, l.y, 3);
    for (const k of W.cK[ci]) {
      if (k.dead) continue;
      if (k.k !== 'bench') { round(k.x, k.y, KNOCK_R[k.k] || 5); continue; }
      const qx = clamp(o.x, k.x - 9, k.x + 9), qy = clamp(o.y, k.y - 3.5, k.y + 3.5), dx = o.x - qx, dy = o.y - qy, d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) { const d = Math.sqrt(d2); o.x = qx + dx / d * r; o.y = qy + dy / d * r; o.nx = dx / d; o.ny = dy / d; }
      else { const s = o.y < k.y ? -1 : 1; o.y = k.y + s * (3.5 + r); o.nx = 0; o.ny = s; }
      o.hit = true;
    }
  }
  return o;
}
function losClear(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 18);
  for (let i = 1; i < n; i++) { const t = i / n; if (M_CAR[W.tileAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)]) return false; }
  return true;
}
// Bridges. A town street over water is bridge tiles from edge to edge. A country road marks as bridge every tile
// within most of a tile of it (04-roads.js), a staircase round its curve, but its bridge is its deck as drawn: the
// road's width and the railing (DECK_RAIL), and the tiles round it are water, to drive, walk and swim in, as they
// are drawn. The user asked for the physics to match the drawing when the bridges were given height.
const DECK_RAIL = 8;
let bridgeKinds = null, bridgeOf = null;
function bridgeKind(tx, ty) {   // 0 not a bridge, 1 a country road's bridge tile, 2 a town street's
  if (bridgeOf !== W) {
    bridgeOf = W; bridgeKinds = new Uint8Array(W.TW * W.TH);
    for (let y = 0; y < W.TH; y++) for (let x = 0; x < W.TW; x++) if (W.tiles[y * W.TW + x] === T.BRIDGE) bridgeKinds[y * W.TW + x] = W.towns.some(o => x >= o.X0 - 2 && x <= o.X1 + 2 && y >= o.Y0 - 2 && y <= o.Y1 + 2) ? 2 : 1;   // the roads stamp nothing so near a town
  }
  return tx < 0 || ty < 0 || tx >= W.TW || ty >= W.TH ? 0 : bridgeKinds[ty * W.TW + tx];
}
const deckWidth = e => (e.kind === 'dirt' ? 0.7 : e.hw) * TILE + DECK_RAIL;   // from the middle of the road to the outside of the railing
// Whether (x, y) is on (or under) a bridge deck.
function deckAt(x, y) {
  const k = bridgeKind(Math.floor(x / TILE), Math.floor(y / TILE));
  if (k !== 1) return k === 2;
  const ne = nearestEdge(x, y, 160);
  if (ne && ne.d <= deckWidth(ne.e)) return true;
  const n = nearestNode(x, y);   // the round patch where country roads meet
  return !!n && n.rural && n.jr > 0 && Math.hypot(n.x - x, n.y - y) <= n.jr + DECK_RAIL;
}
// Off the side of a country road's deck, over tiles the road marked as bridge: water, which people on foot that the
// game moves (pedMove) do not walk into.
const offDeck = (x, y) => W.tileAt(x, y) === T.BRIDGE && !deckAt(x, y);
// 0 = paved, 1 = soft ground, 2 = rough (forest floor), 3 = water
function surfaceAt(x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= W.TW || ty >= W.TH) return 3;
  const i = ty * W.TW + tx, t = W.tiles[i];
  if (t === T.WATER) return 3;
  if (t === T.BRIDGE) return deckAt(x, y) ? 0 : 3;
  if (W.rmap[i] > 0 || t === T.ROAD || t === T.XWALK || t === T.BRIDGE || t === T.WALK || t === T.PLAZA || t === T.DOCK || t === T.TARMAC) return 0;
  if (W.redge[i]) { const ne = nearestEdge(x, y, 70); if (ne && ne.d <= (ne.e.kind === 'dirt' ? 0.7 : ne.e.hw) * TILE + 3) return 0; }
  return t === T.FOREST ? 2 : 1;
}
// A walkable, non-solid point near (x, y).
function freeSpotNear(x, y, rad) {
  for (let i = 0; i < 40; i++) {
    const a = rnd() * TAU, r = rnd() * rad * (0.4 + i / 40), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (!M_PED[W.tileAt(px, py)] && !offDeck(px, py) && !pushOut(px, py, 9, M_PED).hit) return { x: px, y: py };
  }
  return { x, y };
}
function nearestLand(x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  for (let r = 1; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const px = (tx + dx + 0.5) * TILE, py = (ty + dy + 0.5) * TILE;
    if (!M_PED[W.tile(tx + dx, ty + dy)] && !offDeck(px, py)) return { x: px, y: py };
  }
  return { x: W.home.x, y: W.home.y };
}
function pickFront(o) {
  const pool = o.d != null ? W.districts[o.d].fronts : W.fronts;
  let best = pool[0], be = Infinity;
  for (let i = 0; i < 80; i++) {
    const f = rnd.pick(pool);
    if (o.bld && !f.bld) continue;
    const d = o.near ? dist(f.x, f.y, o.near.x, o.near.y) : 0;
    const e = !o.near ? 0 : d < o.min ? o.min - d : d > o.max ? d - o.max : 0;
    if (e === 0) return f;
    if (e < be) { be = e; best = f; }
  }
  return best;
}
// Where a point is: a district (`d`), a rural site (`s`), the edge of a town (`o`), or else the lie of the land
// (`k`). The talk station says it too (`talkPlace`).
function placeOf(x, y) {
  const d = W.districtAt(x, y);
  if (d >= 0) return { d };
  for (const s of W.sites) if (x > (s.x0 - 3) * TILE && x < (s.x1 + 3) * TILE && y > (s.y0 - 3) * TILE && y < (s.y1 + 3) * TILE) return { s };
  for (const o of W.towns) if (x > (o.X0 - 12) * TILE && x < (o.X1 + 12) * TILE && y > (o.Y0 - 12) * TILE && y < (o.Y1 + 12) * TILE) return { o };
  const t = W.tileAt(x, y), r = W.roadAt(x, y), b = W.bay;
  const inBay = ((x / TILE - b.x) / b.rx) ** 2 + ((y / TILE - b.y) / b.ry) ** 2 < 1.3;
  return { k: t === T.BRIDGE ? (inBay ? 'bridge' : 'river') : t === T.WATER ? (inBay ? 'bay' : 'sea') : r === 3 ? 'highway' : r === 2 ? 'back' : r === 1 ? 'dirt'
    : t === T.FOREST ? 'forest' : t === T.DIRT || t === T.ROCK ? 'flats' : t === T.FIELD ? 'fields' : t === T.SAND ? 'shore' : 'country' };
}
const LAND_NAME = { bridge: 'Bay Bridge', river: 'River bridge', bay: 'The bay', sea: 'Open water', highway: 'County highway', back: 'Back road', dirt: 'Dirt track', forest: 'Pine barrens', flats: 'Dry flats', fields: 'Farmland', shore: 'The shore', country: 'Open country' };
// What to call the place the player is in.
function placeName(x, y) {
  const p = placeOf(x, y);
  return p.d != null ? W.districts[p.d].name : p.s ? p.s.name : p.o ? (p.o.metro ? p.o.name + ' city limits' : W.districts[p.o.districts[0]].name + ' outskirts') : LAND_NAME[p.k];
}
