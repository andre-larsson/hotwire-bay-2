// Headless check of the world generator: road connectivity, towns, landmarks, POIs.
//   node tools/test-world.mjs [seed ...]            checks the seeds and prints one line each
//   node tools/test-world.mjs --png out/ [seed ...]  also writes an overview image per seed
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const files = ['01-util.js', '02-terrain.js', '03-town.js', '04-roads.js', '05-world.js', '13-postcards.js'];
const src = files.map(f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');
const api = new Function(src + '\nreturn { generateWorld, findPath, routePts, nearestEdge, segDist, T, TILE, POSTCARDS, cardZones, cardSpot, inZone, cardSrc, setW: w => { W = w; } };')();
const args = process.argv.slice(2), pi = args.indexOf('--png'), pngDir = pi >= 0 ? args.splice(pi, 2)[1] : null;
const seeds = args.length ? args : ['harbor', 'alpha', '12345', 'zzz', 'brine', 'k9', 'tuesday', 'x', 'salt-rats-41', 'mainland'];
if (pngDir) mkdirSync(pngDir, { recursive: true });

function png(w, h, rgb) {
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function draw(w, file) {
  const S = 2, PW = w.TW * S, PH = w.TH * S, buf = Buffer.alloc(PW * PH * 3), T = api.T;
  const col = { [T.WATER]: [31, 111, 124], [T.SAND]: [210, 189, 134], [T.GRASS]: [108, 154, 78], [T.ROAD]: [241, 236, 223], [T.WALK]: [143, 138, 128], [T.BLDG]: [77, 80, 91], [T.PLAZA]: [138, 133, 123], [T.PARK]: [95, 146, 71], [T.XWALK]: [241, 236, 223], [T.BRIDGE]: [250, 220, 150], [T.DOCK]: [138, 106, 68], [T.YARD]: [121, 168, 88], [T.FOREST]: [52, 104, 62], [T.FIELD]: [184, 170, 84], [T.DIRT]: [176, 150, 110], [T.ROCK]: [96, 92, 96], [T.TARMAC]: [60, 62, 72], [T.LEDGE]: [120, 128, 140] };
  const px = (x, y, c) => { if (x < 0 || y < 0 || x >= PW || y >= PH) return; const i = (y * PW + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; };
  for (let y = 0; y < w.TH; y++) for (let x = 0; x < w.TW; x++) { let c = col[w.tiles[y * w.TW + x]]; if (w.tiles[y * w.TW + x] === T.WATER && w.wdep[y * w.TW + x] > 4) c = [22, 84, 104]; for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) px(x * S + a, y * S + b, c); }
  const line = (pts, c, th) => { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10); for (let k = 0; k <= n; k++) { const X = Math.round((a.x + (b.x - a.x) * k / n) / api.TILE * S), Y = Math.round((a.y + (b.y - a.y) * k / n) / api.TILE * S); for (let u = -th; u <= th; u++) for (let v = -th; v <= th; v++) px(X + u, Y + v, c); } } };
  for (const e of w.edges) if (e.rural) line(e.pts, e.kind === 'highway' ? [255, 196, 40] : e.kind === 'road' ? [255, 255, 255] : [120, 80, 40], e.kind === 'highway' ? 2 : 1);
  for (const t of w.tracks) line(t.pts, [40, 40, 50], 2);
  const dot = (x, y, c, r) => { const X = Math.round(x / api.TILE * S), Y = Math.round(y / api.TILE * S); for (let u = -r; u <= r; u++) for (let v = -r; v <= r; v++) px(X + u, Y + v, c); };
  for (const n of w.nodes) if (n.rural) dot(n.x, n.y, [255, 0, 0], 2);
  for (const r of w.ramps) dot(r.x, r.y, [255, 0, 255], 3);
  for (const t of w.tapes) dot(t.x, t.y, [0, 255, 255], 2);
  for (const m of w.moor) dot(m.x, m.y, [255, 255, 255], 1);
  for (const p of w.pois) dot(p.x, p.y, p.type === 'safehouse' ? [0, 255, 0] : p.type === 'hq' ? [255, 60, 60] : [40, 90, 255], 2);
  writeFileSync(file, png(PW, PH, buf));
}

let bad = 0;
for (const s of seeds) {
  const t0 = performance.now();
  const w = api.generateWorld(s); api.setW(w);
  const ms = (performance.now() - t0).toFixed(0), N = w.nodes, problems = [];
  const seen = new Uint8Array(N.length), st = [0]; seen[0] = 1; let c = 1;
  while (st.length) { const u = st.pop(); for (const e of N[u].adj) if (!seen[e.to]) { seen[e.to] = 1; c++; st.push(e.to); } }
  if (c !== N.length) problems.push('graph not connected ' + c + '/' + N.length);
  if (N.some(n => n.adj.length === 0)) problems.push('isolated node');
  if (w.towns.length < 5) problems.push('only ' + w.towns.length + ' settlements');
  for (const e of w.edges) { if (!(e.len > 0)) problems.push('zero-length edge ' + e.id); if (e.a === e.b) problems.push('loop edge ' + e.id); }
  for (const d of w.districts) { for (const t of ['safehouse', 'contact', 'hq', 'phone']) if (!d.pois[t]) problems.push(d.name + ' lacks ' + t); if (d.fronts.length < 20) problems.push(d.name + ' has few fronts'); }
  for (const t of ['hardware', 'garage', 'clinic', 'precinct', 'chop', 'modshop', 'dealer']) if (!w.pois.some(p => p.type === t)) problems.push('no ' + t);
  // every POI must be on ground a person can stand on, and reachable by road from home
  for (const p of w.pois) { const tl = w.tileAt(p.x, p.y); if (tl === api.T.BLDG || tl === api.T.WATER || tl === api.T.ROCK) problems.push('POI ' + p.type + ' on tile ' + tl); }
  for (const role of ['campus', 'capital', 'league', 'exchange']) {
    const matches = w.districts.filter(d => d.campaign === role);
    if (matches.length !== 1 || matches[0].id === w.starter) problems.push('campaign placement: ' + role);
  }
  const far = w.pois.filter(p => p.type === 'contact').map(p => api.routePts(w.home.x, w.home.y, p.x, p.y));
  if (far.some(r => !r)) problems.push('contact unreachable');
  // landmark events: every point of a course on ground its vehicle can use, and medal times in order
  for (const ev of w.events) {
    for (const p of ev.pts || []) { const tl = w.tileAt(p.x, p.y), wet = tl === api.T.WATER; if (ev.need === 'boat' ? !wet : wet || tl === api.T.BLDG || tl === api.T.ROCK) problems.push(ev.id + ' gate on tile ' + tl); }
    if (!(ev.par[0] > ev.par[1] && ev.par[1] > ev.par[2] && ev.par[2] > 0)) problems.push(ev.id + ' medal times ' + ev.par);
  }
  if (w.events.length < 4) problems.push('only ' + w.events.length + ' landmark events: ' + w.events.map(e => e.id));
  // the toll booth: on the road, with dry ground under the island and both arms
  const tl = w.toll;
  if (tl) {
    const ne = api.nearestEdge(tl.x, tl.y, 200);
    if (!ne || ne.d > 2) problems.push('toll booth off the road');
    for (const [a, n] of [[0, 0], [-40, 0], [40, 0], [17, tl.hw], [-17, -tl.hw]]) { const t = w.tileAt(tl.x + tl.tx * a + tl.nx * n, tl.y + tl.ty * a + tl.ny * n); if (t === api.T.WATER || t === api.T.BRIDGE) problems.push('toll booth over water'); }
  }
  // Saltmere light: people can walk from the headland to the last dry step of the stair, nothing on wheels can get
  // onto the islet, and the islet and its bell-buoy keep clear of the regatta
  const sm = w.saltmere, T = api.T;
  if (sm) {
    const site = w.sites[sm.site], tileOf = p => [Math.floor(p.x / api.TILE), Math.floor(p.y / api.TILE)], [sx, sy] = tileOf(sm.tip), [lx, ly] = tileOf(sm.lantern), [ix, iy] = tileOf(sm);
    const reach = ok => { const seen = new Set([sy * w.TW + sx]), q = [[sx, sy]]; for (let k = 0; k < q.length && q.length < 20000; k++) { const [x, y] = q[k]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, i = Y * w.TW + X; if (!seen.has(i) && Math.hypot(X - ix, Y - iy) < 30 && ok(w.tiles[i])) { seen.add(i); q.push([X, Y]); } } } return seen; };
    const feet = reach(t => t !== T.WATER && t !== T.ROCK && t !== T.BLDG), wheels = reach(t => t !== T.WATER && t !== T.ROCK && t !== T.BLDG && t !== T.LEDGE);
    if (!feet.has(ly * w.TW + lx)) problems.push('Saltmere light: no way on foot from the headland to the stair');
    if (wheels.has(ly * w.TW + lx) || wheels.has(iy * w.TW + ix)) problems.push('Saltmere light: a car can get onto the islet');
    if (site.kind !== 'lighthouse' || w.sites.findIndex(s => s.kind === 'lighthouse') === sm.site) problems.push('Saltmere light is not a second lighthouse site');
    for (const id of [sm.tower, sm.cottage]) { const b = w.buildings[id]; for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (w.tiles[y * w.TW + x] !== T.BLDG) problems.push('Saltmere light: building ' + id + ' not on its tiles'); }
    if (sm.buoy) { const [bx, by] = tileOf(sm.buoy); for (let y = by - 2; y <= by + 2; y++) for (let x = bx - 2; x <= bx + 2; x++) if (w.tiles[y * w.TW + x] !== T.WATER) problems.push('Saltmere light: the bell-buoy is not in open water'); }
    const reg = w.events.find(e => e.id === 'regatta');
    if (reg) {
      let near = 1e9;
      for (let y = site.y0; y < site.y1; y++) for (let x = site.x0; x < site.x1; x++) if (w.tiles[y * w.TW + x] !== T.WATER) for (let i = 0; i + 1 < reg.pts.length; i++) near = Math.min(near, api.segDist((x + 0.5) * api.TILE, (y + 0.5) * api.TILE, reg.pts[i].x, reg.pts[i].y, reg.pts[i + 1].x, reg.pts[i + 1].y) / api.TILE);
      if (sm.buoy) for (let i = 0; i + 1 < reg.pts.length; i++) near = Math.min(near, api.segDist(sm.buoy.x, sm.buoy.y, reg.pts[i].x, reg.pts[i].y, reg.pts[i + 1].x, reg.pts[i + 1].y) / api.TILE);
      if (near < 8) problems.push('Saltmere light is ' + near.toFixed(1) + ' tiles from the regatta');
    }
  }
  // postcards (13-postcards.js): where each is found lies inside the map, and the city has its harbour card
  api.setW(w);
  const cards = api.POSTCARDS.filter(c => { const zs = api.cardZones(c.id); for (const z of zs || []) { const x = z.r ? z.x : (z.x0 + z.x1) / 2, y = z.r ? z.y : (z.y0 + z.y1) / 2; if (!(x > 0 && y > 0 && x < w.TW * api.TILE && y < w.TH * api.TILE)) problems.push('postcard ' + c.id + ' is off the map'); } return !!zs; }).map(c => c.id);
  if (!cards.includes('harbour')) problems.push('no harbour postcard: the city has no moorings');
  // each has a photo spot inside the place, on ground a person can stand on (off the islet's rock at Saltmere), and
  // not on the ring of a shop, a contact or an event
  for (const id of cards) {
    const zs = api.cardZones(id), sp = api.cardSpot(id, zs), t = sp && w.tiles[Math.floor(sp.y / api.TILE) * w.TW + Math.floor(sp.x / api.TILE)];
    if (!sp) { problems.push('postcard ' + id + ' has no photo spot'); continue; }
    if ([api.T.BLDG, api.T.ROCK, api.T.WATER, api.T.BRIDGE].includes(t) || (id !== 'saltmere' && t === api.T.LEDGE)) problems.push('the photo spot of ' + id + ' stands on tile ' + t);
    if (!zs.some(z => api.inZone(z, sp.x, sp.y, 0))) problems.push('the photo spot of ' + id + ' is outside the place');
    if (w.pois.some(p => Math.hypot(p.x - sp.x, p.y - sp.y) < 60)) problems.push('the photo spot of ' + id + ' is on a ring');
  }
  const pt = {}; for (const p of w.pois) pt[p.type] = (pt[p.type] || 0) + 1;
  const kinds = {}; for (const e of w.edges) kinds[e.kind] = (kinds[e.kind] || 0) + 1;
  if (problems.length) bad++;
  console.log(`${problems.length ? 'BAD' : 'OK '} seed=${s} ${ms}ms cards=${cards.length} towns=${w.towns.length} districts=${w.districts.length} nodes=${N.length} edges=${JSON.stringify(kinds)} sites=${w.sites.map((x, i) => x.kind + (x.edge || (sm && i === sm.site) ? '' : '!')).join(',')} bld=${w.buildings.length} trees=${w.trees.length} spots=${w.spots.length} toll=${tl ? (tl.bay ? 'bay' : 'river') + (tl.west ? '' : '-east') : 'none'} moor=${w.moor.length} ramps=${w.ramps.length} tapes=${w.tapes.length} knock=${w.knock.length} pois=${JSON.stringify(pt)} events=${w.events.map(e => e.id + (e.pts ? ':' + (e.pts.length - 1) + '/' + e.par[2] + 's' : '')).join(',')} saltmere=${sm ? Math.floor(sm.x / api.TILE) + ',' + Math.floor(sm.y / api.TILE) + (sm.buoy ? '+buoy' : '') : 'none'} longest=${Math.round(Math.max(...far.filter(Boolean).map(r => r.len)) / 400)}s${problems.length ? '\n    ' + problems.slice(0, 8).join('; ') : ''}`);
  if (pngDir) draw(w, pngDir + '/' + s + '.png');
}
// every postcard has its picture
for (const c of api.POSTCARDS) if (!existsSync(new URL('../' + api.cardSrc(c), import.meta.url))) { bad++; console.log('BAD no picture for the postcard ' + c.id + ': ' + api.cardSrc(c)); }
process.exit(bad ? 1 : 0);
