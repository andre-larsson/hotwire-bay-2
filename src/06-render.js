'use strict';
// ---------------------------------------------------------------------------
// Drawing, part 1: what is cached. Ground chunks (terrain, city streets and
// the curved country roads), roof images, sprites, icons, the overview map.
// ---------------------------------------------------------------------------
// The look: an illustrated road atlas of a sunny coast. Roads are pale, sun-bleached concrete, the ground is
// pastel, and every solid thing (cars, roofs, trees) carries the same dark ink line.
const INK = '#2a2740';
const FONT = '"Outfit", "Avenir Next", "Segoe UI", system-ui, sans-serif';
const COL = {
  water: '#48bcb4', deep: '#2189a3', wave: '#a6ece0', foam: '#f6fcf3', sand: '#f3e0ad', grass: '#b6cb82', park: '#a2c47c', yard: '#c3d691',
  forest: '#84b47c', dirt: '#d8ba8e', rock: '#a79eac', tarmac: '#8d8a97',
  road: '#ece4d1', road2: '#e3dac5', walk: '#dcab8d', seam: '#cf9b7c', curb: '#8a6c64', plaza: '#eecba6', alley: '#cdc1b2',
  lot: '#cbc4b8', dock: '#bb8c5e', bridge: '#e2d8c2', rail: '#6f6570', yellow: '#e2703a', white: '#fffaf0', shoulder: '#b8a288', track: '#d4b285',
  mark: '#a89d8e', zebra: '#918894', ledge: '#7f8a96',
};
// Saltmere light, in the colours of Brinelight's title picture: a whitewashed tower streaked with rust, a lantern
// room and dome of dark iron, the keeper's cottage under a rust-brown roof, and Bosun, the gold of lantern light.
const SALT = { wall: '#e8ddc3', rust: '#b0703e', iron: '#30454a', dome: '#263a3f', glass: '#ffe39a', plinth: '#857e86', step: '#9a94a3', dog: '#dca54c', dogDark: '#b47f32', dogLight: '#f0c67a', buoy: '#c4552f', bronze: '#b8913f' };
const CROPS = ['#e7ca66', '#b8a2dd', '#9ec26e', '#f2d055', '#c4c78c', '#eaa696'];   // wheat, lavender, vines, sunflowers, olives, poppies
const POI = {
  contact:   { c: '#ffc93c', ink: '#2a2740', label: 'Jobs' },
  phone:     { c: '#ffc93c', ink: '#2a2740', label: 'Payphone gig' },
  race:      { c: '#fff8ea', ink: '#2a2740', label: 'Race meet' },
  event:     { c: '#fff8ea', ink: '#2a2740', label: 'Landmark event' },
  hardware:  { c: '#0f8b8d', ink: '#ffffff', label: 'Hardware' },
  garage:    { c: '#0f8b8d', ink: '#ffffff', label: 'Paint & Plates' },
  modshop:   { c: '#0f8b8d', ink: '#ffffff', label: 'Speed shop' },
  dealer:    { c: '#0f8b8d', ink: '#ffffff', label: 'Car dealer' },
  clinic:    { c: '#0f8b8d', ink: '#ffffff', label: 'Clinic' },
  chop:      { c: '#0f8b8d', ink: '#ffffff', label: 'Chop shop' },
  motel:     { c: '#3d9a5f', ink: '#ffffff', label: 'Motel' },
  precinct:  { c: '#3b3a5c', ink: '#ffffff', label: 'Precinct' },
  safehouse: { c: '#3d9a5f', ink: '#ffffff', label: 'Safehouse' },
  hq:        { c: '#e2463f', ink: '#ffffff', label: 'Rival HQ' },
};

const chunkCache = new Map();
function clearChunks() { chunkCache.clear(); roofCache.clear(); roofPx = 0; }
// Returns the chunk image, or null when it is not drawn yet and this frame's drawing budget is spent.
function getChunk(cx, cy) {
  const key = cy * 64 + cx;
  let c = chunkCache.get(key);
  if (c) { c.used = G.frame; return c.cv; }
  if (G.chunkBudget <= 0) return null;
  G.chunkBudget--;
  const cv = document.createElement('canvas');
  cv.width = cv.height = CPX;
  drawChunk(cv.getContext('2d'), cx, cy);
  chunkCache.set(key, { cv, used: G.frame });
  if (chunkCache.size > G.maxChunks) {
    let ok = null, ou = Infinity;
    for (const [k, v] of chunkCache) if (v.used < ou) { ou = v.used; ok = k; }
    chunkCache.delete(ok);
  }
  return cv;
}

function pathPts(c, pts, nrm, off) {
  c.beginPath();
  for (let i = 0; i < pts.length; i++) { const x = pts[i].x + (off ? nrm[i].x * off : 0), y = pts[i].y + (off ? nrm[i].y * off : 0); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  const n = pts.length - 1;
  if (n > 2 && pts[0].x === pts[n].x && pts[0].y === pts[n].y) c.closePath();   // a circuit
}
// The part of a country road that carries lane markings (it stops short of the junctions).
function edgeMarks(e) {
  if (e.mp) return e.mp;
  const pts = e.kind === 'track' ? e.pts : spanPts(e, e.m0, e.m1), n = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; n.push({ x: -(b.y - a.y) / l, y: (b.x - a.x) / l }); }
  e.mn = n; e.mp = pts;
  return pts;
}

function drawChunk(c, cx, cy) {
  const x0 = cx * CH, y0 = cy * CH;
  c.translate(-x0 * TILE, -y0 * TILE);
  const roadish = t => t === T.ROAD || t === T.XWALK || t === T.BRIDGE;
  for (let ty = y0; ty < y0 + CH; ty++) for (let tx = x0; tx < x0 + CH; tx++) {
    const t = W.tile(tx, ty), h = thash(tx, ty), px = tx * TILE, py = ty * TILE, inb = tx >= 0 && ty >= 0 && tx < W.TW && ty < W.TH, a = inb ? W.auxAt(tx, ty) : 0;
    switch (t) {
      case T.WATER: {
        const dp = inb ? W.wdep[ty * W.TW + tx] : 9;
        c.fillStyle = mixHex(COL.water, COL.deep, clamp((dp - 1.5 + ((h >>> 7) % 100) / 100) / 6, 0, 1)); c.fillRect(px, py, TILE, TILE);
        c.strokeStyle = COL.wave; c.lineWidth = 1.5; c.globalAlpha = dp > 4 ? 0.3 : 0.55;
        if (h % 3 === 0) { const wx = px + 4 + (h >>> 4) % 18, wy = py + 6 + (h >>> 9) % 28; c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 5, wy - 3, wx + 10, wy); c.quadraticCurveTo(wx + 15, wy + 3, wx + 20, wy); c.stroke(); }
        c.globalAlpha = 1;
        if (dp <= 1) {
          c.fillStyle = COL.foam;
          const land = q => q !== T.WATER && q !== T.BRIDGE && q !== T.DOCK;
          if (land(W.tile(tx - 1, ty))) c.fillRect(px, py, 4, TILE); if (land(W.tile(tx + 1, ty))) c.fillRect(px + TILE - 4, py, 4, TILE);
          if (land(W.tile(tx, ty - 1))) c.fillRect(px, py, TILE, 4); if (land(W.tile(tx, ty + 1))) c.fillRect(px, py + TILE - 4, TILE, 4);
        }
        break;
      }
      case T.SAND: case T.GRASS: case T.PARK: case T.YARD: case T.FOREST: case T.DIRT: {
        const base = t === T.SAND ? COL.sand : t === T.GRASS ? COL.grass : t === T.PARK ? COL.park : t === T.YARD ? COL.yard : t === T.FOREST ? COL.forest : COL.dirt;
        c.fillStyle = base; c.fillRect(px, py, TILE, TILE);
        for (let i = 0; i < 4; i++) { const hh = thash(tx * 7 + i, ty * 13 + i); c.fillStyle = shade(base, i % 2 ? 0.1 : -0.09); c.fillRect(px + hh % 36, py + (hh >>> 8) % 36, 3 + (hh >>> 16) % 3, 2); }
        if (t === T.DIRT && h % 9 === 0) { c.fillStyle = '#8f8676'; c.beginPath(); c.arc(px + 8 + (h >>> 6) % 24, py + 8 + (h >>> 12) % 24, 2 + (h >>> 18) % 3, 0, TAU); c.fill(); }
        break;
      }
      case T.FIELD: {
        const plot = thash(tx >> 3, ty >> 3), base = CROPS[plot % CROPS.length];
        c.fillStyle = base; c.fillRect(px, py, TILE, TILE);
        c.fillStyle = shade(base, -0.14);
        if (plot & 64) for (let i = 2; i < TILE; i += 8) c.fillRect(px, py + i, TILE, 3); else for (let i = 2; i < TILE; i += 8) c.fillRect(px + i, py, 3, TILE);
        if (h % 41 === 0) { c.fillStyle = '#d8c070'; c.beginPath(); c.arc(px + 20, py + 20, 7, 0, TAU); c.fill(); c.strokeStyle = '#a08a44'; c.lineWidth = 1.5; c.beginPath(); c.arc(px + 20, py + 20, 3.5, 0, TAU); c.stroke(); }
        break;
      }
      case T.ROCK: {
        if (a === 1) { c.fillStyle = COL.water; c.fillRect(px, py, TILE, TILE); break; }   // the rim of Saltmere light's islet: shallows, with boulders on them (drawSaltGround)
        c.fillStyle = COL.rock; c.fillRect(px, py, TILE, TILE);
        c.fillStyle = shade(COL.rock, 0.14); c.beginPath(); c.moveTo(px + (h % 14), py + 4); c.lineTo(px + 26 + (h >>> 5) % 10, py + 2 + (h >>> 9) % 8); c.lineTo(px + 12 + (h >>> 13) % 12, py + 22 + (h >>> 3) % 10); c.closePath(); c.fill();
        c.fillStyle = shade(COL.rock, -0.2); c.beginPath(); c.moveTo(px + 38 - (h % 9), py + 36); c.lineTo(px + 14 + (h >>> 7) % 10, py + 38 - (h >>> 11) % 6); c.lineTo(px + 28, py + 18 + (h >>> 15) % 8); c.closePath(); c.fill();
        c.fillStyle = shade(COL.rock, -0.42);
        const flat = q => q !== T.ROCK;
        if (flat(W.tile(tx - 1, ty))) c.fillRect(px, py, 5, TILE); if (flat(W.tile(tx + 1, ty))) c.fillRect(px + TILE - 5, py, 5, TILE);
        if (flat(W.tile(tx, ty - 1))) c.fillRect(px, py, TILE, 5); if (flat(W.tile(tx, ty + 1))) c.fillRect(px, py + TILE - 7, TILE, 7);
        break;
      }
      case T.ROAD: case T.XWALK: case T.BRIDGE: {
        c.fillStyle = t === T.BRIDGE ? COL.bridge : t === T.XWALK ? COL.zebra : COL.road; c.fillRect(px, py, TILE, TILE);
        if (h % 7 === 0 && t !== T.XWALK) { c.fillStyle = COL.road2; c.fillRect(px + (h >>> 5) % 20, py + (h >>> 11) % 20, 12 + (h >>> 15) % 10, 10 + (h >>> 19) % 8); }
        if (t === T.XWALK) { c.fillStyle = COL.white; c.globalAlpha = 0.95; for (let i = 0; i < 4; i++) { if (a === 0) c.fillRect(px + 7, py + 3 + i * 10, TILE - 14, 5); else c.fillRect(px + 3 + i * 10, py + 7, 5, TILE - 14); } c.globalAlpha = 1; }
        if (t === T.BRIDGE && !(inb && W.rmap[ty * W.TW + tx])) {
          c.fillStyle = COL.rail;
          if (W.tile(tx - 1, ty) === T.WATER) c.fillRect(px, py, 5, TILE); if (W.tile(tx + 1, ty) === T.WATER) c.fillRect(px + TILE - 5, py, 5, TILE);
          if (W.tile(tx, ty - 1) === T.WATER) c.fillRect(px, py, TILE, 5); if (W.tile(tx, ty + 1) === T.WATER) c.fillRect(px, py + TILE - 5, TILE, 5);
        }
        break;
      }
      case T.TARMAC: {
        c.fillStyle = COL.tarmac; c.fillRect(px, py, TILE, TILE);
        if (h % 6 === 0) { c.fillStyle = shade(COL.tarmac, 0.07); c.fillRect(px + (h >>> 5) % 20, py + (h >>> 11) % 20, 14, 9); }
        if (a === 1) {
          c.fillStyle = COL.white;
          if (W.tile(tx, ty - 1) !== T.TARMAC) c.fillRect(px, py + 3, TILE, 3);
          if (W.tile(tx, ty + 1) !== T.TARMAC && W.tile(tx, ty + 1) !== T.PLAZA) c.fillRect(px, py + TILE - 6, TILE, 3);
          if (W.tile(tx, ty - 3) === T.TARMAC && W.tile(tx, ty - 4) !== T.TARMAC && tx % 3) c.fillRect(px, py - 2, TILE, 4);
        }
        break;
      }
      case T.WALK: {
        c.fillStyle = COL.walk; c.fillRect(px, py, TILE, TILE);
        c.fillStyle = COL.seam; c.fillRect(px, py, TILE, 1); c.fillRect(px, py, 1, TILE); c.fillRect(px + 20, py, 1, TILE); c.fillRect(px, py + 20, TILE, 1);
        c.fillStyle = COL.curb;
        if (roadish(W.tile(tx - 1, ty))) c.fillRect(px, py, 3, TILE); if (roadish(W.tile(tx + 1, ty))) c.fillRect(px + TILE - 3, py, 3, TILE);
        if (roadish(W.tile(tx, ty - 1))) c.fillRect(px, py, TILE, 3); if (roadish(W.tile(tx, ty + 1))) c.fillRect(px, py + TILE - 3, TILE, 3);
        if (W.tile(tx - 1, ty) === T.WATER || W.tile(tx + 1, ty) === T.WATER) { c.fillStyle = COL.rail; c.fillRect(W.tile(tx - 1, ty) === T.WATER ? px : px + TILE - 4, py, 4, TILE); }
        break;
      }
      case T.PLAZA: {
        if (a === 2) { c.fillStyle = COL.lot; c.fillRect(px, py, TILE, TILE); }
        else if (a === 1) { c.fillStyle = COL.plaza; c.fillRect(px, py, TILE, TILE); c.fillStyle = shade(COL.plaza, (tx + ty) % 2 ? 0.08 : -0.05); c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4); }
        else { c.fillStyle = COL.alley; c.fillRect(px, py, TILE, TILE); if (h % 5 === 0) { c.fillStyle = shade(COL.alley, -0.12); c.fillRect(px + (h >>> 6) % 24, py + (h >>> 12) % 24, 9, 7); } }
        break;
      }
      case T.DOCK: {
        c.fillStyle = COL.dock; c.fillRect(px, py, TILE, TILE);
        c.fillStyle = shade(COL.dock, -0.18); for (let i = 0; i < TILE; i += 8) c.fillRect(px + i, py, 1, TILE);
        break;
      }
      case T.LEDGE: {   // wet rock: broken slabs, weed in the cracks, a shine of water on top
        c.fillStyle = shade(COL.ledge, -0.22); c.fillRect(px, py, TILE, TILE);
        for (let i = 0; i < 5; i++) {
          const hh = thash(tx * 5 + i, ty * 11 - i), sx = px + 2 + (hh % 24), sy = py + 2 + ((hh >>> 6) % 24), sw = 12 + ((hh >>> 12) % 12), sh = 10 + ((hh >>> 17) % 10);
          c.fillStyle = shade(COL.ledge, ((hh >>> 22) % 5 - 2) * 0.06); rr(c, sx, sy, Math.min(sw, px + TILE - 2 - sx), Math.min(sh, py + TILE - 2 - sy), 4); c.fill();
        }
        c.fillStyle = '#6f8a52'; c.globalAlpha = 0.55; for (let i = 0; i < 3; i++) { const hh = thash(tx * 13 + i, ty * 3 + i); c.fillRect(px + (hh % 34), py + ((hh >>> 8) % 34), 5 + (hh >>> 16) % 4, 2); }
        c.strokeStyle = '#ffffff'; c.globalAlpha = 0.35; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + 8 + (h % 10), py + 10 + (h >>> 5) % 14); c.lineTo(px + 18 + (h % 10), py + 7 + (h >>> 5) % 14); c.stroke(); c.globalAlpha = 1;
        break;
      }
      default: c.fillStyle = '#4a4560'; c.fillRect(px, py, TILE, TILE);   // the ground a building stands on
    }
  }
  const ci = cy * W.CW + cx;
  if (cx < 0 || cy < 0 || cx >= W.CW || cy >= W.CHH) return;

  // ---- country roads, drawn as curves on top of the terrain
  const roads = W.cE[ci];
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (const e of roads) {   // bridge decks with a shadow on the water
    if (!e.br) continue;
    for (const [s0, s1] of e.br) {
      const pts = spanPts(e, s0, s1), w = e.hw * 2 * TILE;
      c.strokeStyle = 'rgba(8,20,40,.28)'; c.lineWidth = w + 14; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x + 7, p.y + 12) : c.moveTo(p.x + 7, p.y + 12))); c.stroke();
      c.strokeStyle = COL.rail; c.lineWidth = w + 16; c.lineCap = 'butt'; pathPts(c, pts); c.stroke(); c.lineCap = 'round';
    }
  }
  c.lineCap = 'butt';
  const junc = [];   // junctions out of town get a round patch that joins the roads
  for (const e of roads) if (e.kind !== 'track') { e.dp = e.dp || spanPts(e, e.d0, e.d1); for (const id of [e.a, e.b]) { const n = W.nodes[id]; if (n.rural && !junc.includes(n)) junc.push(n); } } else e.dp = e.pts;
  for (const e of roads) {
    const w = e.kind === 'dirt' ? 1.4 * TILE : e.hw * 2 * TILE;
    if (e.kind === 'dirt') { c.strokeStyle = shade(COL.track, -0.18); c.lineWidth = w + 6; pathPts(c, e.dp); c.stroke(); }
    else if (e.kind !== 'track') { c.strokeStyle = COL.shoulder; c.lineWidth = w + 14; pathPts(c, e.dp); c.stroke(); }
    else { c.strokeStyle = '#c94f3f'; c.lineWidth = w + 12; c.setLineDash([26, 26]); pathPts(c, e.dp); c.stroke(); c.strokeStyle = COL.white; c.lineDashOffset = 26; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; }
  }
  for (const n of junc) { c.fillStyle = n.jd ? shade(COL.track, -0.18) : COL.shoulder; c.beginPath(); c.arc(n.x, n.y, n.jr + (n.jd ? 3 : 7), 0, TAU); c.fill(); }
  for (const e of roads) { c.strokeStyle = e.kind === 'dirt' ? COL.track : e.kind === 'track' ? COL.tarmac : COL.road; c.lineWidth = e.kind === 'dirt' ? 1.4 * TILE : e.hw * 2 * TILE; pathPts(c, e.dp); c.stroke(); }
  for (const n of junc) { c.fillStyle = n.jd ? COL.track : COL.road; c.beginPath(); c.arc(n.x, n.y, n.jr, 0, TAU); c.fill(); }
  for (const e of roads) {
    if (e.br) for (const [s0, s1] of e.br) { c.strokeStyle = COL.bridge; c.lineWidth = e.hw * 2 * TILE; c.lineCap = 'butt'; pathPts(c, spanPts(e, s0, s1)); c.stroke(); c.lineCap = 'round'; }
  }
  c.lineCap = 'butt';
  for (const e of roads) {
    const mp = edgeMarks(e), mn = e.mn;
    if (mp.length < 2) continue;
    if (e.kind === 'dirt') { c.strokeStyle = shade(COL.track, -0.12); c.lineWidth = 4; for (const off of [-11, 11]) { pathPts(c, mp, mn, off); c.stroke(); } continue; }
    if (e.kind === 'track') { c.strokeStyle = COL.white; c.lineWidth = 3; for (const off of [-e.hw * TILE + 5, e.hw * TILE - 5]) { pathPts(c, mp, mn, off); c.stroke(); } c.fillStyle = COL.white; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) c.fillRect(mp[2].x - 8 + j * 8, mp[2].y - e.hw * TILE + 4 + i * 14.4, 8, 14.4); continue; }
    c.strokeStyle = COL.mark; c.lineWidth = 2.5;
    for (const off of [-e.hw * TILE + 4, e.hw * TILE - 4]) { pathPts(c, mp, mn, off); c.stroke(); }
    c.globalAlpha = 1; c.strokeStyle = COL.yellow; c.lineWidth = 2;
    if (e.hw > 1) { for (const off of [-2.5, 2.5]) { pathPts(c, mp, mn, off); c.stroke(); } c.strokeStyle = COL.mark; c.setLineDash([16, 18]); for (const off of [-TILE, TILE]) { pathPts(c, mp, mn, off); c.stroke(); } c.setLineDash([]); c.globalAlpha = 1; }
    else { c.setLineDash([22, 16]); pathPts(c, mp, mn, 0); c.stroke(); c.setLineDash([]); }
  }
  // lane markings of the city streets
  for (const m of W.cM[ci]) {
    const A = m.a * TILE, B = m.b * TILE, C = m.c * TILE;
    c.strokeStyle = COL.yellow; c.lineWidth = 2; c.setLineDash([]);
    for (const off of [-2.5, 2.5]) { c.beginPath(); if (m.o === 'h') { c.moveTo(A, C + off); c.lineTo(B, C + off); } else { c.moveTo(C + off, A); c.lineTo(C + off, B); } c.stroke(); }
    if (m.hw === 2) {
      c.strokeStyle = COL.mark; c.setLineDash([16, 18]);
      for (const off of [-TILE, TILE]) { c.beginPath(); if (m.o === 'h') { c.moveTo(A, C + off); c.lineTo(B, C + off); } else { c.moveTo(C + off, A); c.lineTo(C + off, B); } c.stroke(); }
      c.globalAlpha = 1; c.setLineDash([]);
    }
  }
  // parking bays
  c.strokeStyle = INK; c.globalAlpha = 0.3; c.lineWidth = 2;
  for (const s of W.cS[ci]) {
    const vert = Math.abs(Math.sin(s.a)) > 0.5, hw = vert ? TILE / 2 : TILE, hh = vert ? TILE : TILE / 2;
    c.beginPath();
    if (vert) { c.moveTo(s.x - hw, s.y - hh); c.lineTo(s.x - hw, s.y + hh); c.moveTo(s.x + hw, s.y - hh); c.lineTo(s.x + hw, s.y + hh); }
    else { c.moveTo(s.x - hw, s.y - hh); c.lineTo(s.x + hw, s.y - hh); c.moveTo(s.x - hw, s.y + hh); c.lineTo(s.x + hw, s.y + hh); }
    c.stroke();
  }
  c.globalAlpha = 1;
  for (const p of W.cP[ci]) {   // fountains
    c.fillStyle = INK; c.beginPath(); c.arc(p.x, p.y, 18.5, 0, TAU); c.fill();
    c.fillStyle = '#f6ecd8'; c.beginPath(); c.arc(p.x, p.y, 17, 0, TAU); c.fill();
    c.fillStyle = '#48bcb4'; c.beginPath(); c.arc(p.x, p.y, 13, 0, TAU); c.fill();
    c.fillStyle = '#e9fbf6'; c.beginPath(); c.arc(p.x, p.y, 4, 0, TAU); c.fill();
  }
  for (const r of W.cR[ci]) {   // stunt ramps (the old lift bridge is drawn with the frame: drawOldBridge)
    if (r.bridge) continue;
    c.save(); c.translate(r.x, r.y); c.rotate(r.a);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-20, -27, 46, 60);
    const g = c.createLinearGradient(-22, 0, 22, 0); g.addColorStop(0, '#8a6c64'); g.addColorStop(1, '#f1d7ae');
    c.fillStyle = g; c.fillRect(-22, -30, 44, 60); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(-22, -30, 44, 60);
    c.strokeStyle = '#e0349a'; c.lineWidth = 4;
    for (const o of [-10, 4]) { c.beginPath(); c.moveTo(o, -20); c.lineTo(o + 10, 0); c.lineTo(o, 20); c.stroke(); }
    c.fillStyle = '#2a2740'; c.fillRect(19, -30, 3, 60);
    c.restore();
  }
  const sm = W.saltmere;
  if (sm && Math.abs(sm.x - (cx + 0.5) * CPX) < CPX / 2 + 8 * TILE && Math.abs(sm.y - (cy + 0.5) * CPX) < CPX / 2 + 8 * TILE) drawSaltGround(c, sm);
}
// The ground of Saltmere light, over its tiles: boulders round the rim with foam on the water side, a ridge of wet
// rock for the spit, a worn path from the spit to the stair, and the keepers' stair, cut into the rock and going on
// down under the sea. Drawn with +x out to sea from the middle of the islet and -y towards the tower, a tile to a
// unit, so a tile of the islet's plan (SALT_ISLE) is centred on (u, v).
function drawSaltGround(c, sm) {
  const ca = Math.cos(sm.ua), sa = Math.sin(sm.ua), f = sm.flip, tileUV = (u, v) => W.tileAt(sm.x + (ca * u - sa * v * f) * TILE, sm.y + (sa * u + ca * v * f) * TILE);
  const lx = -0.12 * ca - 0.14 * sa, ly = (0.12 * sa - 0.14 * ca) * f;   // up and to the left on the screen, where the light comes from
  c.save(); c.translate(sm.x, sm.y); c.rotate(sm.ua); c.scale(TILE, TILE * f);
  const rocks = [], spit = [];
  for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (SALT_ISLE[v + 4][u + 4] === 'R') rocks.push([u, v]);
  for (let u = -4.6 - SALT_SPIT; u <= -3.7; u += 0.42) spit.push([u, 0]);
  const blob = (u, v, r) => { const h = thash(Math.round(u * 10) + 977, Math.round(v * 10) + 313), x = u + ((h & 255) / 255 - 0.5) * 0.12, y = v + (((h >>> 8) & 255) / 255 - 0.5) * 0.12; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
  const each = (list, r) => { c.beginPath(); for (const [u, v] of list) blob(u, v, r); c.fill(); };
  // a boulder: an uneven polygon from a hash, filled, with the face that the light falls on picked out
  const stone = (x, y, r, h, col) => {
    const n = 6 + (h & 1), pts = [];
    for (let i = 0; i < n; i++) { const a = (i + ((h >>> (2 + i * 2)) & 3) * 0.17) / n * TAU, q = r * (0.8 + ((h >>> (i * 3 + 5)) & 7) / 26); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
    const path = (k, ox, oy) => { c.beginPath(); pts.forEach(([px, py], i) => { const X = x + (px - x) * k + ox, Y = y + (py - y) * k + oy; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.closePath(); };
    path(1, 0, 0); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.globalAlpha = 0.5; c.lineWidth = 0.035; c.stroke(); c.globalAlpha = 1;
    path(0.55, lx * r * 0.9, ly * r * 0.9); c.fillStyle = shade(col, 0.16); c.fill();
  };
  const stones = (list, r, col, k) => { for (const [u, v] of list) for (let j = 0; j < k; j++) { const h = thash(Math.round(u * 10) * 31 + j * 7 + 5, Math.round(v * 10) * 17 - j * 3 + 11); stone(u + ((h >>> 3) % 100 / 100 - 0.5) * (k > 1 ? 0.5 : 0.18), v + ((h >>> 11) % 100 / 100 - 0.5) * (k > 1 ? 0.5 : 0.18), r * (0.8 + (h >>> 19) % 40 / 100), h, col); } };
  // the islet's ground under the tower, which is round and does not cover its square
  c.fillStyle = COL.grass; c.fillRect(-0.5, -2.5, 2, 2);
  // foam, on the water only
  c.save(); c.beginPath(); for (let v = -6; v <= 6; v++) for (let u = -8; u <= 8; u++) if (tileUV(u, v) === T.WATER) c.rect(u - 0.5, v - 0.5, 1, 1); c.clip();
  c.fillStyle = COL.foam; c.globalAlpha = 0.85; each(rocks, 0.86); each(spit, 0.64); c.globalAlpha = 1;
  c.restore();
  // the rim: an ink edge, the stone, a lit face, kept out of the cut of the stair
  c.save(); c.beginPath(); c.rect(-12, -12, 24, 24); c.rect(3.5, -0.5, 5, 1); c.clip('evenodd');
  c.fillStyle = shade(COL.rock, -0.2); each(rocks, 0.74);
  stones(rocks, 0.56, COL.rock, 2);
  c.restore();
  // the spit: a ridge of wet rock, darker and with a shine on it
  c.fillStyle = shade(COL.ledge, -0.22); each(spit, 0.56);
  stones(spit, 0.36, COL.ledge, 1);
  c.lineCap = 'round'; c.strokeStyle = shade(COL.dirt, -0.06); c.globalAlpha = 0.75; c.lineWidth = 0.34;
  c.beginPath(); c.moveTo(-3.6, 0); c.bezierCurveTo(-2, 0.18, -0.6, 0.3, 1, 0.16); c.lineTo(3.4, 0); c.stroke(); c.globalAlpha = 1;
  const top = 3.5, wet = 4.5, end = wet + SALT_STEPS, n = 14, step = (end - top) / n;
  for (let i = 0; i < n; i++) {
    const u = top + i * step, under = u >= wet - 0.01, k = under ? (u - wet) / (end - wet) : 0;
    c.globalAlpha = under ? 0.62 * (1 - k) + 0.06 : 1;
    c.fillStyle = under ? mixHex(SALT.step, COL.deep, 0.35 + 0.4 * k) : shade(SALT.step, -0.05 * i);
    c.fillRect(u, -0.42, step + 0.01, 0.84);
    c.fillStyle = INK; c.globalAlpha *= under ? 0.5 : 0.55; c.fillRect(u + step - 0.045, -0.42, 0.045, 0.84);   // the riser of each step
  }
  c.globalAlpha = 1; c.fillStyle = shade(COL.rock, -0.45);   // the walls of the cut
  c.fillRect(top - 0.5, -0.5, wet - top + 0.5, 0.08); c.fillRect(top - 0.5, 0.42, wet - top + 0.5, 0.08);
  c.strokeStyle = COL.foam; c.globalAlpha = 0.85; c.lineWidth = 0.08; c.beginPath(); c.moveTo(wet + 0.03, -0.44); c.lineTo(wet + 0.03, 0.44); c.stroke();   // the waterline
  c.restore();
}

// ---- roofs: one cached image per building, drawn shifted for depth ---------
const roofCache = new Map();
let roofPx = 0;
function roofImage(b) {
  let r = roofCache.get(b.id);
  if (r) { r.used = G.frame; return r.cv; }
  const cv = document.createElement('canvas');
  cv.width = b.w * TILE; cv.height = b.h * TILE;
  const c = cv.getContext('2d');
  c.translate(-b.x * TILE, -b.y * TILE);
  drawRoof(c, b);
  roofCache.set(b.id, { cv, used: G.frame }); roofPx += cv.width * cv.height;
  if (roofPx > G.roofBudget) {
    const old = [...roofCache].filter(e => e[1].used < G.frame - 30).sort((p, q) => p[1].used - q[1].used);
    for (const [k, v] of old) { if (roofPx < G.roofBudget * 0.75) break; roofPx -= v.cv.width * v.cv.height; roofCache.delete(k); }
  }
  return cv;
}
const SIGN_TXT = { contact: 'JOBS', hardware: 'ARMS', garage: 'PAINT', clinic: 'CLINIC', chop: 'SALVAGE', precinct: 'POLICE', safehouse: 'HOME', modshop: 'SPEED', dealer: 'MOTORS', motel: 'MOTEL', race: 'RACE' };
function drawRoof(c, b) {
  const R = makeRng(b.sd), g = b.style === 'container' ? 3 : 0;
  const x = b.x * TILE + g, y = b.y * TILE + g, w = b.w * TILE - g * 2, h = b.h * TILE - g * 2, col = b.col;
  const frame = (ix, iy, iw, ih, cc, lw) => { c.strokeStyle = cc; c.lineWidth = lw; c.strokeRect(ix + lw / 2, iy + lw / 2, iw - lw, ih - lw); };
  const unit = () => { const ux = x + 10 + R() * Math.max(1, w - 34), uy = y + 10 + R() * Math.max(1, h - 30); c.fillStyle = '#9ba1a7'; c.fillRect(ux, uy, 14, 10); c.fillStyle = '#5a6068'; c.beginPath(); c.arc(ux + 7, uy + 5, 3.4, 0, TAU); c.fill(); };
  if (b.style === 'light' && b.brine) {   // Saltmere light's lantern room from above: the gallery rail, the glass, the iron dome
    const mx = x + w / 2, my = y + h / 2, r = w / 2;
    c.fillStyle = INK; c.beginPath(); c.arc(mx, my, r - 2.5, 0, TAU); c.fill();
    c.fillStyle = SALT.iron; c.beginPath(); c.arc(mx, my, r - 4.5, 0, TAU); c.fill();
    c.strokeStyle = shade(SALT.iron, 0.35); c.lineWidth = 1.5; c.beginPath(); c.arc(mx, my, r - 7, 0, TAU); c.stroke();
    c.fillStyle = SALT.glass; c.beginPath(); c.arc(mx, my, r - 11, 0, TAU); c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.moveTo(mx + Math.cos(a) * (r - 18), my + Math.sin(a) * (r - 18)); c.lineTo(mx + Math.cos(a) * (r - 11), my + Math.sin(a) * (r - 11)); }
    c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(mx, my, r - 17, 0, TAU); c.fill();
    c.fillStyle = SALT.dome; c.beginPath(); c.arc(mx, my, r - 18.5, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(mx - 4, my - 4, 5, 0, TAU); c.fill();
    c.fillStyle = INK; c.beginPath(); c.arc(mx, my, 2.6, 0, TAU); c.fill();
    return;
  }
  if (b.style === 'light') {   // lighthouse lantern, seen from above
    const mx = x + w / 2, my = y + h / 2;
    c.fillStyle = INK; c.beginPath(); c.arc(mx, my, w / 2 - 2.5, 0, TAU); c.fill();
    c.fillStyle = '#e2463f'; c.beginPath(); c.arc(mx, my, w / 2 - 4, 0, TAU); c.fill();
    c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(mx, my, w / 2 - 14, 0, TAU); c.fill();
    c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(mx, my, 9, 0, TAU); c.fill();
    return;
  }
  c.fillStyle = col; c.fillRect(x, y, w, h);
  switch (b.style) {
    case 'tower': {
      frame(x, y, w, h, shade(col, -0.28), 4);
      c.fillStyle = shade(col, 0.1); c.fillRect(x + 4, y + 4, w - 8, 3); c.fillRect(x + 4, y + 4, 3, h - 8);
      if (Math.min(w, h) >= 190) { const k = 26; c.fillStyle = shade(col, 0.16); c.fillRect(x + k, y + k, w - k * 2, h - k * 2); frame(x + k, y + k, w - k * 2, h - k * 2, shade(col, -0.2), 3); }
      const n = 1 + Math.floor(w * h / 26000); for (let i = 0; i < n; i++) unit();
      if (Math.min(w, h) >= 230 && R.chance(0.5)) { const hx = x + w / 2, hy = y + h / 2; c.strokeStyle = '#e8e4d6'; c.lineWidth = 3; c.beginPath(); c.arc(hx, hy, 26, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(hx - 9, hy - 12); c.lineTo(hx - 9, hy + 12); c.moveTo(hx + 9, hy - 12); c.lineTo(hx + 9, hy + 12); c.moveTo(hx - 9, hy); c.lineTo(hx + 9, hy); c.stroke(); }
      else if (R.chance(0.6)) { c.fillStyle = '#9fc4d6'; c.fillRect(x + w * 0.25, y + h * 0.3, Math.min(40, w * 0.3), Math.min(22, h * 0.2)); }
      break;
    }
    case 'house': case 'barn': {
      const horiz = w >= h;
      c.fillStyle = shade(col, 0.14); if (horiz) c.fillRect(x, y, w, h / 2); else c.fillRect(x, y, w / 2, h);
      c.fillStyle = shade(col, -0.14); if (horiz) c.fillRect(x, y + h / 2, w, h / 2); else c.fillRect(x + w / 2, y, w / 2, h);
      c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1; c.beginPath();
      if (horiz) for (let i = 6; i < h; i += 6) { c.moveTo(x, y + i); c.lineTo(x + w, y + i); } else for (let i = 6; i < w; i += 6) { c.moveTo(x + i, y); c.lineTo(x + i, y + h); }
      c.stroke();
      c.fillStyle = shade(col, -0.4); if (horiz) c.fillRect(x, y + h / 2 - 1, w, 2); else c.fillRect(x + w / 2 - 1, y, 2, h);
      if (b.style === 'house') { c.fillStyle = '#6a5a52'; c.fillRect(x + w * 0.2, y + h * 0.2, 8, 8); }
      else { c.strokeStyle = '#efe6d0'; c.lineWidth = 3; c.strokeRect(x + 5, y + 5, w - 10, h - 10); }
      frame(x, y, w, h, shade(col, -0.35), 2);
      break;
    }
    case 'warehouse': case 'hangar': {
      const horiz = w >= h;
      c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 1; c.beginPath();
      if (horiz) for (let i = 8; i < w; i += 8) { c.moveTo(x + i, y); c.lineTo(x + i, y + h); } else for (let i = 8; i < h; i += 8) { c.moveTo(x, y + i); c.lineTo(x + w, y + i); }
      c.stroke();
      c.fillStyle = shade(col, 0.18); if (horiz) c.fillRect(x, y + h / 2 - 2, w, 4); else c.fillRect(x + w / 2 - 2, y, 4, h);
      const n = Math.max(1, Math.floor((horiz ? w : h) / 110));
      c.fillStyle = '#b5d2dc';
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (horiz) { c.fillRect(x + w * t - 13, y + h * 0.25 - 5, 26, 10); c.fillRect(x + w * t - 13, y + h * 0.75 - 5, 26, 10); } else { c.fillRect(x + w * 0.25 - 5, y + h * t - 13, 10, 26); c.fillRect(x + w * 0.75 - 5, y + h * t - 13, 10, 26); } }
      frame(x, y, w, h, shade(col, -0.32), 3);
      break;
    }
    case 'container': {
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1; c.beginPath();
      for (let i = 5; i < w; i += 5) { c.moveTo(x + i, y + 2); c.lineTo(x + i, y + h - 2); }
      c.stroke(); frame(x, y, w, h, shade(col, -0.4), 2);
      break;
    }
    case 'shop': {
      frame(x, y, w, h, shade(col, -0.3), 4);
      c.fillStyle = shade(col, -0.08); c.fillRect(x + 8, y + 8, w - 16, h - 16);
      const n = 1 + Math.floor(w * h / 30000); for (let i = 0; i < n; i++) unit();
      const aw = ['#c0392b', '#1f7a6a', '#2e6fb5', '#c9832a'][b.sd % 4];
      for (let i = 0; i < (b.face % 2 ? h : w); i += 16) {
        c.fillStyle = (i / 16) % 2 ? '#efeadd' : aw;
        if (b.face === 0) c.fillRect(x + i, y, Math.min(16, w - i), 7); else if (b.face === 2) c.fillRect(x + i, y + h - 7, Math.min(16, w - i), 7);
        else if (b.face === 1) c.fillRect(x + w - 7, y + i, 7, Math.min(16, h - i)); else c.fillRect(x, y + i, 7, Math.min(16, h - i));
      }
      break;
    }
    default: {   // old town: patchwork of tiled roofs
      const horiz = w >= h, parts = Math.max(1, Math.round((horiz ? w : h) / 70));
      for (let i = 0; i < parts; i++) {
        const sc = shade(col, (R() - 0.5) * 0.3), a0 = i / parts, a1 = (i + 1) / parts;
        const rx = horiz ? x + w * a0 : x, ry = horiz ? y : y + h * a0, rw = horiz ? w * (a1 - a0) : w, rh = horiz ? h : h * (a1 - a0);
        c.fillStyle = sc; c.fillRect(rx, ry, rw, rh);
        c.fillStyle = 'rgba(255,255,255,.1)'; if (horiz) c.fillRect(rx, ry, rw / 2, rh); else c.fillRect(rx, ry, rw, rh / 2);
        c.fillStyle = 'rgba(0,0,0,.28)'; if (horiz) c.fillRect(rx + rw / 2 - 1, ry, 2, rh); else c.fillRect(rx, ry + rh / 2 - 1, rw, 2);
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
      }
      c.strokeStyle = 'rgba(0,0,0,.1)'; c.lineWidth = 1; c.beginPath();
      for (let i = 4; i < (horiz ? h : w); i += 4) { if (horiz) { c.moveTo(x, y + i); c.lineTo(x + w, y + i); } else { c.moveTo(x + i, y); c.lineTo(x + i, y + h); } }
      c.stroke();
      if (Math.min(w, h) >= 150) { c.fillStyle = '#5d7a4c'; c.fillRect(x + w / 2 - 18, y + h / 2 - 18, 36, 36); frame(x + w / 2 - 18, y + h / 2 - 18, 36, 36, 'rgba(0,0,0,.35)', 2); }
    }
  }
  frame(x, y, w, h, INK, 2);
  if (b.poi && SIGN_TXT[b.poi] && Math.min(w, h) >= 60) {   // rooftop sign
    const p = POI[b.poi], txt = SIGN_TXT[b.poi];
    c.font = '700 13px ' + FONT;
    const tw = c.measureText(txt).width + 14, sx = x + w / 2 - tw / 2, sy = y + h / 2 - 10;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(sx + 2, sy + 3, tw, 20);
    c.fillStyle = p.c; c.fillRect(sx, sy, tw, 20); c.strokeStyle = p.ink; c.lineWidth = 1; c.strokeRect(sx + 2.5, sy + 2.5, tw - 5, 15);
    c.fillStyle = p.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x + w / 2, sy + 10.5);
  }
}
const WALL = { tower: '#c6d6df', house: '#fbf0da', warehouse: '#d6c8b4', container: null, shop: '#f7e9d0', oldtown: '#f3d5ab', barn: '#c0563f', hangar: '#c5ced4', light: '#f6f0e2' };

// ---- sprites ---------------------------------------------------------------
const SPR = 3;                       // sprite supersampling
const sprCache = new Map();
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function carSprite(type, color, wreck) {
  const key = type + color + (wreck ? 'w' : '');
  let cv = sprCache.get(key);
  if (cv) return cv;
  const t = VTYPES[type], L = t.len, Wd = t.wid;
  cv = document.createElement('canvas'); cv.width = (L + 12) * SPR; cv.height = (Wd + 12) * SPR;
  const c = cv.getContext('2d'); c.scale(SPR, SPR); c.translate(L / 2 + 6, Wd / 2 + 6);
  const glass = '#1c2733', hl = L / 2, hw = Wd / 2;
  if (wreck) {
    c.fillStyle = '#211e1c'; rr(c, -hl, -hw, L, Wd, t.boat ? [3, hw, hw, 3] : 5); c.fill();
    c.fillStyle = '#3a332e'; rr(c, -hl * 0.4, -hw + 3, L * 0.5, Math.max(2, Wd - 6), 3); c.fill();
    c.fillStyle = '#0f0e0d'; c.fillRect(-hl * 0.3, -hw + 5, L * 0.3, Math.max(1, Wd - 10));
    sprCache.set(key, cv); return cv;
  }
  if (t.boat) {
    const hull = () => { c.beginPath(); c.moveTo(-hl, -hw + 2); c.lineTo(hl * 0.35, -hw); c.quadraticCurveTo(hl * 0.9, -hw * 0.6, hl, 0); c.quadraticCurveTo(hl * 0.9, hw * 0.6, hl * 0.35, hw); c.lineTo(-hl, hw - 2); c.closePath(); };
    c.fillStyle = INK; hull(); c.fill();
    c.save(); c.scale(0.9, 0.84); c.fillStyle = color; hull(); c.fill(); c.restore();
    if (type === 'jetski') { c.fillStyle = '#17181c'; rr(c, -hl * 0.6, -2.5, L * 0.5, 5, 2); c.fill(); c.fillStyle = '#e8e4d8'; c.fillRect(hl * 0.1, -4.5, 2, 9); }
    else if (type === 'skiff') { c.fillStyle = shade(color, -0.3); rr(c, -hl + 4, -hw + 3.5, L * 0.66, Wd - 7, 3); c.fill(); c.fillStyle = '#8a6a44'; c.fillRect(-hl * 0.4, -hw + 3.5, 3, Wd - 7); c.fillRect(hl * 0.1, -hw + 3.5, 3, Wd - 7); c.fillStyle = '#26282e'; c.fillRect(-hl - 1, -3, 5, 6); }
    else {
      c.fillStyle = '#e9e4d6'; rr(c, -hl + 4, -hw + 3.5, L * 0.5, Wd - 7, 3); c.fill();
      c.fillStyle = glass; c.beginPath(); c.moveTo(hl * 0.12, -hw + 3.5); c.lineTo(hl * 0.36, -hw + 5.5); c.lineTo(hl * 0.36, hw - 5.5); c.lineTo(hl * 0.12, hw - 3.5); c.closePath(); c.fill();
      c.fillStyle = '#26282e'; c.fillRect(-hl - 1, -hw + 4, 5, 4); c.fillRect(-hl - 1, hw - 8, 5, 4);
      if (type === 'pboat') { c.fillStyle = '#1f2a44'; c.fillRect(-hl + 6, -hw + 5, L * 0.3, Wd - 10); c.fillStyle = '#d8362b'; c.fillRect(-2, -5, 4, 4.5); c.fillStyle = '#2a57b0'; c.fillRect(-2, 0.5, 4, 4.5); }
      else { c.fillStyle = shade(color, -0.2); c.fillRect(-hl + 7, -1, L * 0.42, 2); }
    }
    sprCache.set(key, cv); return cv;
  }
  if (t.bike) {
    const tyre = '#17181c', bar = (x, half, col, w) => { c.strokeStyle = col; c.lineWidth = w || 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, -half); c.lineTo(x, half); c.stroke(); };
    const lamps = () => { c.fillStyle = t.ev ? '#bff3ff' : '#fff2b3'; c.fillRect(hl - 7, -1.5, 2, 3); c.fillStyle = '#d8362b'; c.fillRect(-hl + 3, -1.5, 1.6, 3); };
    if (t.pedal) {   // a bicycle: two thin wheels, one tube, a saddle and the bars
      const fat = type === 'mtb' ? 2.8 : 1.8;
      c.fillStyle = tyre; rr(c, hl - 9, -fat / 2, 9, fat, 1); c.fill(); rr(c, -hl, -fat / 2, 9, fat, 1); c.fill();
      c.strokeStyle = color; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-hl + 5, 0); c.lineTo(hl - 5, 0); c.stroke();
      c.fillStyle = '#2b2d33'; rr(c, -hl + 6, -1.9, 5.5, 3.8, 1.6); c.fill();
      bar(hl - 7, type === 'mtb' ? 6.5 : 4.5, type === 'mtb' ? '#2b2d33' : '#d5d8dd', 1.5);
      if (type === 'bicycle') { c.strokeStyle = '#d5d8dd'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(hl - 7, -4.5); c.lineTo(hl - 4.5, -4.5); c.moveTo(hl - 7, 4.5); c.lineTo(hl - 4.5, 4.5); c.stroke(); }
    } else if (type === 'scooter' || type === 'escooter') {   // small wheels, a step-through floor, a wide front shield
      c.fillStyle = tyre; rr(c, hl - 6, -1.8, 6, 3.6, 1.5); c.fill(); rr(c, -hl, -2, 6, 4, 1.5); c.fill();
      c.fillStyle = shade(color, -0.4); rr(c, -hl + 2, -hw + 0.5, L * 0.52, Wd - 1, 3.5); c.fill();
      c.fillStyle = color; rr(c, -hl + 3, -hw + 1.5, L * 0.52 - 2, Wd - 3, 3); c.fill();
      c.fillStyle = '#2b2d33'; rr(c, -hl + 5, -2.4, L * 0.3, 4.8, 2); c.fill();
      c.fillStyle = shade(color, -0.5); c.fillRect(-1, -hw + 2.5, 6, Wd - 5);
      c.fillStyle = color; rr(c, hl - 9, -hw + 0.5, 4.5, Wd - 1, 2); c.fill();
      bar(hl - 7.5, 6, '#23242b'); lamps();
      if (t.ev) { c.fillStyle = '#7fe3f5'; c.fillRect(-hl + 3.5, -hw + 2, 1.4, Wd - 4); }
    } else if (type === 'cruiser') {   // long and low: a fat rear tyre, pipes down one side, bars as wide as a door
      c.fillStyle = tyre; rr(c, hl - 10, -2.2, 10, 4.4, 2); c.fill(); rr(c, -hl, -3.4, 11, 6.8, 2.5); c.fill();
      c.fillStyle = '#c9ccd2'; c.fillRect(-hl + 2, hw - 2.2, L * 0.5, 1.6); c.fillRect(-hl + 4, hw - 4.2, L * 0.4, 1.2);
      c.fillStyle = shade(color, -0.4); rr(c, -hl + 8, -hw + 2.5, L - 20, Wd - 5, 3.5); c.fill();
      c.fillStyle = color; c.beginPath(); c.ellipse(2.5, 0, 6.5, 3.4, 0, 0, TAU); c.fill();
      c.fillStyle = '#2b2d33'; rr(c, -hl + 8, -3, 8.5, 6, 2.5); c.fill();
      bar(hl - 12, 8, '#c9ccd2', 1.7); lamps();
    } else if (type === 'dirtbike') {   // thin, tall, knobbly, with a mudguard over the front wheel and a number board
      c.fillStyle = tyre; rr(c, hl - 10, -2.2, 10, 4.4, 1.5); c.fill(); rr(c, -hl, -2.4, 10, 4.8, 1.5); c.fill();
      c.fillStyle = color; rr(c, hl - 8, -1.5, 7, 3, 1.5); c.fill();
      c.fillStyle = shade(color, -0.4); rr(c, -hl + 5, -hw + 2, L - 14, Wd - 4, 2.5); c.fill();
      c.fillStyle = color; rr(c, -hl + 5.5, -hw + 2.8, L - 17, Wd - 5.6, 2); c.fill();
      c.fillStyle = '#2b2d33'; rr(c, -hl + 5, -1.8, 9, 3.6, 1.5); c.fill();
      c.fillStyle = '#fff8ea'; c.fillRect(hl - 11.5, -2.2, 1.8, 4.4);
      bar(hl - 10, 7, '#23242b', 1.5); c.fillStyle = '#d8362b'; c.fillRect(-hl + 3, -1.2, 1.4, 2.4);
    } else {   // the sport bike
      c.fillStyle = tyre; rr(c, hl - 9, -2.4, 9, 4.8, 2); c.fill(); rr(c, -hl, -2.8, 10, 5.6, 2); c.fill();
      c.fillStyle = shade(color, -0.4); rr(c, -hl + 5, -hw + 1, L - 12, Wd - 2, 3); c.fill();
      c.fillStyle = color; rr(c, -hl + 6, -hw + 2, L - 15, Wd - 4, 2.5); c.fill();
      bar(hl - 10, 6.5, '#23242b', 2);
      c.fillStyle = '#fff2b3'; c.fillRect(hl - 8, -1.5, 2, 3); c.fillStyle = '#d8362b'; c.fillRect(-hl + 4, -1.5, 1.6, 3);
    }
    sprCache.set(key, cv); return cv;
  }
  const wheels = (x0, x1, ww) => { c.fillStyle = '#17181c'; for (const x of [x0, x1]) { rr(c, x - 5, -hw - ww, 10, ww + 3, 1.5); c.fill(); rr(c, x - 5, hw - 3, 10, ww + 3, 1.5); c.fill(); } };
  if (type === 'buggy') wheels(-hl + 8, hl - 9, 3); else if (type === 'tractor') { wheels(hl - 9, hl - 9, 1.5); c.fillStyle = '#17181c'; rr(c, -hl + 2, -hw - 3, 16, 7, 2); c.fill(); rr(c, -hl + 2, hw - 4, 16, 7, 2); c.fill(); }
  const sleek = type === 'super' || t.ev;   // electric cars have no grille to square off the nose
  c.fillStyle = INK; rr(c, -hl, -hw, L, Wd, sleek ? [t.ev ? 6 : 4, 10, 10, t.ev ? 6 : 4] : [4, 7, 7, 4]); c.fill();
  c.fillStyle = color; rr(c, -hl + 1, -hw + 1, L - 2, Wd - 2, sleek ? [t.ev ? 5.5 : 3.5, 9.5, 9.5, t.ev ? 5.5 : 3.5] : [3.5, 6.5, 6.5, 3.5]); c.fill();
  c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, -hl + 3, -hw + 2, L - 8, 3, 2); c.fill();
  const lights = () => { c.fillStyle = '#fff2b3'; c.fillRect(hl - 3, -hw + 2.5, 2.4, 4.5); c.fillRect(hl - 3, hw - 7, 2.4, 4.5); c.fillStyle = '#d8362b'; c.fillRect(-hl + 0.8, -hw + 2.5, 2, 4.5); c.fillRect(-hl + 0.8, hw - 7, 2, 4.5); };
  const cabin = (x0, x1, rear) => {
    c.fillStyle = glass; rr(c, x0, -hw + 2.6, x1 - x0, Wd - 5.2, 3); c.fill();
    c.fillStyle = shade(color, -0.14); rr(c, x0 + (rear ? 4.5 : 1), -hw + 4.2, x1 - x0 - (rear ? 10 : 6.5), Wd - 8.4, 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x1 - 4, -hw + 4.5, 1.2, Wd - 9);
  };
  if (type === 'truck') {
    c.fillStyle = '#26282e'; c.fillRect(hl * 0.36, -hw + 3, 4, Wd - 6);
    c.fillStyle = '#e4e0d4'; rr(c, -hl + 1, -hw + 0.5, L * 0.68, Wd - 1, 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 1; c.beginPath(); for (let i = -hl + 8; i < hl * 0.3; i += 8) { c.moveTo(i, -hw + 2); c.lineTo(i, hw - 2); } c.stroke();
    c.strokeStyle = shade(color, -0.2); c.lineWidth = 1.5; c.strokeRect(-hl + 2, -hw + 1.5, L * 0.68 - 2, Wd - 3);
    cabin(hl * 0.52, hl - 4, false);
  } else if (type === 'bus') {
    c.fillStyle = shade(color, 0.3); rr(c, -hl + 3, -hw + 3, L - 14, Wd - 6, 3); c.fill();
    c.fillStyle = glass; for (let i = -hl + 6; i < hl - 18; i += 11) { c.fillRect(i, -hw + 1.2, 8, 2.2); c.fillRect(i, hw - 3.4, 8, 2.2); }
    c.fillStyle = '#8f959c'; c.fillRect(-hl * 0.5, -4, 10, 8); c.fillRect(hl * 0.1, -4, 10, 8);
    c.fillStyle = glass; rr(c, hl - 10, -hw + 2.6, 6, Wd - 5.2, 2); c.fill();
  } else if (type === 'pickup') {
    c.fillStyle = shade(color, -0.5); rr(c, -hl + 3, -hw + 3, L * 0.42, Wd - 6, 2); c.fill();
    c.fillStyle = '#2b2d33'; c.fillRect(-hl + 5, -hw + 5, L * 0.42 - 4, Wd - 10);
    cabin(-hl * 0.1, hl * 0.42, true);
  } else if (type === 'van') {
    c.fillStyle = shade(color, -0.1); rr(c, -hl + 3, -hw + 3, L * 0.62, Wd - 6, 2); c.fill();
    cabin(hl * 0.18, hl * 0.62, false);
  } else if (type === 'swat') {
    c.fillStyle = shade(color, 0.12); rr(c, -hl + 3, -hw + 3, L * 0.66, Wd - 6, 2); c.fill();
    c.strokeStyle = '#e8e8ee'; c.lineWidth = 2; c.beginPath(); c.moveTo(-hl + 10, -5); c.lineTo(-hl + 22, 5); c.moveTo(-hl + 22, -5); c.lineTo(-hl + 10, 5); c.stroke();
    cabin(hl * 0.26, hl * 0.68, false);
  } else if (type === 'tractor') {
    c.fillStyle = '#26282e'; c.fillRect(hl * 0.2, -hw + 5, hl * 0.7, Wd - 10);
    c.fillStyle = shade(color, 0.15); rr(c, hl * 0.15, -hw + 6, hl * 0.78, Wd - 12, 2); c.fill();
    cabin(-hl * 0.7, hl * 0.1, true);
    c.fillStyle = '#17181c'; c.beginPath(); c.arc(hl * 0.5, -hw + 4, 2, 0, TAU); c.fill();
  } else if (type === 'buggy') {
    c.fillStyle = '#23242b'; rr(c, -hl * 0.5, -hw + 3, L * 0.5, Wd - 6, 2); c.fill();
    c.strokeStyle = '#d8d4c8'; c.lineWidth = 1.6; c.strokeRect(-hl * 0.5, -hw + 3, L * 0.5, Wd - 6); c.beginPath(); c.moveTo(-hl * 0.5, -hw + 3); c.lineTo(hl * 0.5 - 0.5, hw - 3); c.moveTo(-hl * 0.5, hw - 3); c.lineTo(hl * 0.5 - 0.5, -hw + 3); c.stroke();
    c.fillStyle = '#3a3c44'; c.fillRect(-hl + 1, -4, 5, 8);
  } else if (t.ev) {   // one sheet of dark glass from screen to tail, and a light bar where the grille would be
    const x0 = hl * (type === 'ecity' ? -0.7 : type === 'epickup' ? -0.12 : -0.62), x1 = hl * (type === 'ecity' ? 0.44 : type === 'epickup' ? 0.46 : 0.32);
    if (type === 'epickup') { c.fillStyle = shade(color, -0.5); rr(c, -hl + 3, -hw + 3, L * 0.4, Wd - 6, 2); c.fill(); c.fillStyle = shade(color, -0.28); rr(c, -hl + 4.5, -hw + 4.5, L * 0.4 - 3, Wd - 9, 1.5); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(-hl + 4.5 + i * L * 0.095, -hw + 5); c.lineTo(-hl + 4.5 + i * L * 0.095, hw - 5); } c.stroke(); }
    c.fillStyle = glass; rr(c, x0, -hw + 2.6, x1 - x0, Wd - 5.2, 4); c.fill();
    c.fillStyle = '#2c3f4f'; rr(c, x0 + 3.5, -hw + 4.4, x1 - x0 - 8, Wd - 8.8, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x1 - 4, -hw + 4.5, 1.2, Wd - 9);
    c.fillStyle = '#bff3ff'; c.fillRect(hl - 2.6, -hw + 4, 1.3, Wd - 8); c.fillStyle = '#ff5a4d'; c.fillRect(-hl + 0.9, -hw + 4, 1.2, Wd - 8);
  } else if (type === 'suv') {
    cabin(-hl * 0.66, hl * 0.3, true);
    c.strokeStyle = '#17181c'; c.lineWidth = 1.2; c.beginPath(); for (const o of [-4, 0, 4]) { c.moveTo(-hl * 0.5, o); c.lineTo(hl * 0.12, o); } c.stroke();
  } else {
    const back = type === 'sports' || type === 'muscle' ? -0.5 : type === 'super' ? -0.42 : type === 'compact' ? -0.62 : -0.56, front = type === 'sports' ? 0.2 : type === 'muscle' ? 0.12 : type === 'super' ? 0.16 : type === 'compact' ? 0.36 : 0.3;
    cabin(hl * back, hl * front, true);
    if (type === 'sports') { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(hl * 0.2, -3.2, hl * 0.72, 1.6); c.fillRect(hl * 0.2, 1.6, hl * 0.72, 1.6); c.fillStyle = '#17181c'; c.fillRect(-hl + 1.5, -hw + 1.5, 3, Wd - 3); }
    if (type === 'muscle') { c.fillStyle = '#17181c'; c.fillRect(-hl + 2, -4.5, L - 4, 3); c.fillRect(-hl + 2, 1.5, L - 4, 3); cabin(hl * back, hl * front, true); c.fillStyle = '#2b2d33'; rr(c, hl * 0.34, -3.5, 7, 7, 1.5); c.fill(); }
    if (type === 'super') { c.fillStyle = '#17181c'; c.fillRect(-hl, -hw + 1, 3.5, Wd - 2); c.fillRect(-hl * 0.42, -hw + 1.2, 6, 2.4); c.fillRect(-hl * 0.42, hw - 3.6, 6, 2.4); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(hl * 0.2, -0.8, hl * 0.7, 1.6); }
    if (type === 'taxi') {
      c.fillStyle = '#17181c'; for (let i = -hl + 5; i < hl - 6; i += 6) { c.fillRect(i, -hw + 1, 3, 2); c.fillRect(i + 3, hw - 3, 3, 2); }
      c.fillStyle = '#f7f3e4'; rr(c, -5, -3, 8, 6, 1.5); c.fill();
    }
    if (type === 'police' || type === 'pursuit') { c.fillStyle = type === 'pursuit' ? '#e8e8ee' : '#1f2a44'; rr(c, hl * 0.36, -hw + 1.5, hl * 0.58, Wd - 3, [1, 5, 5, 1]); c.fill(); rr(c, -hl + 1.5, -hw + 1.5, hl * 0.36, Wd - 3, [3, 1, 1, 3]); c.fill(); }
  }
  lights();
  sprCache.set(key, cv);
  return cv;
}
let heliCv = null;
function heliSprite() {
  if (heliCv) return heliCv;
  heliCv = document.createElement('canvas'); heliCv.width = 110 * 2; heliCv.height = 50 * 2;
  const c = heliCv.getContext('2d'); c.scale(2, 2); c.translate(62, 25);
  c.fillStyle = '#141a2c'; c.fillRect(-58, -2.5, 46, 5); c.fillRect(-60, -9, 4, 18);
  c.fillStyle = '#1f2a44'; c.beginPath(); c.ellipse(4, 0, 27, 13, 0, 0, TAU); c.fill();
  c.fillStyle = '#eceff4'; c.beginPath(); c.ellipse(2, 0, 18, 10, 0, 0, TAU); c.fill();
  c.fillStyle = '#1c2733'; c.beginPath(); c.ellipse(18, 0, 11, 9, 0, -1.2, 1.2); c.fill();
  c.strokeStyle = '#0d1120'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-10, -15); c.lineTo(20, -15); c.moveTo(-10, 15); c.lineTo(20, 15); c.stroke();
  return heliCv;
}

const glowCache = new Map();
function glowSprite(color) {
  let cv = glowCache.get(color);
  if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color); g.addColorStop(0.35, color.replace(/[\d.]+\)$/, m => (parseFloat(m) * 0.45) + ')')); g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  glowCache.set(color, cv);
  return cv;
}
// A pool of light with an even middle and a soft rim: the helicopter's searchlight on the ground.
const spotCache = new Map();
function spotSprite(color) {
  let cv = spotCache.get(color);
  if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64), a = k => color.replace(/[\d.]+\)$/, k + ')');
  g.addColorStop(0, color); g.addColorStop(0.62, a(0.86)); g.addColorStop(0.84, a(0.45)); g.addColorStop(1, a(0));
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  spotCache.set(color, cv);
  return cv;
}
let coneCv = null;
function coneSprite() {
  if (coneCv) return coneCv;
  coneCv = document.createElement('canvas'); coneCv.width = 256; coneCv.height = 200;
  const c = coneCv.getContext('2d'), g = c.createRadialGradient(0, 100, 0, 0, 100, 256);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 88); c.lineTo(256, 0); c.lineTo(256, 200); c.lineTo(0, 112); c.closePath(); c.fill();
  return coneCv;
}
// The same beam in a colour, for light that is seen in the air (Saltmere light's beams are gold, as in Brinelight).
const coneTints = new Map();
function coneTint(col) {
  let cv = coneTints.get(col);
  if (cv) return cv;
  const src = coneSprite(); cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
  const c = cv.getContext('2d'); c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height);
  coneTints.set(col, cv);
  return cv;
}
const treeCache = [];
function treeSprite(k) {
  if (treeCache[k]) return treeCache[k];
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const c = cv.getContext('2d'), R = makeRng(77 + k * 13);
  c.translate(48, 48);
  if (k === 3) {   // palm
    c.strokeStyle = INK; c.lineWidth = 2.2; c.lineJoin = 'round';
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3; c.fillStyle = i % 2 ? '#5fb37c' : '#3f9a78'; c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(26, -11, 43, 0); c.quadraticCurveTo(26, 9, 0, 4); c.closePath(); c.stroke(); c.fill(); c.restore(); }
    c.fillStyle = '#8a6548'; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill();
  } else if (k === 4 || k === 5) {   // pine: a dark star with lighter tiers
    const base = k === 4 ? '#3f8f6c' : '#3a8478';
    for (let tier = 0; tier < 3; tier++) {
      const rad = 40 - tier * 13, n = 9;
      c.fillStyle = shade(base, tier * 0.13 - 0.16); c.beginPath();
      for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + tier * 0.4, r = i % 2 ? rad * 0.62 : rad; if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); if (!tier) { c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke(); } c.fill();
    }
  } else if (k === 6) {   // scrub
    for (let i = 0; i < 5; i++) { const a = R() * TAU, r = R() * 16; c.fillStyle = shade('#a9bb72', (R() - 0.5) * 0.24); c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 16 + R() * 8, 0, TAU); c.fill(); }
  } else {
    const base = ['#5aa567', '#73b765', '#4b9a74'][k];
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 41.5, 0, TAU); c.fill();
    c.fillStyle = shade(base, -0.2); c.beginPath(); c.arc(0, 0, 39.5, 0, TAU); c.fill();
    for (let i = 0; i < 9; i++) { const a = R() * TAU, r = R() * 22; c.fillStyle = shade(base, (R() - 0.35) * 0.3); c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 13 + R() * 9, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,240,.2)'; c.beginPath(); c.arc(-10, -12, 13, 0, TAU); c.fill();
  }
  treeCache[k] = cv;
  return cv;
}

function poiIcon(c, type, x, y, s) {
  const p = POI[type];
  c.save(); c.translate(x, y);
  c.fillStyle = p.c; c.strokeStyle = p.ink; c.lineWidth = Math.max(1, s * 0.09);
  if (type === 'contact' || type === 'phone' || type === 'race' || type === 'event') { c.rotate(Math.PI / 4); rr(c, -s * 0.78, -s * 0.78, s * 1.56, s * 1.56, s * 0.2); c.fill(); rr(c, -s * 0.6, -s * 0.6, s * 1.2, s * 1.2, s * 0.12); c.stroke(); c.rotate(-Math.PI / 4); }
  else { rr(c, -s, -s, s * 2, s * 2, s * 0.3); c.fill(); rr(c, -s * 0.8, -s * 0.8, s * 1.6, s * 1.6, s * 0.18); c.stroke(); }
  c.fillStyle = p.ink; c.strokeStyle = p.ink; c.lineWidth = Math.max(1.2, s * 0.2); c.lineCap = 'round'; c.lineJoin = 'round';
  switch (type) {
    case 'contact': c.fillRect(-s * 0.1, -s * 0.5, s * 0.2, s * 0.6); c.beginPath(); c.arc(0, s * 0.38, s * 0.13, 0, TAU); c.fill(); break;
    case 'phone': c.beginPath(); c.arc(0, s * 0.2, s * 0.42, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); c.beginPath(); c.arc(0, s * 0.3, s * 0.1, 0, TAU); c.fill(); break;
    case 'race': for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) c.fillRect(-s * 0.42 + i * s * 0.28, -s * 0.42 + j * s * 0.28, s * 0.28, s * 0.28); break;
    case 'event': c.beginPath(); c.arc(0, s * 0.08, s * 0.4, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, s * 0.08); c.lineTo(s * 0.2, -s * 0.12); c.moveTo(0, -s * 0.32); c.lineTo(0, -s * 0.56); c.stroke(); break;
    case 'clinic': c.fillRect(-s * 0.15, -s * 0.55, s * 0.3, s * 1.1); c.fillRect(-s * 0.55, -s * 0.15, s * 1.1, s * 0.3); break;
    case 'hardware': c.beginPath(); c.arc(0, 0, s * 0.42, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(-s * 0.65, 0); c.lineTo(s * 0.65, 0); c.moveTo(0, -s * 0.65); c.lineTo(0, s * 0.65); c.stroke(); break;
    case 'garage': c.beginPath(); c.moveTo(0, -s * 0.55); c.quadraticCurveTo(s * 0.55, s * 0.1, 0, s * 0.5); c.quadraticCurveTo(-s * 0.55, s * 0.1, 0, -s * 0.55); c.fill(); break;
    case 'modshop': c.beginPath(); c.moveTo(s * 0.2, -s * 0.62); c.lineTo(-s * 0.36, s * 0.08); c.lineTo(0, s * 0.08); c.lineTo(-s * 0.2, s * 0.62); c.lineTo(s * 0.36, -s * 0.1); c.lineTo(0, -s * 0.1); c.closePath(); c.fill(); break;
    case 'dealer': rr(c, -s * 0.6, -s * 0.2, s * 1.2, s * 0.5, s * 0.14); c.fill(); rr(c, -s * 0.34, -s * 0.5, s * 0.68, s * 0.4, s * 0.12); c.fill(); c.beginPath(); c.arc(-s * 0.34, s * 0.34, s * 0.16, 0, TAU); c.arc(s * 0.34, s * 0.34, s * 0.16, 0, TAU); c.fill(); break;
    case 'motel': c.beginPath(); c.arc(0, 0, s * 0.5, Math.PI * 0.35, Math.PI * 1.65); c.arc(s * 0.3, 0, s * 0.42, Math.PI * 1.45, Math.PI * 0.55, true); c.closePath(); c.fill(); break;
    case 'chop': c.beginPath(); c.moveTo(-s * 0.5, -s * 0.45); c.lineTo(s * 0.5, s * 0.45); c.moveTo(s * 0.5, -s * 0.45); c.lineTo(-s * 0.5, s * 0.45); c.stroke(); break;
    case 'precinct': c.beginPath(); c.moveTo(0, -s * 0.6); c.lineTo(s * 0.5, -s * 0.3); c.lineTo(s * 0.4, s * 0.3); c.lineTo(0, s * 0.62); c.lineTo(-s * 0.4, s * 0.3); c.lineTo(-s * 0.5, -s * 0.3); c.closePath(); c.fill(); break;
    case 'safehouse': c.beginPath(); c.moveTo(0, -s * 0.6); c.lineTo(s * 0.62, -s * 0.05); c.lineTo(s * 0.42, -s * 0.05); c.lineTo(s * 0.42, s * 0.52); c.lineTo(-s * 0.42, s * 0.52); c.lineTo(-s * 0.42, -s * 0.05); c.lineTo(-s * 0.62, -s * 0.05); c.closePath(); c.fill(); break;
    default: c.fillRect(-s * 0.4, -s * 0.6, s * 0.16, s * 1.2); c.beginPath(); c.moveTo(-s * 0.24, -s * 0.6); c.lineTo(s * 0.55, -s * 0.3); c.lineTo(-s * 0.24, 0); c.closePath(); c.fill();
  }
  c.restore();
}

// ---- overview map ----------------------------------------------------------
let mapCv = null;
const MAPS = 2;   // map pixels per tile
function buildMap() {
  mapCv = document.createElement('canvas'); mapCv.width = W.TW * MAPS; mapCv.height = W.TH * MAPS;
  const c = mapCv.getContext('2d'), img = c.createImageData(mapCv.width, mapCv.height), d = img.data, hex = s => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const cols = { [T.WATER]: '#5cc4bc', [T.SAND]: '#f3e0ad', [T.GRASS]: '#bdd08c', [T.ROAD]: '#fffaf0', [T.WALK]: '#d9b6a0', [T.BLDG]: '#8a8794', [T.PLAZA]: '#eecba6', [T.PARK]: '#a2c47c', [T.XWALK]: '#fffaf0', [T.BRIDGE]: '#fffaf0', [T.DOCK]: '#bb8c5e', [T.YARD]: '#c3d691', [T.FOREST]: '#84b47c', [T.FIELD]: '#e3cd80', [T.DIRT]: '#d8ba8e', [T.ROCK]: '#a79eac', [T.TARMAC]: '#8d8a97', [T.LEDGE]: '#7f8a96' };
  const rgb = {}; for (const k in cols) rgb[k] = hex(cols[k]);
  const deep = hex('#2f9bb0');
  for (let y = 0; y < W.TH; y++) for (let x = 0; x < W.TW; x++) {
    const i = y * W.TW + x, t = W.tiles[i];
    let q = t === T.WATER && W.wdep[i] > 4 ? deep : rgb[t];
    if (t === T.BLDG) { const b = W.dmap[i]; if (b >= 0) q = hex(DTYPES[W.districts[b].type].tint); }
    for (let a = 0; a < MAPS; a++) for (let b = 0; b < MAPS; b++) { const o = ((y * MAPS + a) * mapCv.width + x * MAPS + b) * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255; }
  }
  c.putImageData(img, 0, 0);
  const k = MAPS / TILE;
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (const pass of [0, 1]) for (const e of W.edges) {
    if (!e.rural) continue;
    c.strokeStyle = pass === 0 ? 'rgba(42,39,64,.7)' : e.kind === 'highway' ? '#ffc93c' : e.kind === 'road' ? '#fffaf0' : '#d4b285';
    c.lineWidth = (e.kind === 'highway' ? 3.2 : e.kind === 'road' ? 2 : 1.2) + (pass === 0 ? 1.6 : 0);
    c.beginPath(); e.pts.forEach((p, i) => (i ? c.lineTo(p.x * k, p.y * k) : c.moveTo(p.x * k, p.y * k))); c.stroke();
  }
  for (const t of W.tracks) { c.strokeStyle = '#5b5670'; c.lineWidth = 3; c.beginPath(); t.pts.forEach((p, i) => (i ? c.lineTo(p.x * k, p.y * k) : c.moveTo(p.x * k, p.y * k))); c.stroke(); }
  fogArt = null; fogCv = null;
}

// ---- fog over the overview map (see FOG in 13-progress.js) ---------------------
// fogArt is the whole map under a wash of paper, with the coast and the country roads drawn again in thin
// ink, so the shape of the county shows through where you have not been. fogLayer() cuts it down to the
// cells still unseen: a mask of one pixel per cell, scaled up smoothly so that its edge is soft. It is
// drawn over mapCv, at the same size, by the big map and the radar.
let fogArt = null, fogCv = null, fogMask = null, fogVer = -1, fogT = 0;
function buildFogArt() {
  const w = mapCv.width, h = mapCv.height, k = MAPS / TILE, wet = i => W.tiles[i] === T.WATER || W.tiles[i] === T.BRIDGE;
  fogArt = document.createElement('canvas'); fogArt.width = w; fogArt.height = h;
  const c = fogArt.getContext('2d');
  c.drawImage(mapCv, 0, 0);
  c.fillStyle = 'rgba(247,236,215,.82)'; c.fillRect(0, 0, w, h);   // --paper-2
  c.fillStyle = 'rgba(42,39,64,.4)'; c.beginPath();
  for (let y = 1; y < W.TH - 1; y++) for (let x = 1; x < W.TW - 1; x++) { const i = y * W.TW + x; if (W.tiles[i] === T.WATER && !(wet(i - 1) && wet(i + 1) && wet(i - W.TW) && wet(i + W.TW))) c.rect(x * MAPS, y * MAPS, MAPS, MAPS); }
  c.fill();
  c.strokeStyle = 'rgba(42,39,64,.3)'; c.lineJoin = 'round'; c.lineCap = 'round';
  for (const e of W.edges) { if (!e.rural) continue; c.lineWidth = e.kind === 'highway' ? 1.6 : e.kind === 'road' ? 1 : 0.7; c.beginPath(); e.pts.forEach((p, i) => (i ? c.lineTo(p.x * k, p.y * k) : c.moveTo(p.x * k, p.y * k))); c.stroke(); }
}
// now: draw the cells cleared since the last call at once. Otherwise the fog is redrawn at most once a second.
function fogLayer(now) {
  const t = performance.now();
  if (fogCv && (fogVer === FOG.ver || (!now && t - fogT < 1000))) return fogCv;
  if (!fogArt) buildFogArt();
  // the mask has a cell of margin all round, a copy of the edge, so the blur does not thin the fog at the county's edge
  const mw = FOG.w + 2, mh = FOG.h + 2, cp = FOG_CELL * MAPS / TILE;
  fogMask = fogMask || document.createElement('canvas'); fogMask.width = mw; fogMask.height = mh;
  const mc = fogMask.getContext('2d'), img = mc.createImageData(mw, mh);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) img.data[(y * mw + x) * 4 + 3] = FOG.seen[clamp(y - 1, 0, FOG.h - 1) * FOG.w + clamp(x - 1, 0, FOG.w - 1)] ? 0 : 255;
  mc.putImageData(img, 0, 0);
  fogCv = fogCv || document.createElement('canvas'); fogCv.width = fogArt.width; fogCv.height = fogArt.height;
  const c = fogCv.getContext('2d');
  c.drawImage(fogArt, 0, 0);
  c.globalCompositeOperation = 'destination-in'; c.imageSmoothingEnabled = true; c.filter = 'blur(3px)';   // rounds off the steps of the cells, where the browser can
  c.drawImage(fogMask, -cp, -cp, mw * cp, mh * cp);
  c.globalCompositeOperation = 'source-over'; c.filter = 'none';
  fogVer = FOG.ver; fogT = t;
  return fogCv;
}
