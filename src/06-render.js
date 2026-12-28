'use strict';
// ---------------------------------------------------------------------------
// Drawing, part 1: what is cached. Ground chunks (terrain, city streets and
// the curved country roads), roof images, sprites, icons, the overview map.
// ---------------------------------------------------------------------------
// Cut paper in the Block Harbor palette: cobalt water, slate roads and ochre card at the edges.
const INK = '#1e3549';
const ROUTE = '#ffdc56';
const RAMP_INK = '#f58a53';
const FONT = 'system-ui, "Segoe UI", sans-serif';
const COL = {
  water: '#36a1d1', deep: '#18539b', wave: '#83bdef', foam: '#82c6e7', shore: '#f3d37e',
  sand: '#e9bd57', grass: '#78a44b', park: '#75a24a', yard: '#87a753', forest: '#548548', dirt: '#b88e56', rock: '#929f9d', tarmac: '#455365',
  road: '#354553', walk: '#daad5e', curb: '#9f7446', plaza: '#dfb36c', alley: '#af9568', foundation: '#6c8954',
  lot: '#bca678', dock: '#edb745', bridge: '#4a5a65', rail: '#624c36', yellow: '#edbd49', white: '#f4ecd8',
  shoulder: '#8c845d', track: '#ba985d', mark: '#bfc9c7', zebra: '#3f505c', ledge: '#63838d',
};
// Saltmere light, in the colours of Brinelight's title picture: a whitewashed tower streaked with rust, a lantern
// room and dome of dark iron, the keeper's cottage under a rust-brown roof, and Bosun, the gold of lantern light.
const SALT = { wall: '#e8ddc3', rust: '#b0703e', iron: '#30454a', dome: '#263a3f', glass: '#ffe39a', plinth: '#857e86', step: '#9a94a3', dog: '#dca54c', dogDark: '#b47f32', dogLight: '#f0c67a', buoy: '#c4552f', bronze: '#b8913f' };
const CROPS = ['#e7bf46', '#ad8bbb', '#76a34c', '#f2cd3d', '#a9ae53', '#df6f52'];   // wheat, lavender, vines, sunflowers, olives, poppies
const POI = {
  contact:   { c: ROUTE, ink: INK, label: 'Jobs' },
  phone:     { c: ROUTE, ink: INK, label: 'Payphone gig' },
  race:      { c: COL.white, ink: INK, label: 'Race meet' },
  event:     { c: COL.white, ink: INK, label: 'Landmark event' },
  hardware:  { c: '#2372a6', ink: '#fff', label: 'Hardware' },
  garage:    { c: '#2372a6', ink: '#fff', label: 'Paint & Plates' },
  modshop:   { c: '#2372a6', ink: '#fff', label: 'Speed shop' },
  dealer:    { c: '#2372a6', ink: '#fff', label: 'Car dealer' },
  clinic:    { c: '#2372a6', ink: '#fff', label: 'Clinic' },
  chop:      { c: '#2372a6', ink: '#fff', label: 'Chop shop' },
  motel:     { c: '#347249', ink: '#fff', label: 'Motel' },
  precinct:  { c: '#173a78', ink: '#fff', label: 'Precinct' },
  safehouse: { c: '#347249', ink: '#fff', label: 'Safehouse' },
  hq:        { c: '#bf4031', ink: '#fff', label: 'Gang HQ' },
  photo:     { c: COL.white, ink: '#ae3528', label: 'Photo spot' },   // a postcard still to take (13-postcards.js): not a POI of W.pois
};

function paperPoly(c, col, ...pts) {
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fillStyle = col; c.fill();
}

// One repeatable tile for the paper surface of the county.
function makePaperGrain() {
  const tile = document.createElement('canvas'), size = 379, R = makeRng(10134);
  tile.width = tile.height = size;
  const c = tile.getContext('2d'), pixels = c.createImageData(size, size), d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = d[i + 1] = d[i + 2] = R() > 0.5 ? 255 : 0;
    d[i + 3] = 3 + R() * 18;
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 1900; i++) {
    const x = R() * size, y = R() * size;
    c.strokeStyle = i % 7 ? '#fff1be3b' : '#3d393145'; c.lineWidth = 0.42 + R() * 0.75;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1 + R() * 4, y - R() * 1.9); c.stroke();
  }
  return tile;
}

const PAPER_GRAIN = { off: 0, light: 0.45, full: 1 };
let paperGrainPattern;
// The grain is part of the ground chunks (getChunk), so a new setting draws them again.
function setPaperGrain(level) {
  const was = S.grain;
  S.grain = typeof level === 'string' && Object.hasOwn(PAPER_GRAIN, level) ? level : 'full';
  const root = document.documentElement.classList; root.toggle('grain-light', S.grain === 'light'); root.toggle('grain-off', S.grain === 'off');   // the interface's paper (style.css)
  if (was !== S.grain && chunkCache.size) { clearChunks(); sprCache.clear(); treeCache.length = 0; G.warm = 3; }
}
// The grain over a cached sprite (a car, a boat, a tree), on its own pixels only, printed on it as it is on the
// ground: scale is the sprite's pixels to a pixel of the ground.
function grainOver(cv, scale) {
  const a = PAPER_GRAIN[S.grain];
  if (!a) return;
  const c = cv.getContext('2d');
  paperGrainPattern ??= c.createPattern(makePaperGrain(), 'repeat');
  c.save(); c.setTransform(scale, 0, 0, scale, 0, 0);
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = paperGrainPattern; c.fillRect(0, 0, cv.width / scale, cv.height / scale);
  c.restore();
}
// The grain over the path that was just filled, for something drawn with the frame and not from a cached sprite (the
// fountains, the street furniture, the lamps, the toll booth, the old bridge): call it straight after the fill. The
// pattern lies in the transform of the moment, so it is the ground's grain for a thing that stands in the world and
// turns with a thing drawn in a frame of its own. (dx, dy) moves the pattern and not the path: the lift of a surface
// that stands up from the ground (upAt), so that the grain stays on it as the camera moves.
function grainPath(c, dx, dy) {
  const a = PAPER_GRAIN[S.grain];
  if (!a) return;
  paperGrainPattern ??= c.createPattern(makePaperGrain(), 'repeat');
  const fs = c.fillStyle, ga = c.globalAlpha;
  c.fillStyle = paperGrainPattern; c.globalAlpha = ga * a;
  if (dx || dy) { c.translate(dx, dy); c.fill(); c.translate(-dx, -dy); } else c.fill();
  c.fillStyle = fs; c.globalAlpha = ga;
}
// Over (x, y, w, h) in world coordinates: the pattern is anchored at the origin, so the fibres line up from one
// chunk to the next and stay in place as the camera moves.
function drawPaperGrain(c, x, y, w, h) {
  const alpha = PAPER_GRAIN[S.grain];
  if (!alpha) return;
  paperGrainPattern ??= c.createPattern(makePaperGrain(), 'repeat');
  c.fillStyle = paperGrainPattern;
  c.globalAlpha = alpha;
  c.fillRect(x, y, w, h);
  c.globalAlpha = 1;
}

const chunkCache = new Map();
function clearChunks() { chunkCache.clear(); roofCache.clear(); roofPx = 0; }
// Returns the chunk image, or null when it is not drawn yet and this frame's drawing budget is spent.
function getChunk(cx, cy) {
  const key = cy * 64 + cx;
  const e = chunkCache.get(key);
  if (e) { e.used = G.frame; return e.cv; }
  if (G.chunkBudget <= 0) return null;
  G.chunkBudget--;
  const cv = document.createElement('canvas');
  cv.width = cv.height = CPX;
  const c = cv.getContext('2d');
  drawChunk(c, cx, cy);
  c.setTransform(1, 0, 0, 1, -cx * CPX, -cy * CPX); drawPaperGrain(c, cx * CPX, cy * CPX, CPX, CPX);   // the paper grain, over the ground and under everything on it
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

const WATER_PAPER = [COL.water, '#287cc2', '#1d68b1', COL.deep];
const waterBand = depth => clamp((depth - 1) >> 1, 0, WATER_PAPER.length - 1);
const WATER_SIDES = [
  [-1, 0, 0, 0, Math.PI / 2, -1], [1, 0, TILE, 0, Math.PI / 2, 1],
  [0, -1, 0, 0, 0, 1], [0, 1, 0, TILE, 0, -1],
];
function drawWaterTile(c, tx, ty, x, y, h, depth) {
  const band = waterBand(depth);
  c.fillStyle = WATER_PAPER[band]; c.fillRect(x, y, TILE, TILE);
  for (const [dx, dy, ox, oy, a, flip] of WATER_SIDES) {
    const nx = tx + dx, ny = ty + dy, t0 = W.tile(nx, ny), t = t0 === T.BRIDGE && bridgeKind(nx, ny) === 1 ? T.WATER : t0;   // round a country road's deck is water
    if (t === T.BRIDGE || t === T.DOCK) continue;
    const shore = t !== T.WATER, near = waterBand(nx < 0 || nx >= W.TW ? 9 : W.wdep[ny * W.TW + nx] || 9);
    if (!shore && near >= band) continue;
    c.save(); c.translate(x + ox, y + oy); c.rotate(a); c.scale(1, flip);
    const cut = (h >>> 20) % 4;
    if (shore) {
      paperPoly(c, '#20484651', 0, 0, TILE, 0, TILE, 8, 31, 8 + cut, 18, 12, 8, 8 + cut, 0, 8);
      paperPoly(c, t === T.ROCK || t === T.LEDGE ? '#b9bb9e' : COL.shore, 0, 0, TILE, 0, TILE, 4, 29, 3 + cut, 23, 2, 12, 4 + cut, 0, 4);
    } else {
      paperPoly(c, '#1734472b', 0, 0, TILE, 0, TILE, 5, 28, 4 + cut, 18, 6, 7, 3 + cut, 0, 5);
      paperPoly(c, WATER_PAPER[near], 0, 0, TILE, 0, TILE, 2, 27, 1 + cut, 17, 3, 7, cut, 0, 2);
    }
    c.restore();
  }
  if (depth > 1 && h % 5 === 0) {
    const u = x + 6 + (h >>> 12) % 14, v = y + 7 + (h >>> 19) % 24;
    paperPoly(c, COL.wave + '85', u - 6, v + 2, u + 1, v - 1, u + 11, v - 3, u + 20, v - 3.5, u + 15, v - 1, u + 6, v + 1);
    if (h & 1) paperPoly(c, COL.foam + '69', u + 2, v + 7, u + 9, v + 4, u + 20, v + 3, u + 18, v + 5);
  }
}

const DOCK_PAPER = [shade(COL.dock, 0.04), shade(COL.dock, 0.12), shade(COL.dock, -0.04)];
function drawChunk(c, cx, cy) {
  const x0 = cx * CH, y0 = cy * CH;
  c.translate(-x0 * TILE, -y0 * TILE);
  const roadish = t => t === T.ROAD || t === T.XWALK || t === T.BRIDGE;
  for (let ty = y0; ty < y0 + CH; ty++) for (let tx = x0; tx < x0 + CH; tx++) {
    const t = W.tile(tx, ty), h = thash(tx, ty), px = tx * TILE, py = ty * TILE, inb = tx >= 0 && ty >= 0 && tx < W.TW && ty < W.TH, a = inb ? W.auxAt(tx, ty) : 0;
    switch (t) {
      case T.WATER: {
        drawWaterTile(c, tx, ty, px, py, h, inb ? W.wdep[ty * W.TW + tx] : 9);
        break;
      }
      case T.SAND: case T.GRASS: case T.PARK: case T.YARD: case T.FOREST: case T.DIRT: {
        const base = t === T.SAND ? COL.sand : t === T.GRASS ? COL.grass : t === T.PARK ? COL.park : t === T.YARD ? COL.yard : t === T.FOREST ? COL.forest : COL.dirt;
        c.fillStyle = base; c.fillRect(px, py, TILE, TILE);
        if (h % 4 === 0 && t !== T.SAND) {
          const x = px + 5 + h % 24, y = py + 4 + (h >>> 7) % 28;
          paperPoly(c, shade(base, -0.11), x, y + 3, x + 1, y - 2, x + 3, y + 3, x + 7, y, x + 5, y + 4);
        }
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
        drawRockTile(c, tx, ty, px, py, h);
        break;
      }
      case T.ROAD: case T.XWALK: case T.BRIDGE: {
        if (t === T.BRIDGE && bridgeKind(tx, ty) === 1) { drawWaterTile(c, tx, ty, px, py, h, deckWaterDepth(tx, ty)); break; }   // the deck of a country road is drawn with the road
        c.fillStyle = t === T.BRIDGE ? COL.bridge : t === T.XWALK ? COL.zebra : COL.road; c.fillRect(px, py, TILE, TILE);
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
        if (h % 6 === 0) paperPoly(c, '#f4c985', px + 10, py + 24, px + 17, py + 23, px + 16, py + 27, px + 10, py + 27);
        c.fillStyle = COL.curb + 'a1';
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
        c.fillStyle = '#ac8436'; c.fillRect(px, py + 36, TILE, 4);
        c.fillStyle = '#f2cd7c'; c.fillRect(px, py, TILE, 2);
        for (let i = 0; i < 5; i++) { c.fillStyle = DOCK_PAPER[(h >>> (i * 3)) % 3]; c.fillRect(px + i * 8 + 1, py + 2, 7, 34); }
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
      default: c.fillStyle = COL.foundation; c.fillRect(px, py, TILE, TILE);   // the ground a building stands on
    }
  }
  const ci = cy * W.CW + cx;
  if (cx < 0 || cy < 0 || cx >= W.CW || cy >= W.CHH) return;

  // ---- country roads, drawn as curves on top of the terrain
  const roads = W.cE[ci];
  c.lineJoin = 'round'; c.lineCap = 'round';
  // bridge decks, standing over the water: the shadow, the piers and the side of the deck under each, then the railings.
  // A deck whose edge lies in the chunk above or to the left still drops its shadow into this one.
  const decks = new Set();
  for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0) for (const e of W.cE[y * W.CW + x]) if (deckSpans(e).length) decks.add(e); }
  drawDecksUnder(c, decks);
  for (const e of decks) for (const d of deckSpans(e)) for (const pts of deckRuns(d.pts)) { c.strokeStyle = COL.rail; c.lineWidth = 2 * deckWidth(e); c.lineCap = 'butt'; pathPts(c, pts); c.stroke(); c.lineCap = 'round'; }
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
    for (const d of deckSpans(e)) for (const pts of deckRuns(d.pts)) { c.strokeStyle = COL.bridge; c.lineWidth = 2 * (deckWidth(e) - DECK_RAIL); c.lineCap = 'butt'; pathPts(c, pts); c.stroke(); c.lineCap = 'round'; }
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
  for (const p of W.cP[ci]) {   // the worn paving round a fountain; the fountain stands on it, drawn with the frame (drawFountain)
    c.fillStyle = shade(COL.plaza, -0.1); c.beginPath(); c.arc(p.x, p.y, 23, 0, TAU); c.fill();
    c.fillStyle = shade(COL.plaza, -0.2); c.beginPath(); c.arc(p.x, p.y, 19.5, 0, TAU); c.fill();
  }
  for (const r of W.cR[ci]) {   // stunt ramps (the old lift bridge is drawn with the frame: drawOldBridge)
    if (r.bridge) continue;
    c.save(); c.translate(r.x, r.y); c.rotate(r.a);
    c.fillStyle = '#17384364'; c.fillRect(-20, -27, 46, 60);
    paperPoly(c, COL.white, -22, -30, 22, -29, 21, 30, -22, 29);
    paperPoly(c, COL.road, -20, -27, 19, -26, 18, 27, -20, 26);
    c.strokeStyle = RAMP_INK; c.lineWidth = 4;
    for (const o of [-10, 4]) { c.beginPath(); c.moveTo(o, -20); c.lineTo(o + 10, 0); c.lineTo(o, 20); c.stroke(); }
    c.fillStyle = COL.curb; c.fillRect(19, -29, 3, 58);
    c.restore();
  }
  drawRockShadows(c, x0, y0);   // after the roads, so that a cutting lies in the shadow of its rock
  drawTownDecksUnder(c, x0, y0);
  const sm = W.saltmere;
  if (sm && Math.abs(sm.x - (cx + 0.5) * CPX) < CPX / 2 + 8 * TILE && Math.abs(sm.y - (cy + 0.5) * CPX) < CPX / 2 + 8 * TILE) drawSaltGround(c, sm);
}
// ---- bridges with height --------------------------------------------------------
// A deck stands over the water: the water and what stands in it are lower, so they are drawn down and to the right of
// the deck (DROP, the other way from LIFT in 07-scene.js), and under it lie its shadow on the water, its piers and the
// side of the deck (the girder). All of it is baked into the ground chunks and drawn before the deck, which covers what
// lies under it. A country road's deck rises from its banks over DECK_RAMP; the user found the bridges flat.
const DECK_H = 120, DECK_TOWN_H = 70, DECK_G = 30, DECK_RAMP = 170, PIER_GAP = 150;
const DROP_X = 0.1, DROP_Y = 0.2, SUN_X = 1.4 / 6, SUN_Y = 2.2 / 6;   // the drop per px of height, and the shadow at noon (sunState, shadowAt)
const DECK_SHADOW = 'rgba(10,32,58,.34)', DECK_SIDE = '#2a3943', DECK_SIDE_LIT = '#5d6f7b', PIER = '#a59d8c', PIER_DARK = '#776f62';
// The spans of a country road's bridges as drawn, each { s0, s1, pts }: found every 20 px along the road, where the
// road or either side of it is over the water, and run 40 px onto the banks (e.br, which the toll booth's placement
// reads, is found at the corners of the road's line only and misses water that falls between two), with the normal
// and the height over the water at every point, which rises from where the middle of the road is on land.
function deckSpans(e) {
  if (e.dsp) return e.dsp;
  e.dsp = [];
  if (!e.cum || !e.rural) return e.dsp;   // a race track, or a town street
  const wetAt = (x, y) => { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), t = W.tile(tx, ty); return t === T.WATER || bridgeKind(tx, ty) === 1; };
  const lo = e.d0 || 0, hi = e.d1 == null ? e.len : e.d1, n = Math.max(2, Math.ceil(e.len / 20)), runs = [];
  const w = deckWidth(e);
  for (let i = 0; i <= n; i++) {   // where the road or either side of it is over the water (a road that meets the shore at a slant, or runs along it)
    const s = e.len * i / n, q = edgeAt(e, s), x = q.x, y = q.y, nx = -q.ty * w, ny = q.tx * w;
    if (!wetAt(x, y) && !wetAt(x + nx, y + ny) && !wetAt(x - nx, y - ny)) continue;
    const r = runs[runs.length - 1];
    if (r && s - r[1] <= 100) r[1] = s; else runs.push([s, s]);
  }
  for (const [a, b] of runs) {
    const s0 = Math.max(lo, a - 40), s1 = Math.min(hi, b + 40), m = Math.max(1, Math.ceil((s1 - s0) / 20)), pts = [];
    if (s1 - s0 < 1) continue;
    for (let i = 0; i <= m; i++) { const s = s0 + (s1 - s0) * i / m, q = edgeAt(e, s); pts.push({ x: q.x, y: q.y, s, nx: -q.ty, ny: q.tx, wet: wetAt(q.x, q.y) }); }
    for (const p of pts) { let d = Infinity; for (const q of pts) if (!q.wet) d = Math.min(d, Math.abs(q.s - p.s)); p.h = DECK_H * smooth(0, DECK_RAMP, d); }
    e.dsp.push({ s0, s1, pts });
  }
  return e.dsp;
}
// The stretches of a span that are bridge to look at: where the middle of the road is over the water. A road that
// only runs along the shore with one side over it is drawn as a road; the deck is still as wide as its railing.
function deckRuns(pts) {
  if (pts.runs) return pts.runs;
  pts.runs = [];
  let run = null;
  pts.forEach((p, i) => {
    const on = p.wet || p.h > 0.5 || (pts[i - 1] && (pts[i - 1].wet || pts[i - 1].h > 0.5)) || (pts[i + 1] && (pts[i + 1].wet || pts[i + 1].h > 0.5));
    if (on) { if (!run) pts.runs.push(run = []); run.push(p); } else run = null;
  });
  pts.runs = pts.runs.filter(r => r.length > 1);
  return pts.runs;
}
// The line of a span moved down to height h under the deck (and along the sun, for the shadow), sideways by off.
function dropPath(c, pts, hk, sun, off) {
  c.beginPath();
  pts.forEach((p, i) => { const h = Math.min(p.h, hk), x = p.x + p.nx * off + h * (DROP_X + sun * SUN_X), y = p.y + p.ny * off + h * (DROP_Y + sun * SUN_Y); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
}
function drawDecksUnder(c, decks) {
  c.lineCap = 'butt'; c.lineJoin = 'round';
  for (const e of decks) for (const d of deckSpans(e)) for (const pts of deckRuns(d.pts)) { c.strokeStyle = DECK_SHADOW; c.lineWidth = 2 * deckWidth(e); dropPath(c, pts, Infinity, 1, 0); c.stroke(); }
  for (const e of decks) {   // the piers, a column under each side of the deck, standing in a ring of foam
    const off = deckWidth(e) - 7;
    for (const { pts } of deckSpans(e)) for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      if (p.h < DECK_H * 0.75 || Math.floor(p.s / PIER_GAP) === Math.floor(pts[i - 1].s / PIER_GAP)) continue;
      for (const o of [-off, off]) {
        const x = p.x + p.nx * o, y = p.y + p.ny * o, fx = x + p.h * DROP_X, fy = y + p.h * DROP_Y, tx = x + DECK_G * DROP_X, ty = y + DECK_G * DROP_Y;
        c.fillStyle = COL.foam + 'a0'; c.beginPath(); c.ellipse(fx, fy, 10, 5.5, 0, 0, TAU); c.fill();
        c.strokeStyle = PIER; c.lineWidth = 10; c.beginPath(); c.moveTo(fx, fy); c.lineTo(tx, ty); c.stroke();
        c.strokeStyle = PIER_DARK; c.lineWidth = 4; c.beginPath(); c.moveTo(fx + 3, fy); c.lineTo(tx + 3, ty); c.stroke();
      }
    }
  }
  for (const e of decks) for (const d of deckSpans(e)) for (const pts of deckRuns(d.pts)) {   // the side of the deck, with a pale edge where it meets the railing
    c.strokeStyle = DECK_SIDE; c.lineWidth = 2 * deckWidth(e); dropPath(c, pts, DECK_G, 0, 0); c.stroke();
    c.strokeStyle = DECK_SIDE_LIT; c.lineWidth = 2 * deckWidth(e); dropPath(c, pts, 4, 0, 0); c.stroke();
  }
}
// Under a town street's bridge, which is bridge tiles from edge to edge: on each water tile below or to the right of
// it, cut to that tile, the shadow, the side and a pier every other tile.
function drawTownDecksUnder(c, x0, y0) {
  const H = DECK_TOWN_H, wet = (x, y) => W.tile(x, y) === T.WATER || bridgeKind(x, y) === 1;
  for (let ty = y0; ty < y0 + CH; ty++) for (let tx = x0; tx < x0 + CH; tx++) {
    if (!wet(tx, ty)) continue;
    const from = [[0, -1], [-1, 0], [-1, -1]].filter(([dx, dy]) => bridgeKind(tx + dx, ty + dy) === 2);
    if (!from.length) continue;
    const px = tx * TILE, py = ty * TILE;
    c.save(); c.beginPath(); c.rect(px, py, TILE, TILE); c.clip();
    const sweep = (ox, oy) => { c.beginPath(); for (const [dx, dy] of from) { const X = px + dx * TILE, Y = py + dy * TILE, X2 = X + TILE, Y2 = Y + TILE; c.moveTo(X, Y); c.lineTo(X2, Y); c.lineTo(X2 + ox, Y + oy); c.lineTo(X2 + ox, Y2 + oy); c.lineTo(X + ox, Y2 + oy); c.lineTo(X, Y2); c.closePath(); } };
    sweep(H * (DROP_X + SUN_X), H * (DROP_Y + SUN_Y)); c.fillStyle = DECK_SHADOW; c.fill();
    if (bridgeKind(tx, ty - 1) === 2 && tx % 2 === 0) {   // a pier, under the side that faces you
      const x = px + 20, fy = py + H * DROP_Y, gx = x + DECK_G * DROP_X, gy = py + DECK_G * DROP_Y, fx = x + H * DROP_X;
      c.fillStyle = COL.foam + 'a0'; c.beginPath(); c.ellipse(fx, fy, 10, 5.5, 0, 0, TAU); c.fill();
      c.strokeStyle = PIER; c.lineWidth = 10; c.lineCap = 'butt'; c.beginPath(); c.moveTo(fx, fy); c.lineTo(gx, gy); c.stroke();
      c.strokeStyle = PIER_DARK; c.lineWidth = 4; c.beginPath(); c.moveTo(fx + 3, fy); c.lineTo(gx + 3, gy); c.stroke();
    }
    sweep(DECK_G * DROP_X, DECK_G * DROP_Y); c.fillStyle = DECK_SIDE; c.fill();
    sweep(4 * DROP_X, 4 * DROP_Y); c.fillStyle = DECK_SIDE_LIT; c.fill();
    c.restore();
  }
}
// The water under a country road's deck is as deep as the water round it would make it: the depth of the nearest
// water or bank in the 5 x 5 tiles round it, plus the way to it (as the depth itself is measured, W.wdep).
function deckWaterDepth(tx, ty) {
  let d = 9;
  for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) {
    const t = W.tile(x, y), k = Math.max(Math.abs(x - tx), Math.abs(y - ty));
    if (t === T.WATER) d = Math.min(d, (W.wdep[y * W.TW + x] || 1) + k);
    else if (t !== T.BRIDGE) d = Math.min(d, k);
  }
  return Math.max(1, d);
}

// ---- rock with height --------------------------------------------------------
// A rock mass is stacked paper: a layer for each band of distance from its edge (rockBand), each lighter than the one
// under it. A layer shows its side as a dark face along its south and east edges, inside its own tiles so that it
// stands where cars stop against it, a lit rim along its north and west edges, and a hard shadow down and to the
// right on the ground or the layer under it (drawRockShadows, in the sun's ratio, as shadowAt). The user found the
// rock flat. Everything is a hash of the tile, so it is baked into the ground chunks and costs nothing per frame.
const ROCK_H = [0, 60, 90, 112];   // the height in px of each band: 1 is the edge of a rock mass, 3 its core
const ROCK_TOP = [COL.rock, shade(COL.rock, -0.1), shade(COL.rock, 0.03), shade(COL.rock, 0.13)];
const ROCK_FACET = [COL.rock, shade(COL.rock, -0.03), shade(COL.rock, 0.1), shade(COL.rock, 0.2)];
const ROCK_FACE = shade(COL.rock, -0.36), ROCK_FACE_LO = shade(COL.rock, -0.48), ROCK_SIDE = shade(COL.rock, -0.55), ROCK_RIM = shade(COL.rock, 0.34);
const ROCK_CRACK = shade(COL.rock, -0.62), ROCK_SHADOW = 'rgba(23,56,67,.32)';
let rockBands = null, rockOf = null;
function rockBand(tx, ty) {
  if (rockOf !== W) { rockOf = W; rockBands = rockBandsOf(W); }
  return tx < 0 || ty < 0 || tx >= W.TW || ty >= W.TH ? 0 : rockBands[ty * W.TW + tx];
}
// 0 off the rock (and on the rim of Saltmere light's islet, which is boulders in the shallows), 1 on rock next to
// anything else, diagonals included, and so on up to the last band.
function rockBandsOf(w) {
  const TW = w.TW, TH = w.TH, b = new Uint8Array(TW * TH), top = ROCK_H.length - 1;
  for (let i = 0; i < b.length; i++) if (w.tiles[i] === T.ROCK && !w.aux[i]) b[i] = 255;
  for (let k = 1; k < top; k++) {
    const edge = [];
    for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
      if (b[ty * TW + tx] !== 255) continue;
      let low = false;
      for (let dy = -1; dy <= 1 && !low; dy++) for (let dx = -1; dx <= 1; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= TW || y >= TH || b[y * TW + x] === k - 1) { low = true; break; } }
      if (low) edge.push(ty * TW + tx);
    }
    for (const i of edge) b[i] = k;
  }
  for (let i = 0; i < b.length; i++) if (b[i] === 255) b[i] = top;
  return b;
}
const rockJit = (x, y) => ((thash(x, y) >>> 9) % 5) - 2;   // the lip of a face is broken, the same wherever two tiles meet
function drawRockTile(c, tx, ty, px, py, h) {
  const b = rockBand(tx, ty), X1 = px + TILE, Y1 = py + TILE;
  const bN = rockBand(tx, ty - 1), bS = rockBand(tx, ty + 1), bE = rockBand(tx + 1, ty), bW = rockBand(tx - 1, ty);
  c.fillStyle = ROCK_TOP[b]; c.fillRect(px, py, TILE, TILE);
  if (h % 3 !== 1) {   // a facet of the top, so that the layer is not flat card
    const u = px + 4 + h % 14, v = py + 4 + (h >>> 5) % 14, w = 14 + (h >>> 10) % 12, d = 10 + (h >>> 14) % 10;
    paperPoly(c, ROCK_FACET[b], u, v + 3, u + w * 0.6, v, u + w, v + d * 0.4, u + w * 0.7, v + d, u + 2, v + d * 0.8);
  }
  if (h % 5 === 0) { c.strokeStyle = ROCK_FACE; c.lineWidth = 1.2; c.beginPath(); const u = px + 8 + (h >>> 6) % 20, v = py + 8 + (h >>> 11) % 18; c.moveTo(u, v); c.lineTo(u + 5, v + 4); c.lineTo(u + 7, v + 10); c.stroke(); }   // a crack
  if (b >= 2 && h % 7 === 3) { c.fillStyle = '#7f9157'; const u = px + 10 + (h >>> 4) % 18, v = py + 10 + (h >>> 9) % 18; c.beginPath(); c.arc(u, v, 2.6, 0, TAU); c.arc(u + 4, v + 1.5, 2, 0, TAU); c.arc(u + 1, v + 4, 1.8, 0, TAU); c.fill(); }   // a tuft of scrub
  // the lit rims, where the layer drops away to the north or west
  c.fillStyle = ROCK_RIM;
  if (bN < b) c.fillRect(px, py, TILE, bN ? 2 : 3);
  if (bW < b) c.fillRect(px, py, bW ? 2 : 3, TILE);
  c.fillStyle = INK + '5c';
  if (!bN) c.fillRect(px, py, TILE, 1.2);
  if (!bW) c.fillRect(px, py, 1.2, TILE);
  // the faces, where it drops away to the south or east: as tall as the drop, half as wide on the east side
  const fs = bS < b ? (ROCK_H[b] - ROCK_H[bS]) * 0.2 : 0, fe = bE < b ? (ROCK_H[b] - ROCK_H[bE]) * 0.1 : 0;
  if (fs) {
    const lip = x => Y1 - fs + rockJit(x, Y1), right = fe ? [X1 - fe, Y1 - fs] : [X1, lip(X1)];
    paperPoly(c, ROCK_FACE, px, Y1, X1, Y1, right[0], right[1], px + 27, lip(px + 27), px + 13, lip(px + 13), px, lip(px));
    if (fs > 8) {   // the foot of a tall face is darker, and it is cracked from top to bottom
      c.fillStyle = ROCK_FACE_LO; c.fillRect(px, Y1 - fs * 0.42, TILE, fs * 0.42);
      if (h & 2) { c.strokeStyle = ROCK_CRACK; c.lineWidth = 1.1; const u = px + 6 + (h >>> 3) % 26; c.beginPath(); c.moveTo(u, lip(px + 13) + 1); c.lineTo(u + 1.5, Y1 - fs * 0.5); c.lineTo(u, Y1); c.stroke(); }
    }
  }
  if (fe) {
    const lip = y => X1 - fe + rockJit(X1, y), bottom = fs ? [X1 - fe, Y1 - fs] : [lip(Y1), Y1];
    paperPoly(c, ROCK_SIDE, X1, py, X1, Y1, bottom[0], bottom[1], lip(py + 27), py + 27, lip(py + 13), py + 13, lip(py), py);
  }
}
// The shadows of the layers, each tile in the shadows of its neighbours to the north, west and north-west that stand
// higher than it, cut to the tile, after the roads of the chunk.
function drawRockShadows(c, x0, y0) {
  for (let ty = y0; ty < y0 + CH; ty++) for (let tx = x0; tx < x0 + CH; tx++) {
    const b = rockBand(tx, ty), bN = rockBand(tx, ty - 1), bW = rockBand(tx - 1, ty), bNW = rockBand(tx - 1, ty - 1);
    if (bN <= b && bW <= b && bNW <= b) continue;
    const px = tx * TILE, py = ty * TILE;
    c.save(); c.beginPath(); c.rect(px, py, TILE, TILE); c.clip(); c.beginPath();
    for (const [dx, dy, cb] of [[0, -1, bN], [-1, 0, bW], [-1, -1, bNW]]) {
      if (cb <= b) continue;
      const dh = ROCK_H[cb] - ROCK_H[b], ox = dh * 1.4 / 6, oy = dh * 2.2 / 6, X = px + dx * TILE, Y = py + dy * TILE, X2 = X + TILE, Y2 = Y + TILE;
      c.moveTo(X, Y); c.lineTo(X2, Y); c.lineTo(X2 + ox, Y + oy); c.lineTo(X2 + ox, Y2 + oy); c.lineTo(X + ox, Y2 + oy); c.lineTo(X, Y2); c.closePath();
    }
    c.fillStyle = ROCK_SHADOW; c.fill(); c.restore();
  }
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
  c.globalCompositeOperation = 'source-atop'; drawPaperGrain(c, b.x * TILE, b.y * TILE, b.w * TILE, b.h * TILE);   // the roof is paper too
  roofCache.set(b.id, { cv, used: G.frame }); roofPx += cv.width * cv.height;
  if (roofPx > G.roofBudget) {
    const old = [...roofCache].filter(e => e[1].used < G.frame - 30).sort((p, q) => p[1].used - q[1].used);
    for (const [k, v] of old) { if (roofPx < G.roofBudget * 0.75) break; roofPx -= v.cv.width * v.cv.height; roofCache.delete(k); }
  }
  return cv;
}
const SIGN_TXT = { contact: 'JOBS', hardware: 'ARMS', garage: 'PAINT', clinic: 'CLINIC', chop: 'SALVAGE', precinct: 'POLICE', safehouse: 'HOME', modshop: 'SPEED', dealer: 'MOTORS', motel: 'MOTEL', race: 'RACE' };

// Each side has a few small nicks. Use the same seed for the face and the backing.
function cutRect(c, x, y, w, h, seed) {
  const R = makeRng(seed), corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  c.beginPath(); c.moveTo(x, y);
  for (let side = 0; side < 4; side++) {
    const [x0, y0] = corners[side], [x1, y1] = corners[(side + 1) % 4], across = y0 === y1;
    const n = Math.max(2, Math.ceil((across ? w : h) / 15));
    for (let i = 1; i < n; i++) {
      const t = i / n, d = (R() - 0.5) * 4.1;
      c.lineTo(lerp(x0, x1, t) + (across ? 0 : d), lerp(y0, y1, t) + (across ? d : 0));
    }
    c.lineTo(x1, y1);
  }
  c.closePath();
}

function drawRoof(c, b) {
  const R = makeRng(b.sd), col = b.col;
  let x = b.x * TILE, y = b.y * TILE, w = b.w * TILE, h = b.h * TILE;
  const mx = x + w / 2, my = y + h / 2;
  if (b.style === 'light' && b.brine) {   // Saltmere light's lantern room from above: the gallery rail, the glass, the iron dome
    const r = w / 2;
    c.fillStyle = SALT.wall; c.beginPath(); c.arc(mx, my, r - 2.5, 0, TAU); c.fill();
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
    c.fillStyle = shade('#e54a36', -0.3); c.beginPath(); c.arc(mx + 1, my + 2, w / 2 - 2.5, 0, TAU); c.fill();
    c.fillStyle = COL.white; c.beginPath(); c.arc(mx, my, w / 2 - 2.5, 0, TAU); c.fill();
    c.fillStyle = '#e54a36'; c.beginPath(); c.arc(mx, my, w / 2 - 4, 0, TAU); c.fill();
    c.fillStyle = COL.white; c.beginPath(); c.arc(mx - 1, my - 1, w / 2 - 14, 0, TAU); c.fill();
    c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(mx, my, 9, 0, TAU); c.fill();
    return;
  }
  const angle = (b.sd % 7 - 3) * 0.006, inset = Math.max(4, Math.max(w, h) * Math.abs(angle) / 2 + 3);
  x += inset; y += inset; w -= inset * 2; h -= inset * 2;
  c.save(); c.translate(mx, my); c.rotate(angle); c.translate(-mx, -my);
  cutRect(c, x + 2.7, y + 3.4, w, h, b.sd); c.fillStyle = '#173843a3'; c.fill();
  cutRect(c, x, y, w, h, b.sd); c.fillStyle = COL.white; c.fill();
  x += 1.2; y += 0.8; w -= 3.7; h -= 3.4;
  cutRect(c, x, y, w, h, b.sd); c.fillStyle = col; c.fill();
  c.save(); c.clip();
  const frame = (ix, iy, iw, ih, cc, lw) => { c.strokeStyle = cc; c.lineWidth = lw; c.strokeRect(ix + lw / 2, iy + lw / 2, iw - lw, ih - lw); };
  const unit = () => {
    const ux = x + 10 + R() * Math.max(1, w - 34), uy = y + 10 + R() * Math.max(1, h - 30);
    c.fillStyle = '#17384364'; c.fillRect(ux + 2, uy + 2, 14, 10);
    c.fillStyle = COL.white; c.fillRect(ux, uy, 14, 10); c.fillStyle = '#7d949b'; c.fillRect(ux + 4, uy + 2, 6, 6);
  };
  const horiz = w >= h;
  switch (b.style) {
    case 'tower': {
      const k = Math.min(7, w * 0.13, h * 0.13);
      c.fillStyle = shade(col, -0.15); c.fillRect(x + k, y + k, w - k * 2, h - k * 2);
      c.fillStyle = shade(col, 0.25); c.fillRect(x + k, y + k, w - k * 2, 2);
      if (Math.min(w, h) >= 190) {
        cutRect(c, x + 28, y + 29, w - 52, h - 52, b.sd); c.fillStyle = '#17384364'; c.fill();
        cutRect(c, x + 26, y + 26, w - 52, h - 52, b.sd); c.fillStyle = shade(col, 0.19); c.fill();
      }
      const n = 1 + Math.floor(w * h / 26000); for (let i = 0; i < n; i++) unit();
      if (Math.min(w, h) >= 230 && R.chance(0.5)) { const hx = x + w / 2, hy = y + h / 2; c.strokeStyle = '#e8e4d6'; c.lineWidth = 3; c.beginPath(); c.arc(hx, hy, 26, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(hx - 9, hy - 12); c.lineTo(hx - 9, hy + 12); c.moveTo(hx + 9, hy - 12); c.lineTo(hx + 9, hy + 12); c.moveTo(hx - 9, hy); c.lineTo(hx + 9, hy); c.stroke(); }
      else if (R.chance(0.6)) { c.fillStyle = '#9fc4d6'; c.fillRect(x + w * 0.25, y + h * 0.3, Math.min(40, w * 0.3), Math.min(22, h * 0.2)); }
      break;
    }
    case 'house': case 'barn': case 'oldtown': {
      const parts = b.style === 'oldtown' ? Math.max(1, Math.round((horiz ? w : h) / 70)) : 1;
      for (let i = 0; i < parts; i++) {
        const rw = horiz ? w / parts : w, rh = horiz ? h : h / parts;
        const rx = x + (horiz ? i * rw : 0), ry = y + (horiz ? 0 : i * rh);
        const tone = i ? ROOF.oldtown[(b.sd + i * 7) % ROOF.oldtown.length] : col;
        c.fillStyle = tone; c.fillRect(rx, ry, rw, rh);
        c.fillStyle = shade(tone, -0.21);
        if (horiz) c.fillRect(rx, ry + rh / 2, rw, rh / 2 + 2); else c.fillRect(rx + rw / 2, ry, rw / 2 + 2, rh);
        c.fillStyle = shade(tone, 0.22);
        if (horiz) c.fillRect(rx, ry + rh / 2 - 1.5, rw, 1.5); else c.fillRect(rx + rw / 2 - 1.5, ry, 1.5, rh);
        if (i) { c.fillStyle = '#17384364'; c.fillRect(rx, ry, horiz ? 2 : rw, horiz ? rh : 2); }
        if (b.style !== 'barn') {
          const cx = rx + rw * 0.22, cy = ry + rh * 0.24;
          c.fillStyle = '#59463959'; c.fillRect(cx, cy, 8, 7);
          c.fillStyle = COL.white; c.fillRect(cx - 1, cy - 1, 7, 5);
        }
      }
      if (b.style === 'barn') frame(x + 4, y + 4, w - 8, h - 8, COL.white, 2);
      break;
    }
    case 'warehouse': case 'hangar': {
      c.fillStyle = shade(col, -0.16);
      if (horiz) c.fillRect(x, y + h / 2, w + 3, h / 2 + 3); else c.fillRect(x + w / 2, y, w / 2 + 3, h + 3);
      c.fillStyle = shade(col, 0.25);
      if (horiz) c.fillRect(x, y + h / 2 - 3, w, 3); else c.fillRect(x + w / 2 - 3, y, 3, h);
      const n = Math.max(1, Math.floor((horiz ? w : h) / 110));
      for (let i = 0; i < n; i++) for (const f of [0.25, 0.75]) {
        const t = (i + 0.5) / n, cx = x + w * (horiz ? t : f), cy = y + h * (horiz ? f : t);
        const u = horiz ? 13 : 5, v = horiz ? 5 : 13;
        paperPoly(c, '#17384364', cx - u + 2, cy - v + 2, cx + u + 2, cy - v + 2, cx + u + 1, cy + v + 2, cx - u + 2, cy + v + 1);
        paperPoly(c, '#b8d7e3', cx - u, cy - v, cx + u, cy - v - 1, cx + u - 1, cy + v, cx - u, cy + v - 1);
      }
      break;
    }
    case 'container': {
      c.fillStyle = shade(col, -0.18);
      if (horiz) for (let i = 6; i < h; i += 7) c.fillRect(x, y + i, w, 2);
      else for (let i = 6; i < w; i += 7) c.fillRect(x + i, y, 2, h);
      break;
    }
    case 'shop': {
      c.fillStyle = shade(col, -0.15); c.fillRect(x + 8, y + 8, w - 16, h - 16);
      const n = 1 + Math.floor(w * h / 30000); for (let i = 0; i < n; i++) unit();
      const aw = ['#c53c2b', '#277c62', '#1e5a9a', '#d99024'][b.sd % 4];
      for (let i = 0; i < (b.face % 2 ? h : w); i += 16) {
        c.fillStyle = (i / 16) % 2 ? COL.white : aw;
        if (b.face === 0) c.fillRect(x + i, y, Math.min(16, w - i), 7); else if (b.face === 2) c.fillRect(x + i, y + h - 7, Math.min(16, w - i), 7);
        else if (b.face === 1) c.fillRect(x + w - 7, y + i, 7, Math.min(16, h - i)); else c.fillRect(x, y + i, 7, Math.min(16, h - i));
      }
      break;
    }
  }
  c.restore(); c.restore();
}
// The rooftop sign of a shop, a contact or your safehouse. It is drawn every frame over the cached roof, at the
// size it is seen, so that its letters stay sharp: in the roof image they were scaled up with it and blurred.
// (cx, cy) is the middle of the roof as drawn and k its scale.
function drawSign(c, b, cx, cy, k) {
  const txt = b.poi && SIGN_TXT[b.poi], w = b.w * TILE - 12;
  if (!txt || b.style === 'light' || Math.min(w, b.h * TILE - 12) < 60) return;
  const p = POI[b.poi];
  c.save(); c.translate(cx, cy); c.scale(k, k);
  c.font = '700 13px ' + FONT;
  const tw = Math.min(w - 4, c.measureText(txt).width + 14), sx = -tw / 2, sy = -10;
  c.fillStyle = '#17384364'; c.fillRect(sx + 2, sy + 3, tw, 20);
  c.fillStyle = p.c; c.fillRect(sx, sy, tw, 20);
  c.fillStyle = p.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, sy + 10.5, tw - 8);
  c.restore();
}
const WALL = { tower: '#b7cfd8', house: COL.white, warehouse: '#d3ba8e', shop: '#f1ddb6', oldtown: '#efd09b', barn: '#be6141', hangar: '#b8cacf' };

// ---- sprites ---------------------------------------------------------------
const SPR = 3;                       // sprite supersampling
const sprCache = new Map();
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function paperBody(c, col, x, y, tail, nose) {
  paperPoly(c, col, -x + tail, -y, x - nose, -y, x, -y * 0.6, x, y * 0.6, x - nose, y, -x + tail, y, -x, y * 0.71, -x, -y * 0.71);
}
function carSprite(type, color, wreck) {
  const key = type + color + (wreck ? 'w' : '');
  let cv = sprCache.get(key);
  if (!cv) { cv = drawCarSprite(type, color, wreck, key); grainOver(cv, SPR); sprCache.set(key, cv); }
  return cv;
}
// Where a car's cabin is, in its own frame: the glass from x0 (the back) to x1 (the foot of the windscreen), hy to either
// side. The roof ends GLASS_W short of x1, so the windscreen is the strip between them (w0 to x1). The sprite is drawn from
// it and so is the damage (drawDamage in 07-scene.js), which keeps cracks on the glass and dents off it. Null: no cabin.
const GLASS_W = 4.5;
const CABINS = { pickup: [-0.1, 0.42], van: [0.18, 0.62], swat: [0.26, 0.68], tractor: [-0.7, 0.1], suv: [-0.66, 0.3], sports: [-0.5, 0.2], muscle: [-0.5, 0.12], super: [-0.42, 0.16], compact: [-0.62, 0.36], ecity: [-0.7, 0.44], epickup: [-0.12, 0.46], esedan: [-0.62, 0.32], buggy: [-0.5, 0.5] };
function cabinOf(type) {
  const t = VTYPES[type], hl = t.len / 2, k = CABINS[type] || [-0.56, 0.3];
  if (t.bike || t.boat) return null;
  const [x0, x1] = type === 'truck' ? [hl * 0.52, hl - 4] : type === 'bus' ? [hl - 10, hl - 4] : [hl * k[0], hl * k[1]];
  return { x0, x1, hy: t.wid / 2 - 2.6, w0: type === 'buggy' ? null : type === 'bus' ? x0 : x1 - GLASS_W, bed: type === 'pickup' || type === 'epickup' };   // bed: an open one behind the cabin
}
function drawCarSprite(type, color, wreck, key) {
  let cv;
  const t = VTYPES[type], L = t.len, Wd = t.wid;
  cv = document.createElement('canvas'); cv.width = (L + 12) * SPR; cv.height = (Wd + 12) * SPR;
  const c = cv.getContext('2d'); c.scale(SPR, SPR); c.translate(L / 2 + 6, Wd / 2 + 6);
  const glass = '#223f58', hl = L / 2, hw = Wd / 2;
  if (wreck) {
    c.fillStyle = '#211e1c'; rr(c, -hl, -hw, L, Wd, t.boat ? [3, hw, hw, 3] : 5); c.fill();
    c.fillStyle = '#3a332e'; rr(c, -hl * 0.4, -hw + 3, L * 0.5, Math.max(2, Wd - 6), 3); c.fill();
    c.fillStyle = '#0f0e0d'; c.fillRect(-hl * 0.3, -hw + 5, L * 0.3, Math.max(1, Wd - 10));
    sprCache.set(key, cv); return cv;
  }
  if (t.boat) {
    const hull = col => paperPoly(c, col, -hl, -hw + 2, hl * 0.32, -hw, hl * 0.75, -hw * 0.63, hl, 0, hl * 0.75, hw * 0.63, hl * 0.32, hw, -hl, hw - 2);
    hull(shade(color, -0.37));
    c.save(); c.translate(-0.2, -0.45); c.scale(0.94, 0.86); hull(color); c.restore();
    c.fillStyle = COL.white + '99'; c.fillRect(-hl * 0.87, -hw + 1.7, hl * 1.14, 0.9);
    if (type === 'jetski') { c.fillStyle = '#17181c'; rr(c, -hl * 0.6, -2.5, L * 0.5, 5, 2); c.fill(); c.fillStyle = '#e8e4d8'; c.fillRect(hl * 0.1, -4.5, 2, 9); }
    else if (type === 'skiff') { c.fillStyle = shade(color, -0.3); rr(c, -hl + 4, -hw + 3.5, L * 0.66, Wd - 7, 3); c.fill(); c.fillStyle = '#8a6a44'; c.fillRect(-hl * 0.4, -hw + 3.5, 3, Wd - 7); c.fillRect(hl * 0.1, -hw + 3.5, 3, Wd - 7); c.fillStyle = '#26282e'; c.fillRect(-hl - 1, -3, 5, 6); }
    else {
      c.fillStyle = COL.white; c.fillRect(-hl + 4, -hw + 3.5, L * 0.5, Wd - 7);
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
  const tail = t.ev ? 4.5 : 2.4, nose = sleek ? 7 : 4;
  paperBody(c, shade(color, -0.38), hl, hw, tail, nose);
  c.save(); c.translate(-0.25, -0.45);
  paperBody(c, color, hl - 1, hw - 0.85, tail, nose);
  c.restore();
  c.fillStyle = COL.white + '80'; c.fillRect(-hl + tail + 2, -hw + 1.3, L - tail - nose - 4, 1);
  const lights = () => { c.fillStyle = '#fff2b3'; c.fillRect(hl - 3, -hw + 2.5, 2.4, 4.5); c.fillRect(hl - 3, hw - 7, 2.4, 4.5); c.fillStyle = '#d8362b'; c.fillRect(-hl + 0.8, -hw + 2.5, 2, 4.5); c.fillRect(-hl + 0.8, hw - 7, 2, 4.5); };
  const cab = cabinOf(type);
  const cabin = (x0, x1, rear) => {
    paperPoly(c, glass, x0, -hw + 2.6, x1 - 1.5, -hw + 2.6, x1, hw - 2.6, x0 + 1, hw - 2.6);
    c.fillStyle = shade(color, 0.24); c.fillRect(x0 + (rear ? 4 : 1), -hw + 4.2, Math.max(1.7, x1 - x0 - (rear ? 8.5 : 5.5)), Wd - 8.4);
  };
  if (type === 'truck') {
    c.fillStyle = '#26282e'; c.fillRect(hl * 0.36, -hw + 3, 4, Wd - 6);
    c.fillStyle = '#e4e0d4'; rr(c, -hl + 1, -hw + 0.5, L * 0.68, Wd - 1, 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 1; c.beginPath(); for (let i = -hl + 8; i < hl * 0.3; i += 8) { c.moveTo(i, -hw + 2); c.lineTo(i, hw - 2); } c.stroke();
    c.strokeStyle = shade(color, -0.2); c.lineWidth = 1.5; c.strokeRect(-hl + 2, -hw + 1.5, L * 0.68 - 2, Wd - 3);
    cabin(cab.x0, cab.x1, false);
  } else if (type === 'bus') {
    c.fillStyle = shade(color, 0.3); rr(c, -hl + 3, -hw + 3, L - 14, Wd - 6, 3); c.fill();
    c.fillStyle = glass; for (let i = -hl + 6; i < hl - 18; i += 11) { c.fillRect(i, -hw + 1.2, 8, 2.2); c.fillRect(i, hw - 3.4, 8, 2.2); }
    c.fillStyle = '#8f959c'; c.fillRect(-hl * 0.5, -4, 10, 8); c.fillRect(hl * 0.1, -4, 10, 8);
    c.fillStyle = glass; rr(c, hl - 10, -hw + 2.6, 6, Wd - 5.2, 2); c.fill();
  } else if (type === 'pickup') {
    c.fillStyle = shade(color, -0.5); rr(c, -hl + 3, -hw + 3, L * 0.42, Wd - 6, 2); c.fill();
    c.fillStyle = '#2b2d33'; c.fillRect(-hl + 5, -hw + 5, L * 0.42 - 4, Wd - 10);
    cabin(cab.x0, cab.x1, true);
  } else if (type === 'van') {
    c.fillStyle = shade(color, -0.1); rr(c, -hl + 3, -hw + 3, L * 0.62, Wd - 6, 2); c.fill();
    cabin(cab.x0, cab.x1, false);
  } else if (type === 'swat') {
    c.fillStyle = shade(color, 0.12); rr(c, -hl + 3, -hw + 3, L * 0.66, Wd - 6, 2); c.fill();
    c.strokeStyle = '#e8e8ee'; c.lineWidth = 2; c.beginPath(); c.moveTo(-hl + 10, -5); c.lineTo(-hl + 22, 5); c.moveTo(-hl + 22, -5); c.lineTo(-hl + 10, 5); c.stroke();
    cabin(cab.x0, cab.x1, false);
  } else if (type === 'tractor') {
    c.fillStyle = '#26282e'; c.fillRect(hl * 0.2, -hw + 5, hl * 0.7, Wd - 10);
    c.fillStyle = shade(color, 0.15); rr(c, hl * 0.15, -hw + 6, hl * 0.78, Wd - 12, 2); c.fill();
    cabin(cab.x0, cab.x1, true);
    c.fillStyle = '#17181c'; c.beginPath(); c.arc(hl * 0.5, -hw + 4, 2, 0, TAU); c.fill();
  } else if (type === 'buggy') {
    c.fillStyle = '#23242b'; rr(c, -hl * 0.5, -hw + 3, L * 0.5, Wd - 6, 2); c.fill();
    c.strokeStyle = '#d8d4c8'; c.lineWidth = 1.6; c.strokeRect(-hl * 0.5, -hw + 3, L * 0.5, Wd - 6); c.beginPath(); c.moveTo(-hl * 0.5, -hw + 3); c.lineTo(hl * 0.5 - 0.5, hw - 3); c.moveTo(-hl * 0.5, hw - 3); c.lineTo(hl * 0.5 - 0.5, -hw + 3); c.stroke();
    c.fillStyle = '#3a3c44'; c.fillRect(-hl + 1, -4, 5, 8);
  } else if (t.ev) {   // one sheet of dark glass from screen to tail, and a light bar where the grille would be
    const { x0, x1 } = cab;
    if (type === 'epickup') { c.fillStyle = shade(color, -0.5); rr(c, -hl + 3, -hw + 3, L * 0.4, Wd - 6, 2); c.fill(); c.fillStyle = shade(color, -0.28); rr(c, -hl + 4.5, -hw + 4.5, L * 0.4 - 3, Wd - 9, 1.5); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(-hl + 4.5 + i * L * 0.095, -hw + 5); c.lineTo(-hl + 4.5 + i * L * 0.095, hw - 5); } c.stroke(); }
    c.fillStyle = glass; rr(c, x0, -hw + 2.6, x1 - x0, Wd - 5.2, 4); c.fill();
    c.fillStyle = '#2c3f4f'; rr(c, x0 + 3.5, -hw + 4.4, x1 - x0 - 8, Wd - 8.8, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x1 - 4, -hw + 4.5, 1.2, Wd - 9);
    c.fillStyle = '#bff3ff'; c.fillRect(hl - 2.6, -hw + 4, 1.3, Wd - 8); c.fillStyle = '#ff5a4d'; c.fillRect(-hl + 0.9, -hw + 4, 1.2, Wd - 8);
  } else if (type === 'suv') {
    cabin(cab.x0, cab.x1, true);
    c.strokeStyle = '#17181c'; c.lineWidth = 1.2; c.beginPath(); for (const o of [-4, 0, 4]) { c.moveTo(-hl * 0.5, o); c.lineTo(hl * 0.12, o); } c.stroke();
  } else {
    cabin(cab.x0, cab.x1, true);
    if (type === 'sports') { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(hl * 0.2, -3.2, hl * 0.72, 1.6); c.fillRect(hl * 0.2, 1.6, hl * 0.72, 1.6); c.fillStyle = '#17181c'; c.fillRect(-hl + 1.5, -hw + 1.5, 3, Wd - 3); }
    if (type === 'muscle') { c.fillStyle = '#17181c'; c.fillRect(-hl + 2, -4.5, L - 4, 3); c.fillRect(-hl + 2, 1.5, L - 4, 3); cabin(cab.x0, cab.x1, true); c.fillStyle = '#2b2d33'; rr(c, hl * 0.34, -3.5, 7, 7, 1.5); c.fill(); }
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
  paperPoly(c, INK, -23, -5, -12, -12, 12, -13, 24, -10, 31, -3, 29, 6, 19, 12, -9, 11, -22, 6);
  paperPoly(c, COL.white, -14, -5, -7, -9, 11, -10, 17, -8, 19, 6, 11, 8, -8, 8, -15, 4);
  paperPoly(c, '#31608b', 14, -9, 23, -8, 28, -3, 26, 4, 17, 7);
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
const treeCache = [], LEAF_PAPER = ['#33954c', '#48a045', '#31885b', '#299345', '#2b7c58', '#297b54', '#599d4a'];
function treeSprite(k) {
  if (treeCache[k]) return treeCache[k];
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const c = cv.getContext('2d'), R = makeRng(12043 + k * 373), col = LEAF_PAPER[k] || LEAF_PAPER[0], r = k === 6 ? 26 : 40;
  const palm = k === 3, pine = k === 4 || k === 5;
  const points = Array.from({ length: 14 }, (_, i) => {
    const a = i / 14 * TAU, notch = i % 2 ? palm ? 0.46 : pine ? 0.65 : 1 : 1, d = r * notch * R.range(0.72, 1);
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
  const layer = (fill, s, x, y) => paperPoly(c, fill, ...points.flatMap(([px, py]) => [x + px * s, y + py * s]));
  c.translate(48, 48);
  layer('#31544785', 1, 4, 6);
  layer(shade(col, -0.13), 1, 0, 0);
  layer(shade(col, 0.21), 0.91, -1.8, -2);
  if (pine) {
    c.rotate(0.32); layer(col, 0.73, -2, -2);
    c.rotate(-0.69); layer(shade(col, 0.14), 0.48, -3, -4);
  } else if (palm) {
    for (let i = 0; i < points.length; i += 2) {
      const [x, y] = points[i];
      paperPoly(c, shade(col, i % 4 ? -0.14 : 0.04), -y * 0.1, x * 0.1, x * 0.6 - y * 0.13, y * 0.6 + x * 0.13, x * 0.93, y * 0.93, x * 0.48 + y * 0.05, y * 0.48 - x * 0.05);
    }
    c.fillStyle = '#aa8352'; c.fillRect(-3, -3, 6, 6);
  } else {
    paperPoly(c, col, ...points.flatMap(([x, y], i) => [x * (i % 3 ? 0.72 : 0.52) - 2.3, y * 0.71 - 2]));
    if (k !== 6) paperPoly(c, '#dfd48968', -r * 0.42, r * 0.28, -r * 0.17, r * 0.11, -r * 0.1, -r * 0.4, r * 0.02, r * 0.04, r * 0.34, -r * 0.24, r * 0.11, r * 0.09, -r * 0.33, r * 0.29);
  }
  grainOver(cv, 2);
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
    case 'photo': rr(c, -s * 0.64, -s * 0.3, s * 1.28, s * 0.84, s * 0.14); c.fill(); c.fillRect(-s * 0.5, -s * 0.5, s * 0.34, s * 0.24);   // an instant camera: the body, the flash, the lens
      c.fillStyle = p.c; c.beginPath(); c.arc(s * 0.06, s * 0.12, s * 0.28, 0, TAU); c.fill(); c.fillStyle = p.ink; c.beginPath(); c.arc(s * 0.06, s * 0.12, s * 0.13, 0, TAU); c.fill(); break;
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
  const cols = {
    [T.WATER]: COL.water, [T.SAND]: COL.sand, [T.GRASS]: COL.grass, [T.ROAD]: '#455469', [T.WALK]: COL.walk, [T.BLDG]: '#d3ba7d',
    [T.PLAZA]: COL.plaza, [T.PARK]: COL.park, [T.XWALK]: '#455469', [T.BRIDGE]: '#455469', [T.DOCK]: COL.dock, [T.YARD]: COL.yard,
    [T.FOREST]: COL.forest, [T.FIELD]: CROPS[0], [T.DIRT]: COL.dirt, [T.ROCK]: COL.rock, [T.TARMAC]: COL.tarmac, [T.LEDGE]: COL.ledge,
  };
  const rgb = {}; for (const k in cols) rgb[k] = hex(cols[k]);
  const water = WATER_PAPER.map(hex), districtRgb = W.districts.map(d => hex(DTYPES[d.type].tint));
  for (let y = 0; y < W.TH; y++) for (let x = 0; x < W.TW; x++) {
    const i = y * W.TW + x, t = W.tiles[i];
    let q = t === T.WATER ? water[waterBand(W.wdep[i])] : t === T.BRIDGE && bridgeKind(x, y) === 1 ? water[waterBand(deckWaterDepth(x, y))] : rgb[t];   // a country road's bridge is its line, drawn below
    if (t === T.BLDG && W.dmap[i] >= 0) q = districtRgb[W.dmap[i]];
    for (let a = 0; a < MAPS; a++) for (let b = 0; b < MAPS; b++) { const o = ((y * MAPS + a) * mapCv.width + x * MAPS + b) * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255; }
  }
  c.putImageData(img, 0, 0);
  const k = MAPS / TILE;
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (const pass of [0, 1]) for (const e of W.edges) {
    if (!e.rural) continue;
    c.strokeStyle = pass === 0 ? e.kind === 'highway' ? COL.shoulder : INK + '68' : e.kind === 'dirt' ? COL.track : cols[T.ROAD];
    c.lineWidth = (e.kind === 'highway' ? 3.2 : e.kind === 'road' ? 2 : 1.2) + (pass === 0 ? 1.6 : 0);
    c.beginPath(); e.pts.forEach((p, i) => (i ? c.lineTo(p.x * k, p.y * k) : c.moveTo(p.x * k, p.y * k))); c.stroke();
  }
  for (const t of W.tracks) { c.strokeStyle = COL.tarmac; c.lineWidth = 3; c.beginPath(); t.pts.forEach((p, i) => (i ? c.lineTo(p.x * k, p.y * k) : c.moveTo(p.x * k, p.y * k))); c.stroke(); }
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
  c.fillStyle = '#e6f4f7ca'; c.fillRect(0, 0, w, h);   // a wash of the HUD's paper
  c.fillStyle = INK + '58'; c.beginPath();
  for (let y = 1; y < W.TH - 1; y++) for (let x = 1; x < W.TW - 1; x++) { const i = y * W.TW + x; if (W.tiles[i] === T.WATER && !(wet(i - 1) && wet(i + 1) && wet(i - W.TW) && wet(i + W.TW))) c.rect(x * MAPS, y * MAPS, MAPS, MAPS); }
  c.fill();
  c.strokeStyle = INK + '4d'; c.lineJoin = 'round'; c.lineCap = 'round';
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
