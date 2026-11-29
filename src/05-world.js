'use strict';
// ---------------------------------------------------------------------------
// World generation, part 4: landmarks in the countryside, points of interest,
// street furniture, stunt ramps and hidden tapes. Then generateWorld(), which
// runs all four parts, and the collision and placement queries.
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
  if ((s = place('scrapyard', 16, 12, 400, nearRoad(16, 12)))) {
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
  if ((s = place('airstrip', 60, 11, 600, nearRoad(60, 11)))) {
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
  genGraph(g); genRural(g); genSites(g); finishGraph(g); genDetail(g);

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
    ramps: g.ramps, tapes: g.tapes, moor: g.moor, knock: g.knock, bay: g.bay, starter: g.starter, home: g.districts[g.starter].pois.safehouse[0],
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
const M_CAR = tileMask(T.BLDG, T.ROCK);                 // solid for cars and for a swimming player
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
function losClear(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 18);
  for (let i = 1; i < n; i++) { const t = i / n; if (M_CAR[W.tileAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)]) return false; }
  return true;
}
// 0 = paved, 1 = soft ground, 2 = rough (forest floor), 3 = water
function surfaceAt(x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= W.TW || ty >= W.TH) return 3;
  const i = ty * W.TW + tx, t = W.tiles[i];
  if (t === T.WATER) return 3;
  if (W.rmap[i] > 0 || t === T.ROAD || t === T.XWALK || t === T.BRIDGE || t === T.WALK || t === T.PLAZA || t === T.DOCK || t === T.TARMAC) return 0;
  if (W.redge[i]) { const ne = nearestEdge(x, y, 70); if (ne && ne.d <= (ne.e.kind === 'dirt' ? 0.7 : ne.e.hw) * TILE + 3) return 0; }
  return t === T.FOREST ? 2 : 1;
}
// A walkable, non-solid point near (x, y).
function freeSpotNear(x, y, rad) {
  for (let i = 0; i < 40; i++) {
    const a = rnd() * TAU, r = rnd() * rad * (0.4 + i / 40), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (!M_PED[W.tileAt(px, py)] && !pushOut(px, py, 9, M_PED).hit) return { x: px, y: py };
  }
  return { x, y };
}
function nearestLand(x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  for (let r = 1; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (!M_PED[W.tile(tx + dx, ty + dy)]) return { x: (tx + dx + 0.5) * TILE, y: (ty + dy + 0.5) * TILE };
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
// What to call the place the player is in.
function placeName(x, y) {
  const d = W.districtAt(x, y);
  if (d >= 0) return W.districts[d].name;
  for (const s of W.sites) if (x > (s.x0 - 3) * TILE && x < (s.x1 + 3) * TILE && y > (s.y0 - 3) * TILE && y < (s.y1 + 3) * TILE) return s.name;
  for (const o of W.towns) if (x > (o.X0 - 12) * TILE && x < (o.X1 + 12) * TILE && y > (o.Y0 - 12) * TILE && y < (o.Y1 + 12) * TILE) return o.metro ? 'City limits' : W.districts[o.districts[0]].name + ' outskirts';
  const t = W.tileAt(x, y), r = W.roadAt(x, y), b = W.bay;
  const inBay = ((x / TILE - b.x) / b.rx) ** 2 + ((y / TILE - b.y) / b.ry) ** 2 < 1.3;
  if (t === T.BRIDGE) return inBay ? 'Bay Bridge' : 'River bridge';
  if (t === T.WATER) return inBay ? 'The bay' : 'Open water';
  if (r === 3) return 'County highway';
  if (r === 2) return 'Back road';
  if (r === 1) return 'Dirt track';
  return t === T.FOREST ? 'Pine barrens' : t === T.DIRT || t === T.ROCK ? 'Dry flats' : t === T.FIELD ? 'Farmland' : t === T.SAND ? 'The shore' : 'Open country';
}
