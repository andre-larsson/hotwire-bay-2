'use strict';
// ---------------------------------------------------------------------------
// World generation, part 2: one settlement. A ring road, an optional canal
// with quays and bridges, avenues that cut the city into districts, streets
// cut by recursive subdivision, lots, buildings, parking and piers.
// The metropolis and the four towns all come from this one routine.
// ---------------------------------------------------------------------------
function genTown(g, o) {
  const { R, TW, tiles, aux, dmap, bmap, strips, districts, buildings, spots, props, blocks, fill, get } = g;
  const { X0, Y0, X1, Y1 } = o, RW = o.metro ? 2 : 1, s0 = strips.length, land = tiles.slice();   // the ground as it was, for the corners left open
  fill(X0 - 3, Y0 - 3, X1 + 4, Y1 + 4, T.GRASS, 0);

  // ---- road strips. A strip is an axis-aligned road: o = 'h'|'v', c = centreline,
  // a..b = span along its axis, hw = half-width (also lanes per direction).
  const addStrip = (dir, c, a, b, hw, ea, eb) => { const s = { id: strips.length, o: dir, c, a, b, hw, ea, eb, nodes: [], town: o.id }; strips.push(s); return s; };
  const rT = addStrip('h', Y0, X0, X1, RW, RW, RW), rB = addStrip('h', Y1, X0, X1, RW, RW, RW);
  const rL = addStrip('v', X0, Y0, Y1, RW, RW, RW), rR = addStrip('v', X1, Y0, Y1, RW, RW, RW);
  rT.nodes.push(X0, X1); rB.nodes.push(X0, X1); rL.nodes.push(Y0, Y1); rR.nodes.push(Y0, Y1);
  const mkReg = (x0, y0, x1, y1, l, r, t, b) => ({ x0, y0, x1, y1, s: { l, r, t, b } });

  let halves;
  if (o.metro) {   // canal with a promenade and a quay road on each bank
    const cx = o.canalX, yA = o.side === 's' ? Y0 - 3 : Y0 - 12, yB = o.side === 's' ? Y1 + 12 : Y1 + 3;
    for (let y = yA; y < yB; y++) for (let x = cx - 2; x < cx + 2; x++) tiles[y * TW + x] = T.WATER;
    for (let y = Y0; y < Y1; y++) { tiles[y * TW + cx - 3] = T.WALK; tiles[y * TW + cx + 2] = T.WALK; }
    const xL = cx - 4, xR = cx + 4, qL = addStrip('v', xL, Y0, Y1, 1, 2, 2), qR = addStrip('v', xR, Y0, Y1, 1, 2, 2);
    qL.nodes.push(Y0, Y1); qR.nodes.push(Y0, Y1); rT.nodes.push(xL, xR); rB.nodes.push(xL, xR);
    const nB = R.int(3, 4);
    for (let i = 0; i < nB; i++) {
      const yb = Math.round(lerp(Y0, Y1, (i + 1) / (nB + 1) + R.range(-0.05, 0.05)));
      const br = addStrip('h', yb, xL, xR, 1, 1, 1);
      br.nodes.push(xL, xR); qL.nodes.push(yb); qR.nodes.push(yb);
    }
    halves = [mkReg(X0, Y0, xL, Y1, rL, qL, rT, rB), mkReg(xR, Y0, X1, Y1, qR, rR, rT, rB)];
  } else halves = [mkReg(X0, Y0, X1, Y1, rL, rR, rT, rB)];

  // Split a region with a new road; junctions are recorded on the bounding strips.
  const cut = (reg, vert, s, hw) => {
    if (vert) {
      const st = addStrip('v', s, reg.y0, reg.y1, hw, reg.s.t.hw, reg.s.b.hw);
      st.nodes.push(reg.y0, reg.y1); reg.s.t.nodes.push(s); reg.s.b.nodes.push(s);
      return [mkReg(reg.x0, reg.y0, s, reg.y1, reg.s.l, st, reg.s.t, reg.s.b), mkReg(s, reg.y0, reg.x1, reg.y1, st, reg.s.r, reg.s.t, reg.s.b)];
    }
    const st = addStrip('h', s, reg.x0, reg.x1, hw, reg.s.l.hw, reg.s.r.hw);
    st.nodes.push(reg.x0, reg.x1); reg.s.l.nodes.push(s); reg.s.r.nodes.push(s);
    return [mkReg(reg.x0, reg.y0, reg.x1, s, reg.s.l, reg.s.r, reg.s.t, st), mkReg(reg.x0, s, reg.x1, reg.y1, reg.s.l, reg.s.r, st, reg.s.b)];
  };
  // Choose a split position that either lines up with an existing junction
  // (a clean four-way) or stays well clear of one, so intersections never overlap.
  const pickSplit = (lo, hi, mn, sA, sB) => {
    const a = lo + mn, b = hi - mn;
    if (a >= b) return Math.round((lo + hi) / 2);
    const every = () => sA.nodes.concat(sB.nodes);
    const near = s => { let m = 99; for (const n of every()) if (n !== s) m = Math.min(m, Math.abs(n - s)); return m; };
    for (let i = 0; i < 14; i++) {
      const s = R.int(a, b);
      if (near(s) >= 5) return s;
      for (const n of every()) if (Math.abs(n - s) < 5 && n >= a && n <= b && near(n) >= 5) return n;
    }
    let best = a, bm = -1;
    for (let s = a; s <= b; s++) { const m = near(s); if (m > bm) { bm = m; best = s; } }
    return best;
  };

  // ---- pass 1: the metropolis is carved into districts with avenues; a town is one district
  const dregs = [];
  const splitD = (reg, depth) => {
    const w = reg.x1 - reg.x0, h = reg.y1 - reg.y0;
    if (!o.metro || w * h <= 5200 || depth >= 2) { dregs.push(reg); return; }
    const vert = w > h, span = vert ? w : h, mn = Math.round(span * 0.42);
    const s = vert ? pickSplit(reg.x0, reg.x1, mn, reg.s.t, reg.s.b) : pickSplit(reg.y0, reg.y1, mn, reg.s.l, reg.s.r);
    const [a, b] = cut(reg, vert, s, 2);
    splitD(a, depth + 1); splitD(b, depth + 1);
  };
  for (const h of halves) splitD(h, 0);

  // district types: industry hugs the harbour side, downtown sits central
  const mid = r => ({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 });
  const types = [];
  if (o.metro) {
    const side = o.side, harbour = r => { const m = mid(r); return side === 'n' ? -m.y : side === 's' ? m.y : side === 'e' ? m.x : -m.x; };
    const every = dregs.map((r, i) => i);
    const ind = every.reduce((a, b) => (harbour(dregs[b]) > harbour(dregs[a]) ? b : a));
    const rest = every.filter(i => i !== ind), cc = { x: (X0 + X1) / 2, y: (Y0 + Y1) / 2 };
    const dc = i => { const m = mid(dregs[i]); return Math.hypot(m.x - cc.x, m.y - cc.y); };
    const down = rest.reduce((a, b) => (dc(b) < dc(a) ? b : a));
    const deck = ['residential', ...R.shuffle(['commercial', 'oldtown', 'residential', 'commercial', 'oldtown', 'residential'])];
    types[ind] = 'industrial'; types[down] = 'downtown';
    rest.filter(i => i !== down).forEach((i, k) => { types[i] = deck[k % deck.length]; });
  } else types[0] = o.dt;
  o.districts = [];
  const mine = dregs.map((r, i) => {
    const id = districts.length, type = types[i];
    const d = {
      id, type, key: o.metro ? type : o.kind, town: o.id, name: g.pres[id % g.pres.length] + ' ' + R.pick(o.metro ? NM.dSuf[type] : NM.tSuf[o.kind]), x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1,
      cx: (r.x0 + r.x1) / 2 * TILE, cy: (r.y0 + r.y1) / 2 * TILE, tier: 0, kind: o.metro ? DTYPES[type].label : o.label,
      gang: { name: 'the ' + g.gA[id % g.gA.length] + ' ' + g.gB[id % g.gB.length], color: g.gcol[id % g.gcol.length] },
      contact: { name: personName(R), trade: R.pick(DKIND[o.metro ? type : o.kind].trades) },
      blocks: [], fronts: [], spots: [], pois: {}, nodeIds: [], cuts: [],
    };
    districts.push(d); o.districts.push(id);
    for (let y = d.y0; y < d.y1; y++) for (let x = d.x0; x < d.x1; x++) dmap[y * TW + x] = id;
    return d;
  });

  // ---- pass 2: streets, blocks, lots, buildings
  const addBuilding = g.addBuilding;
  const parkingRect = g.parkingRect;
  const STYLE = { downtown: 'tower', residential: 'house', industrial: 'warehouse', commercial: 'shop', oldtown: 'oldtown' };
  const makeLot = (x0, y0, x1, y1, d, blk) => {
    const w = x1 - x0, h = y1 - y0;
    if (w < 2 || h < 2) { fill(x0, y0, x1, y1, T.PLAZA, 0); return; }
    const edge = x0 === blk.x0 + 1 || y0 === blk.y0 + 1 || x1 === blk.x1 - 1 || y1 === blk.y1 - 1;
    const face = y0 === blk.y0 + 1 ? 0 : x1 === blk.x1 - 1 ? 1 : y1 === blk.y1 - 1 ? 2 : x0 === blk.x0 + 1 ? 3 : 0;
    const pPark = d.type === 'commercial' ? 0.13 : d.type === 'industrial' ? 0.14 : d.type === 'downtown' ? 0.06 : 0.03;
    if (edge && w >= 3 && h >= 3 && R.chance(pPark)) { parkingRect(x0, y0, x1, y1, d.id); return; }
    if (d.type === 'residential') {
      fill(x0, y0, x1, y1, T.YARD);
      const hx0 = x0 + (w >= 4 ? 1 : 0), hx1 = x1 - (w >= 3 ? 1 : 0), hy0 = y0 + (h >= 4 ? 1 : 0), hy1 = y1 - (h >= 3 ? 1 : 0);
      addBuilding(hx0, hy0, hx1 - hx0, hy1 - hy0, 'house', d.id, face);
      return;
    }
    addBuilding(x0, y0, w, h, STYLE[d.type], d.id, face);
  };
  const lots = (x0, y0, x1, y1, d, blk) => {
    const cfg = DTYPES[d.type], w = x1 - x0, h = y1 - y0;
    if (w <= cfg.lotMax && h <= cfg.lotMax) { makeLot(x0, y0, x1, y1, d, blk); return; }
    const vert = w > h || (w === h && R.chance(0.5)), span = vert ? w : h;
    const gap = span >= cfg.lotMin * 2 + 1 && R.chance(cfg.alley) ? 1 : 0;
    if (span < cfg.lotMin * 2 + gap) { makeLot(x0, y0, x1, y1, d, blk); return; }
    const s = R.int(cfg.lotMin, span - cfg.lotMin - gap);
    if (vert) { lots(x0, y0, x0 + s, y1, d, blk); if (gap) fill(x0 + s, y0, x0 + s + 1, y1, T.PLAZA, 0); lots(x0 + s + gap, y0, x1, y1, d, blk); }
    else { lots(x0, y0, x1, y0 + s, d, blk); if (gap) fill(x0, y0 + s, x1, y0 + s + 1, T.PLAZA, 0); lots(x0, y0 + s + gap, x1, y1, d, blk); }
  };
  const makeBlock = (reg, d) => {
    const blk = { x0: reg.x0 + reg.s.l.hw, y0: reg.y0 + reg.s.t.hw, x1: reg.x1 - reg.s.r.hw, y1: reg.y1 - reg.s.b.hw, d: d.id, kind: R.weighted(DTYPES[d.type].kinds) };
    blocks.push(blk); d.blocks.push(blk);
    fill(blk.x0, blk.y0, blk.x1, blk.y1, T.WALK);
    const ix0 = blk.x0 + 1, iy0 = blk.y0 + 1, ix1 = blk.x1 - 1, iy1 = blk.y1 - 1, iw = ix1 - ix0, ih = iy1 - iy0;
    if (iw < 2 || ih < 2) { blk.kind = 'plaza'; if (iw > 0 && ih > 0) fill(ix0, iy0, ix1, iy1, T.PLAZA, 1); return; }
    if (blk.kind === 'bldg') lots(ix0, iy0, ix1, iy1, d, blk);
    else if (blk.kind === 'park') {
      fill(ix0, iy0, ix1, iy1, T.PARK);
      const mx = ix0 + (iw >> 1), my = iy0 + (ih >> 1);
      fill(mx, iy0, mx + 1, iy1, T.WALK); fill(ix0, my, ix1, my + 1, T.WALK);
      props.push({ x: (mx + 0.5) * TILE, y: (my + 0.5) * TILE, k: 'fountain' });
    } else if (blk.kind === 'plaza') {
      fill(ix0, iy0, ix1, iy1, T.PLAZA, 1);
      props.push({ x: (ix0 + iw / 2) * TILE, y: (iy0 + ih / 2) * TILE, k: 'fountain' });
    } else if (blk.kind === 'lot') parkingRect(ix0, iy0, ix1, iy1, d.id);
    else {   // industrial yard: container stacks with a parking strip
      fill(ix0, iy0, ix1, iy1, T.PLAZA, 0);
      const split = iw >= ih ? ix0 + Math.max(3, iw >> 1) : iy0 + Math.max(3, ih >> 1);
      const cx1 = iw >= ih ? split : ix1, cy1 = iw >= ih ? iy1 : split;
      for (let y = iy0; y < cy1; y += 2) for (let x = ix0; x + 2 <= cx1; x += 3) if (R.chance(0.72)) addBuilding(x, y, 2, 1, 'container', d.id, 0);
      if (iw >= ih) { if (ix1 - split >= 3) parkingRect(split + 1, iy0, ix1, iy1, d.id); } else if (iy1 - split >= 3) parkingRect(ix0, split + 1, ix1, iy1, d.id);
    }
  };
  // ---- so that a settlement is not a plain rectangle, the block at one or two of its corners (both of the
  // city's landward corners, never one on the harbour side) stays open ground, and the ring road turns in
  // along the streets round it. A corner block too big for the town keeps its buildings.
  // A cut is kept in tiles on the centrelines, like a district's box (x0..x1, y0..y1), with the streets on its
  // inner sides (iv, ih). d.cuts lists the cuts of a district, for its outline on the map.
  const shore = { n: 'tl tr', s: 'bl br', w: 'tl bl', e: 'tr br' }[o.side] || '';
  const want = R.shuffle(['tl', 'tr', 'bl', 'br'].filter(k => !shore.includes(k))).slice(0, o.metro ? 2 : R.int(1, 2));
  o.cuts = [];
  const cutCorner = (reg, d) => {
    const s = reg.s, k = (s.t === rT && s.b !== rB ? 't' : s.b === rB && s.t !== rT ? 'b' : '') + (s.l === rL && s.r !== rR ? 'l' : s.r === rR && s.l !== rL ? 'r' : '');
    if (k.length < 2 || !want.includes(k) || o.cuts.some(c => c.k === k)) return false;
    if ((reg.x1 - reg.x0) * (reg.y1 - reg.y0) > (d.x1 - d.x0) * (d.y1 - d.y0) * (o.metro ? 0.35 : 0.3)) return false;
    // two cuts on one side leave at least 18 tiles of ring road between them, for a gate
    for (const c of o.cuts) if ((c.k[0] === k[0] && (k[1] === 'l' ? c.x0 - reg.x1 : reg.x0 - c.x1) < 18) || (c.k[1] === k[1] && (k[0] === 't' ? c.y0 - reg.y1 : reg.y0 - c.y1) < 18)) return false;
    const c = { k, x0: reg.x0, y0: reg.y0, x1: reg.x1, y1: reg.y1, iv: k[1] === 'l' ? s.r : s.l, ih: k[0] === 't' ? s.b : s.t };
    o.cuts.push(c); d.cuts.push(c);
    // the gap belongs to no district: it is countryside, as far as the inner streets
    const xa = k[1] === 'l' ? c.x0 : c.x0 + c.iv.hw, xb = k[1] === 'l' ? c.x1 - c.iv.hw : c.x1, ya = k[0] === 't' ? c.y0 : c.y0 + c.ih.hw, yb = k[0] === 't' ? c.y1 - c.ih.hw : c.y1;
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) dmap[y * TW + x] = -1;
    return true;
  };
  const subdivide = (reg, d, depth) => {
    const cfg = DTYPES[d.type], w = reg.x1 - reg.x0, h = reg.y1 - reg.y0;
    const needV = w > cfg.mx, needH = h > cfg.mx, canV = w >= cfg.mn * 2, canH = h >= cfg.mn * 2;
    let vert = null;
    if (needV && needH) vert = w >= h; else if (needV) vert = true; else if (needH) vert = false;
    else if ((canV || canH) && R.chance(0.3)) vert = canV && canH ? w >= h : canV;
    if (vert === null) { if (!cutCorner(reg, d)) makeBlock(reg, d); return; }
    const s = vert ? pickSplit(reg.x0, reg.x1, cfg.mn, reg.s.t, reg.s.b) : pickSplit(reg.y0, reg.y1, cfg.mn, reg.s.l, reg.s.r);
    const [a, b] = cut(reg, vert, s, depth === 0 && Math.min(w, h) > 40 ? 2 : 1);
    subdivide(a, d, depth + 1); subdivide(b, d, depth + 1);
  };
  dregs.forEach((r, i) => subdivide(r, mine[i], 0));
  // the ring road stops where it meets the inner street at each cut, and the gap gets back the ground the
  // town was built over, up to a verge of grass beside the inner streets
  for (const c of o.cuts) {
    const h = c.k[0] === 't' ? rT : rB, v = c.k[1] === 'l' ? rL : rR, left = c.k[1] === 'l', top = c.k[0] === 't';
    if (left) { h.a = c.x1; h.ea = c.iv.hw; h.nodes = h.nodes.filter(p => p >= c.x1); } else { h.b = c.x0; h.eb = c.iv.hw; h.nodes = h.nodes.filter(p => p <= c.x0); }
    if (top) { v.a = c.y1; v.ea = c.ih.hw; v.nodes = v.nodes.filter(p => p >= c.y1); } else { v.b = c.y0; v.eb = c.ih.hw; v.nodes = v.nodes.filter(p => p <= c.y0); }
    const xa = left ? X0 - 3 : c.x0 + c.iv.hw + 1, xb = left ? c.x1 - c.iv.hw - 1 : X1 + 4, ya = top ? Y0 - 3 : c.y0 + c.ih.hw + 1, yb = top ? c.y1 - c.ih.hw - 1 : Y1 + 4;
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const i = y * TW + x; tiles[i] = land[i]; aux[i] = 0; }
  }

  // ---- gates: where the roads from the countryside meet the ring road
  const sideStrip = { n: rT, s: rB, w: rL, e: rR };
  o.gates = [];
  for (const sd of ['n', 's', 'e', 'w']) {
    if (sd === o.side) continue;
    const st = sideStrip[sd], lo = st.a, hi = st.b, river = o.metro && (sd === 'n' || sd === 's'), picked = [];
    for (const f of (o.metro ? [0.22, 0.5, 0.78] : [0.5])) {
      const want = lerp(lo, hi, f);
      let best = null, bd = 1e9;
      for (const p of st.nodes) {
        if (p - lo < 8 || hi - p < 8 || picked.includes(p) || (river && Math.abs(p - o.canalX) < 12)) continue;
        const dd = Math.abs(p - want);
        if (dd < bd) { bd = dd; best = p; }
      }
      if (best === null) { best = Math.round(want); if (river && Math.abs(best - o.canalX) < 12) best = o.canalX + (best < o.canalX ? -14 : 14); st.nodes.push(best); }
      picked.push(best);
      o.gates.push({ town: o.id, side: sd, tx: st.o === 'h' ? best : st.c, ty: st.o === 'h' ? st.c : best, used: false });
    }
  }

  // ---- paint roads (bridges where a road crosses water)
  for (let k = s0; k < strips.length; k++) {
    const s = strips[k];
    for (let p = s.a - s.ea; p < s.b + s.eb; p++) for (let q = s.c - s.hw; q < s.c + s.hw; q++) {
      const x = s.o === 'h' ? p : q, y = s.o === 'h' ? q : p, i = y * TW + x;
      tiles[i] = tiles[i] === T.WATER || tiles[i] === T.BRIDGE ? T.BRIDGE : T.ROAD;
      aux[i] = s.o === 'h' ? 0 : 1;
    }
  }
  // pavement along the outside of the ring road
  for (let y = Y0 - 4; y < Y1 + 5; y++) for (let x = X0 - 4; x < X1 + 5; x++) {
    const t = tiles[y * TW + x];
    if ((t === T.GRASS || t === T.SAND) && (get(x + 1, y) === T.ROAD || get(x - 1, y) === T.ROAD || get(x, y + 1) === T.ROAD || get(x, y - 1) === T.ROAD)) tiles[y * TW + x] = T.WALK;
  }
  // piers on the harbour side, with boats moored along them
  if (o.side) {
    const side = o.side, horiz = side === 'n' || side === 's', dir = side === 'n' || side === 'w' ? -1 : 1, nP = o.metro ? 6 : 2;
    const a0 = horiz ? X0 : Y0, a1 = horiz ? X1 : Y1, base = side === 'n' ? Y0 : side === 's' ? Y1 : side === 'w' ? X0 : X1;
    for (let i = 0; i < nP; i++) {
      const along = Math.round(lerp(a0 + 8, a1 - 8, (i + 0.5) / nP)) + R.int(-3, 3);
      if (o.metro && Math.abs(along - o.canalX) < 9) continue;
      const at = q => (horiz ? get(along, q) : get(q, along));
      let p = base + dir * 3, guard = 0;
      while (at(p) !== T.WATER && guard++ < 30) p += dir;
      if (guard >= 30) continue;
      const len = R.int(8, 12);
      for (let k = -3; k < len; k++) for (let wv = 0; wv < 3; wv++) {
        const q = p + dir * k, x = horiz ? along + wv : q, y = horiz ? q : along + wv;
        if (x > 1 && y > 1 && x < TW - 2 && y < g.TH - 2 && tiles[y * TW + x] !== T.ROAD && tiles[y * TW + x] !== T.WALK) tiles[y * TW + x] = T.DOCK;
      }
      for (const sgn of [-1, 1]) for (const k of [len - 2, len - 5]) {
        const q = p + dir * k, s = along + (sgn < 0 ? -1 : 3), x = horiz ? s : q, y = horiz ? q : s;
        if (get(x, y) === T.WATER) g.moor.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, a: horiz ? Math.PI / 2 * dir : (dir > 0 ? 0 : Math.PI), town: o.id });
      }
    }
  }
}
