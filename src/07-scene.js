'use strict';
// ---------------------------------------------------------------------------
// Drawing, part 2: the frame. Ground, sun shadows, people, vehicles, trees,
// buildings with depth, the helicopter, labels, lights and the night.
// ---------------------------------------------------------------------------
let cv, ctx, lightCv, lightCtx;
const _blds = [], _walls = [];
function sunState() {
  const h = (G.clock / 60) % 24;
  const night = 1 - smooth(5.2, 7.2, h) * (1 - smooth(18.6, 20.8, h));
  const ph = clamp((h - 6) / 13, 0, 1), th = Math.PI + ph * Math.PI, len = 0.3 + 1.3 * Math.pow(Math.abs(Math.cos(ph * Math.PI)), 1.5);
  return { night, sx: Math.cos(th) * len * 8, sy: Math.sin(th) * len * 8 - 2, h };
}
const isCop = v => v.type === 'police' || v.type === 'swat' || v.type === 'pursuit' || v.type === 'pboat';

function wallCols(b) { const base = WALL[b.style] || b.col; return [shade(base, -0.34), shade(base, -0.16), shade(base, -0.42), shade(base, -0.06)]; }
// A building is its footprint on the ground and its roof, which is the footprint scaled away from the camera.
function drawBuilding(c, b, camx, camy, z) {
  const X = b.x * TILE, Y = b.y * TILE, X2 = X + b.w * TILE, Y2 = Y + b.h * TILE, k = b.style === 'container' ? 0 : Math.min(0.2, b.ht * 0.013) * G.depthK;
  if (b.style === 'light') {
    const gx = (X + X2) / 2, gy = (Y + Y2) / 2, tx = gx + (gx - camx) * 0.2 * G.depthK, ty = gy + (gy - camy) * 0.2 * G.depthK, dx = tx - gx, dy = ty - gy, l = Math.hypot(dx, dy);
    c.fillStyle = '#8f8a80'; c.beginPath(); c.arc(gx, gy, 38, 0, TAU); c.fill();
    if (l > 2) {
      const nx = -dy / l, ny = dx / l, seg = (t0, t1, col) => { const w0 = lerp(33, 24, t0), w1 = lerp(33, 24, t1); c.fillStyle = col; c.beginPath(); c.moveTo(gx + dx * t0 + nx * w0, gy + dy * t0 + ny * w0); c.lineTo(gx + dx * t1 + nx * w1, gy + dy * t1 + ny * w1); c.lineTo(gx + dx * t1 - nx * w1, gy + dy * t1 - ny * w1); c.lineTo(gx + dx * t0 - nx * w0, gy + dy * t0 - ny * w0); c.closePath(); c.fill(); };
      seg(0, 1, '#ece8dc'); seg(0.2, 0.4, '#c4372c'); seg(0.6, 0.8, '#c4372c');
    }
    c.drawImage(roofImage(b), tx - 30, ty - 30, 60, 60);
    return;
  }
  if (k < 0.004) { c.drawImage(roofImage(b), X, Y); return; }
  const rx = X + (X - camx) * k, ry = Y + (Y - camy) * k, rx2 = X2 + (X2 - camx) * k, ry2 = Y2 + (Y2 - camy) * k, wc = b.wc || (b.wc = wallCols(b));
  const lit = b.style === 'tower' || b.style === 'shop' || b.style === 'oldtown' || b.style === 'house';
  const quad = (ax, ay, bx, by, qx, qy, dx, dy, col) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(qx, qy); c.lineTo(dx, dy); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();
    if (b.ht >= 3 && (Math.abs(dx - ax) + Math.abs(dy - ay)) * z > 9) {
      c.strokeStyle = 'rgba(42,39,64,.22)'; c.lineWidth = 1.3; c.beginPath();
      for (let i = 1; i < b.ht; i++) { const t = i / b.ht; c.moveTo(lerp(ax, dx, t), lerp(ay, dy, t)); c.lineTo(lerp(bx, qx, t), lerp(by, qy, t)); }
      c.stroke();
    }
    if (lit && G.night > 0.3 && _walls.length < 1400 && (Math.abs(dx - ax) + Math.abs(dy - ay)) * z > 5) _walls.push(ax, ay, bx, by, qx, qy, dx, dy, b.ht, b.sd % 13);
  };
  if (camx < X) quad(X, Y, X, Y2, rx, ry2, rx, ry, wc[0]);
  if (camx > X2) quad(X2, Y, X2, Y2, rx2, ry2, rx2, ry, wc[1]);
  if (camy < Y) quad(X, Y, X2, Y, rx2, ry, rx, ry, wc[2]);
  if (camy > Y2) quad(X, Y2, X2, Y2, rx2, ry2, rx, ry2, wc[3]);
  c.drawImage(roofImage(b), rx, ry, rx2 - rx, ry2 - ry);
}

function drawVehicle(c, v) {
  const t = v.t, z = v.z || 0, zs = 1 + z / 240, hl = t.len / 2, hw = t.wid / 2;
  const under = t.boat && W.tileAt(v.x, v.y) === T.BRIDGE;
  c.save(); c.translate(v.x + 2 + z * 0.3, v.y + 4 + z * 0.55); c.rotate(v.a); c.fillStyle = t.boat ? 'rgba(8,50,70,.22)' : 'rgba(66,44,98,.32)'; rr(c, -hl, -hw, t.len, t.wid, 5); c.fill(); c.restore();
  c.save(); c.translate(v.x, v.y - z * 0.3); c.rotate(v.a);
  if (zs !== 1) c.scale(zs, zs);
  if (under) c.globalAlpha = 0.3;
  const sp = carSprite(v.type, v.color, v.wreck);
  c.drawImage(sp, -sp.width / SPR / 2, -sp.height / SPR / 2, sp.width / SPR, sp.height / SPR);
  if (!v.wreck) {
    if ((t.bike || v.type === 'jetski') && (v.npc || v === P.veh)) {   // the rider
      const me = v === P.veh;
      const rx = t.pedal ? -2 : -3;
      if (t.pedal && Math.abs(v.speed) > 12) { const k = Math.sin(G.time * (5 + Math.abs(v.speed) * 0.04) + v.id) * 2.2; c.fillStyle = '#2b2d33'; c.fillRect(-1 + k, -5.4, 2.4, 1.8); c.fillRect(-1 - k, 3.6, 2.4, 1.8); }   // the feet go round
      c.fillStyle = me ? P.shirt : SHIRT[v.id % SHIRT.length]; c.beginPath(); c.ellipse(rx, 0, t.pedal ? 4 : 5, t.pedal ? 5.6 : 6.5, 0, 0, TAU); c.fill();
      c.fillStyle = me ? P.hat : t.pedal ? HAIR[v.id % HAIR.length] : '#17181c'; c.beginPath(); c.arc(rx + 3.5, 0, t.pedal ? 3.2 : 3.8, 0, TAU); c.fill();
    }
    if (v.flash > 0) { c.globalAlpha = Math.min(0.6, v.flash * 4); c.fillStyle = '#fff'; rr(c, -hl, -hw, t.len, t.wid, 5); c.fill(); c.globalAlpha = under ? 0.3 : 1; }
    if (isCop(v) && v.type !== 'pboat') {
      const on = v.siren && Math.floor(G.time * 6) % 2 === 0;
      c.fillStyle = v.siren ? (on ? '#ff3b30' : '#5a1a16') : '#a32a23'; c.fillRect(-4, -hw + 3, 5, hw - 4);
      c.fillStyle = v.siren ? (on ? '#12306e' : '#3d8bff') : '#2a57b0'; c.fillRect(-4, 1, 5, hw - 4);
    }
    if (v.in.thr < 0 && v.speed > 20 && !t.boat) { c.fillStyle = '#ff5a4d'; c.fillRect(-hl, -hw + 2, 2.5, Math.min(5, t.wid - 4)); if (!t.bike) c.fillRect(-hl, hw - 7, 2.5, 5); }
    if (v.boost > 0) { const f = 10 + rnd() * 12; c.fillStyle = '#7fd4ff'; c.beginPath(); c.moveTo(-hl, -3.5); c.lineTo(-hl - f, 0); c.lineTo(-hl, 3.5); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-hl, -1.6); c.lineTo(-hl - f * 0.5, 0); c.lineTo(-hl, 1.6); c.closePath(); c.fill(); }
  }
  c.restore();
}

function render() {
  const c = ctx, cam = G.cam, vw = G.vw, vh = G.vh, z = cam.zoom, sun = sunState();
  G.night = sun.night; G.chunkBudget = G.warm > 0 ? 99 : 2; if (G.warm > 0) G.warm--;
  c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  c.fillStyle = COL.deep; c.fillRect(0, 0, vw, vh);
  c.translate(vw / 2, vh / 2); c.scale(z, z); c.translate(-cam.x + G.shx, -cam.y + G.shy);
  const x0 = cam.x - vw / 2 / z - 8, y0 = cam.y - vh / 2 / z - 8, x1 = cam.x + vw / 2 / z + 8, y1 = cam.y + vh / 2 / z + 8;
  const cx0 = Math.floor(x0 / CPX), cy0 = Math.floor(y0 / CPX), cx1 = Math.floor(x1 / CPX), cy1 = Math.floor(y1 / CPX);
  // ground: nearest missing chunks are drawn first; the rest show the overview map until their turn
  const miss = [];
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    if (cx < 0 || cy < 0 || cx >= W.CW || cy >= W.CHH) continue;
    const e = chunkCache.get(cy * 64 + cx);
    if (e) { e.used = G.frame; c.drawImage(e.cv, cx * CPX, cy * CPX, CPX + 0.5, CPX + 0.5); } else miss.push([Math.hypot((cx + 0.5) * CPX - cam.x, (cy + 0.5) * CPX - cam.y), cx, cy]);
  }
  miss.sort((a, b) => a[0] - b[0]);
  for (const [, cx, cy] of miss) {
    const im = getChunk(cx, cy);
    if (im) c.drawImage(im, cx * CPX, cy * CPX, CPX + 0.5, CPX + 0.5);
    else c.drawImage(mapCv, cx * CH * MAPS, cy * CH * MAPS, CH * MAPS, CH * MAPS, cx * CPX, cy * CPX, CPX + 0.5, CPX + 0.5);
  }
  const vis = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  const eachChunk = (arr, fn) => { for (let cy = Math.max(0, cy0 - 1); cy <= Math.min(W.CHH - 1, cy1 + 1); cy++) for (let cx = Math.max(0, cx0 - 1); cx <= Math.min(W.CW - 1, cx1 + 1); cx++) for (const o of arr[cy * W.CW + cx]) fn(o); };

  // buildings in view, far ones first so that near roofs cover far walls
  _blds.length = 0; _walls.length = 0;
  eachChunk(W.cB, b => {
    if (b.seen === G.frame) return;
    b.seen = G.frame;
    const bx = (b.x + b.w / 2) * TILE, by = (b.y + b.h / 2) * TILE;
    if (!vis(bx, by, Math.max(b.w, b.h) * TILE / 2 + 60)) return;
    b.dz = (bx - cam.x) * (bx - cam.x) + (by - cam.y) * (by - cam.y); _blds.push(b);
  });
  _blds.sort((p, q) => q.dz - p.dz);

  // sun shadows, kept off the ground the buildings stand on
  const day = 1 - sun.night;
  if (day > 0.05) {
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0);
    for (const b of _blds) c.rect(b.x * TILE + 2, b.y * TILE + 2, b.w * TILE - 4, b.h * TILE - 4);
    c.clip('evenodd'); c.beginPath();
    for (const b of _blds) {
      const ox = sun.sx * b.ht, oy = sun.sy * b.ht, X = b.x * TILE, Y = b.y * TILE, X2 = X + b.w * TILE, Y2 = Y + b.h * TILE;
      if (ox >= 0 && oy >= 0) { c.moveTo(X, Y); c.lineTo(X2, Y); c.lineTo(X2 + ox, Y + oy); c.lineTo(X2 + ox, Y2 + oy); c.lineTo(X + ox, Y2 + oy); c.lineTo(X, Y2); }
      else if (ox < 0 && oy >= 0) { c.moveTo(X, Y); c.lineTo(X2, Y); c.lineTo(X2, Y2); c.lineTo(X2 + ox, Y2 + oy); c.lineTo(X + ox, Y2 + oy); c.lineTo(X + ox, Y + oy); }
      else if (ox >= 0) { c.moveTo(X, Y); c.lineTo(X + ox, Y + oy); c.lineTo(X2 + ox, Y + oy); c.lineTo(X2 + ox, Y2 + oy); c.lineTo(X2, Y2); c.lineTo(X, Y2); }
      else { c.moveTo(X + ox, Y + oy); c.lineTo(X2 + ox, Y + oy); c.lineTo(X2, Y); c.lineTo(X2, Y2); c.lineTo(X, Y2); c.lineTo(X + ox, Y2 + oy); }
      c.closePath();
    }
    eachChunk(W.cT, t => { if (vis(t.x, t.y, 60)) { c.moveTo(t.x + sun.sx * 1.6 + t.r, t.y + sun.sy * 1.6); c.arc(t.x + sun.sx * 1.6, t.y + sun.sy * 1.6, t.r, 0, TAU); } });
    c.fillStyle = 'rgba(78,52,112,' + (0.27 * day).toFixed(3) + ')'; c.fill(); c.restore();
  }

  drawGps(c);
  // decals
  for (const d of G.decals) {
    if (!vis(d.x, d.y, 60)) continue;
    if (d.k === 0) { c.strokeStyle = 'rgba(42,39,64,' + (0.34 * d.a) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x2, d.y2); c.stroke(); }
    else if (d.k === 3) { c.strokeStyle = 'rgba(235,250,250,' + (0.5 * d.a) + ')'; c.lineWidth = d.r; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x2, d.y2); c.stroke(); }
    else { c.fillStyle = d.k === 1 ? 'rgba(120,18,22,' + (0.55 * d.a) + ')' : 'rgba(14,12,12,' + (0.5 * d.a) + ')'; c.beginPath(); c.arc(d.x, d.y, d.r, 0, TAU); c.fill(); }
  }
  // street lamps and furniture
  eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 10)) { c.fillStyle = '#2c2e36'; c.beginPath(); c.arc(l.x, l.y, 3, 0, TAU); c.fill(); c.fillStyle = '#e9d9a0'; c.beginPath(); c.arc(l.x, l.y, 1.5, 0, TAU); c.fill(); } });
  eachChunk(W.cK, k => {
    if (k.dead || !vis(k.x, k.y, 12)) return;
    c.fillStyle = 'rgba(10,10,25,.25)'; c.beginPath(); c.ellipse(k.x + 1.5, k.y + 2.5, 6, 4.5, 0, 0, TAU); c.fill();
    if (k.k === 'hydrant') { c.fillStyle = '#c4372c'; c.beginPath(); c.arc(k.x, k.y, 4.2, 0, TAU); c.fill(); c.fillStyle = '#e8695e'; c.beginPath(); c.arc(k.x, k.y, 2, 0, TAU); c.fill(); }
    else if (k.k === 'bin') { c.fillStyle = '#3d5a4a'; c.beginPath(); c.arc(k.x, k.y, 5, 0, TAU); c.fill(); c.fillStyle = '#26382f'; c.beginPath(); c.arc(k.x, k.y, 3, 0, TAU); c.fill(); }
    else if (k.k === 'box') { c.fillStyle = '#2a57b0'; rr(c, k.x - 4.5, k.y - 4.5, 9, 9, 2.5); c.fill(); c.fillStyle = '#9cc0ee'; c.fillRect(k.x - 3, k.y - 1, 6, 1.6); }
    else if (k.k === 'bench') { c.fillStyle = '#7a5a3a'; rr(c, k.x - 9, k.y - 3.5, 18, 7, 1.5); c.fill(); c.fillStyle = '#5c4129'; c.fillRect(k.x - 9, k.y - 0.6, 18, 1.2); }
    else { c.fillStyle = '#e8792b'; c.beginPath(); c.arc(k.x, k.y, 4.5, 0, TAU); c.fill(); c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(k.x, k.y, 2.6, 0, TAU); c.fill(); c.fillStyle = '#e8792b'; c.beginPath(); c.arc(k.x, k.y, 1.2, 0, TAU); c.fill(); }
  });
  // ground markers
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 4);
  for (const p of W.pois) {
    if (!vis(p.x, p.y, 60)) continue;
    if (p.type === 'hq' && S.districts[p.d].owned) continue;
    c.fillStyle = POI[p.type].c; c.globalAlpha = 0.2 + 0.1 * pulse; c.beginPath(); c.arc(p.x, p.y, 24, 0, TAU); c.fill();
    c.globalAlpha = 0.9; c.strokeStyle = POI[p.type].c; c.lineWidth = 2.5; c.setLineDash([7, 6]); c.lineDashOffset = -G.time * 12; c.beginPath(); c.arc(p.x, p.y, 24, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  eachChunk(W.cR, r => { if (S.jumps[r.id] && vis(r.x, r.y, 40)) { c.fillStyle = '#9be7ad'; c.beginPath(); c.arc(r.x, r.y, 7, 0, TAU); c.fill(); c.strokeStyle = '#2a2740'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(r.x - 3.5, r.y); c.lineTo(r.x - 1, r.y + 3); c.lineTo(r.x + 4, r.y - 3); c.stroke(); } });
  if (G.quest) for (const m of G.quest.markers) {
    const mx = m.e ? m.e.x : m.x, my = m.e ? m.e.y : m.y;
    if (!vis(mx, my, 140)) continue;
    const col = m.k === 'target' ? '#e2332f' : m.k === 'pickup' ? '#f2a900' : '#e0349a', r = (m.e ? 28 : m.r) * (0.92 + 0.08 * pulse);
    c.fillStyle = col; c.globalAlpha = (0.16 + 0.1 * pulse) * (m.dim ? 0.4 : 1); c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
    c.globalAlpha = m.dim ? 0.4 : 1; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(mx, my, r, 0, TAU); c.stroke(); c.globalAlpha = 1;
  }
  if (G.waypoint) { c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(G.waypoint.x, G.waypoint.y, 16 + pulse * 4, 0, TAU); c.stroke(); }

  for (const p of G.pickups) {
    if (!vis(p.x, p.y, 20)) continue;
    const bob = Math.sin(G.time * 5 + p.x) * 1.5;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(p.x, p.y + 5, 7, 3, 0, 0, TAU); c.fill();
    if (p.k === 'cash') { c.fillStyle = '#2f9e5a'; rr(c, p.x - 7, p.y - 4 + bob, 14, 8, 1.5); c.fill(); c.fillStyle = '#d6f5c9'; c.beginPath(); c.arc(p.x, p.y + bob, 2.2, 0, TAU); c.fill(); }
    else if (p.k === 'med') { c.fillStyle = '#f2efe6'; rr(c, p.x - 7, p.y - 6 + bob, 14, 12, 2.5); c.fill(); c.fillStyle = '#d8362b'; c.fillRect(p.x - 1.5, p.y - 4 + bob, 3, 8); c.fillRect(p.x - 4, p.y - 1.5 + bob, 8, 3); }
    else if (p.k === 'armor') { c.fillStyle = '#3f6fb0'; rr(c, p.x - 6, p.y - 7 + bob, 12, 13, 3); c.fill(); c.fillStyle = '#9cc0ee'; c.fillRect(p.x - 3, p.y - 4 + bob, 6, 3); }
    else if (p.k === 'bag' || p.k === 'crate') { c.fillStyle = p.k === 'bag' ? '#6b5236' : '#b98a4a'; rr(c, p.x - 9, p.y - 8 + bob, 18, 16, p.k === 'bag' ? 6 : 2); c.fill(); c.fillStyle = '#ffd84a'; c.font = '700 11px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', p.x, p.y + bob + 0.5); }
    else { c.fillStyle = '#8c7a3d'; rr(c, p.x - 7, p.y - 5 + bob, 14, 10, 2); c.fill(); c.fillStyle = '#e3c764'; c.fillRect(p.x - 5, p.y - 3 + bob, 2, 6); c.fillRect(p.x - 1, p.y - 3 + bob, 2, 6); c.fillRect(p.x + 3, p.y - 3 + bob, 2, 6); }
  }
  for (const t of W.tapes) {
    if (S.tapes[t.id] || !vis(t.x, t.y, 30)) continue;
    const bob = Math.sin(G.time * 3 + t.id) * 2;
    c.strokeStyle = '#ffd84a'; c.globalAlpha = 0.35 + 0.3 * pulse; c.lineWidth = 2; c.beginPath(); c.arc(t.x, t.y, 15 + pulse * 3, 0, TAU); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = '#2a2740'; rr(c, t.x - 10, t.y - 6.5 + bob, 20, 13, 2); c.fill(); c.fillStyle = '#ffc93c'; c.fillRect(t.x - 8, t.y - 4.5 + bob, 16, 3);
    c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(t.x - 4, t.y + 2 + bob, 2.2, 0, TAU); c.arc(t.x + 4, t.y + 2 + bob, 2.2, 0, TAU); c.fill();
  }

  for (const p of G.peds) if (p.dead && vis(p.x, p.y, 30)) drawPed(c, p);
  for (const p of G.peds) if (!p.dead && vis(p.x, p.y, 30)) drawPed(c, p);
  if (!P.veh && G.state === 'play') drawPed(c, P);

  for (const v of G.vehicles) if (!(v.z > 6) && vis(v.x, v.y, 90)) drawVehicle(c, v);

  c.lineCap = 'round';
  for (const b of G.bullets) {
    if (b.rocket || b.nade) { c.fillStyle = b.nade ? '#3d5a3a' : '#e9e4d4'; c.beginPath(); c.arc(b.x, b.y - (b.h || 0), b.nade ? 4 : 3.5, 0, TAU); c.fill(); continue; }
    c.strokeStyle = b.team === 'player' ? '#fff3b0' : '#ffb07a'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018); c.stroke();
  }
  for (const p of G.particles) {
    const k = p.life / p.max;
    c.globalAlpha = p.k === 'smoke' ? k * 0.45 : k; c.fillStyle = p.col;
    c.beginPath(); c.arc(p.x, p.y, p.size * (p.grow ? 1 + (1 - k) * p.grow : 1), 0, TAU); c.fill();
  }
  c.globalAlpha = 1;

  // trees; the canopy thins out round the player so the car stays in sight
  eachChunk(W.cT, t => {
    if (!vis(t.x, t.y, 44)) return;
    const s = t.r * 2.3, d = Math.abs(t.x - P.x) + Math.abs(t.y - P.y);
    if (d < 130 && t.k !== 6) c.globalAlpha = 0.3 + 0.7 * clamp((d - 50) / 80, 0, 1);
    c.drawImage(treeSprite(t.k), t.x - s / 2, t.y - s / 2, s, s);
    c.globalAlpha = 1;
  });
  for (const b of _blds) drawBuilding(c, b, cam.x, cam.y, z);
  for (const v of G.vehicles) if (v.z > 6 && vis(v.x, v.y, 120)) drawVehicle(c, v);

  // police helicopter
  const hl = G.heli;
  if (hl && vis(hl.x, hl.y, 260)) {
    c.fillStyle = 'rgba(10,10,25,.22)'; c.beginPath(); c.ellipse(hl.x + 60, hl.y + 95, 44, 18, hl.a, 0, TAU); c.fill();
    c.save(); c.translate(hl.x, hl.y); c.rotate(hl.a); c.scale(1.25, 1.25);
    const hs = heliSprite(); c.drawImage(hs, -62, -25, 110, 50);
    c.rotate(G.time * 22); c.fillStyle = 'rgba(210,214,224,.16)'; c.beginPath(); c.arc(0, 0, 48, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(20,22,30,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-48, 0); c.lineTo(48, 0); c.moveTo(0, -48); c.lineTo(0, 48); c.stroke();
    c.restore();
  }

  // world-space labels
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const p of W.pois) {
    if (!vis(p.x, p.y, 40) || (p.type === 'hq' && S.districts[p.d].owned)) continue;
    const near = dist(p.x, p.y, P.x, P.y) < 260, bob = Math.sin(G.time * 2.4 + p.id) * 2;
    poiIcon(c, p.type, p.x, p.y - 30 + bob, 9);
    if (near) {
      const txt = p.type === 'safehouse' && !S.safe[p.d] ? 'For sale' : p.type === 'event' ? p.name : POI[p.type].label;
      c.font = '700 12px ' + FONT;
      const tw = c.measureText(txt).width + 12; c.fillStyle = INK; rr(c, p.x - tw / 2 - 1.5, p.y - 60.5 + bob, tw + 3, 20, 5); c.fill(); c.fillStyle = '#fff8ea'; rr(c, p.x - tw / 2, p.y - 59 + bob, tw, 17, 3.5); c.fill();
      c.fillStyle = INK; c.fillText(txt, p.x, p.y - 50 + bob);
    }
  }
  if (G.quest) for (const m of G.quest.markers) {
    const mx = m.e ? m.e.x : m.x, my = m.e ? m.e.y : m.y;
    if (!vis(mx, my, 20) || m.dim) continue;
    const col = m.k === 'target' ? '#e2332f' : m.k === 'pickup' ? '#f2a900' : '#e0349a', by = my - (m.e ? 34 : 14) + Math.sin(G.time * 5) * 3;
    c.fillStyle = '#2a2740'; c.beginPath(); c.moveTo(mx - 9, by - 12); c.lineTo(mx + 9, by - 12); c.lineTo(mx, by + 3); c.closePath(); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(mx - 6, by - 10); c.lineTo(mx + 6, by - 10); c.lineTo(mx, by); c.closePath(); c.fill();
  }
  for (const v of G.vehicles) if (v.tag && !v.wreck && vis(v.x, v.y, 40)) {   // racers and other named cars
    c.font = '700 12px ' + FONT;
    const tw = c.measureText(v.tag).width + 8; c.fillStyle = 'rgba(42,39,64,.8)'; rr(c, v.x - tw / 2, v.y - 40, tw, 15, 3); c.fill(); c.fillStyle = v.tagCol || '#fff8ea'; c.fillText(v.tag, v.x, v.y - 32);
  }
  for (const f of G.floaters) { c.globalAlpha = clamp(f.life * 2, 0, 1); c.font = '700 ' + f.size + 'px ' + FONT; c.lineWidth = 3; c.strokeStyle = 'rgba(42,39,64,.8)'; c.strokeText(f.text, f.x, f.y); c.fillStyle = f.col; c.fillText(f.text, f.x, f.y); }
  c.globalAlpha = 1;

  // Night, first layer: the whole frame takes a blue cast. The pale ground would stay as bright as day under a
  // lamp otherwise. The second layer, below, is the darkness that lamps and headlights cut holes in.
  if (sun.night > 0.03) { const k = sun.night; c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(' + Math.round(255 - 128 * k) + ',' + Math.round(255 - 138 * k) + ',' + Math.round(255 - 62 * k) + ')'; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.globalCompositeOperation = 'source-over'; }
  // additive lights: sirens, muzzle flashes, lamps and windows at night
  c.globalCompositeOperation = 'lighter';
  for (const v of G.vehicles) if (v.siren && !v.wreck && vis(v.x, v.y, 100)) { const on = Math.floor(G.time * 6) % 2 === 0; c.globalAlpha = 0.5; c.drawImage(glowSprite(on ? 'rgba(255,60,50,1)' : 'rgba(60,120,255,1)'), v.x - 70, v.y - 70, 140, 140); }
  for (const p of G.particles) if (p.k === 'flash') { c.globalAlpha = p.life / p.max; c.drawImage(glowSprite('rgba(255,210,120,1)'), p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); }
  if (sun.night > 0.1) {
    c.globalAlpha = 0.26 * sun.night;
    const gl = glowSprite('rgba(255,190,110,1)');
    eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 120)) c.drawImage(gl, l.x - 110, l.y - 110, 220, 220); });
    for (const p of W.pois) if (vis(p.x, p.y, 80)) { c.globalAlpha = 0.22 * sun.night; c.drawImage(glowSprite(p.type === 'hq' ? 'rgba(255,70,60,1)' : p.type === 'safehouse' || p.type === 'motel' ? 'rgba(80,230,150,1)' : p.type === 'contact' || p.type === 'phone' || p.type === 'race' || p.type === 'event' ? 'rgba(255,205,60,1)' : 'rgba(90,150,255,1)'), p.x - 70, p.y - 70, 140, 140); }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';

  // night: darken the frame, cut holes where lamps and headlights reach
  if (sun.night > 0.03) {
    const lc = lightCtx, ls = 0.5, lw = lightCv.width, lh = lightCv.height;
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, lw, lh);
    lc.fillStyle = 'rgba(24,14,64,' + (0.9 * sun.night).toFixed(3) + ')'; lc.fillRect(0, 0, lw, lh);
    lc.globalCompositeOperation = 'destination-out';
    lc.translate(lw / 2, lh / 2); lc.scale(z * ls, z * ls); lc.translate(-cam.x + G.shx, -cam.y + G.shy);
    const hole = glowSprite('rgba(255,255,255,1)');
    lc.globalAlpha = 0.44; eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 120)) lc.drawImage(hole, l.x - 95, l.y - 95, 190, 190); });
    lc.globalAlpha = 0.42; for (const p of W.pois) if (vis(p.x, p.y, 100)) lc.drawImage(hole, p.x - 70, p.y - 70, 140, 140);
    if (G.state === 'play') { lc.globalAlpha = 0.5; lc.drawImage(hole, P.x - 75, P.y - 75, 150, 150); }
    const cone = coneSprite();
    for (const v of G.vehicles) {
      if (v.wreck || !vis(v.x, v.y, 300) || (!v.npc && v !== P.veh)) continue;
      lc.save(); lc.translate(v.x, v.y); lc.rotate(v.a); lc.globalAlpha = 0.9; lc.drawImage(cone, v.t.len / 2 - 6, -90, 250, 180); lc.globalAlpha = 0.5; lc.drawImage(hole, -50, -50, 100, 100); lc.restore();
    }
    for (const s of W.sites) if (s.kind === 'lighthouse' && vis(s.x, s.y, 700)) { lc.save(); lc.translate(s.x, s.y); lc.rotate(G.time * 0.7); lc.globalAlpha = 0.85; lc.drawImage(cone, 0, -150, 640, 300); lc.restore(); }
    if (hl) { lc.globalAlpha = 0.95; lc.drawImage(hole, hl.sx - 150, hl.sy - 150, 300, 300); }
    for (const p of G.particles) if (p.k === 'flash' || p.k === 'fire') { lc.globalAlpha = 0.8 * p.life / p.max; lc.drawImage(hole, p.x - 70, p.y - 70, 140, 140); }
    c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    c.drawImage(lightCv, 0, 0, vw, vh);
    // lit windows on the walls that face the camera
    if (_walls.length) {
      c.translate(vw / 2, vh / 2); c.scale(z, z); c.translate(-cam.x + G.shx, -cam.y + G.shy);
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,214,130,' + (0.5 * sun.night).toFixed(3) + ')'; c.lineWidth = 3; c.lineCap = 'butt'; c.setLineDash([5, 9]);
      const w = _walls;
      for (let i = 0; i < w.length; i += 10) {
        const ht = w[i + 8]; c.lineDashOffset = w[i + 9]; c.beginPath();
        for (let f = 0; f < ht; f++) { const t = (f + 0.5) / ht; c.moveTo(lerp(w[i], w[i + 6], t), lerp(w[i + 1], w[i + 7], t)); c.lineTo(lerp(w[i + 2], w[i + 4], t), lerp(w[i + 3], w[i + 5], t)); }
        c.stroke();
      }
      c.setLineDash([]); c.globalCompositeOperation = 'source-over';
    }
  }

  // screen-space: objective pointer and damage vignette
  c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  const tgt = G.nav;
  if (tgt && G.state === 'play') {
    const tx = tgt.x, ty = tgt.y, sx = (tx - cam.x) * z + vw / 2, sy = (ty - cam.y) * z + vh / 2, m = 46;
    if (sx < m || sy < m || sx > vw - m || sy > vh - m) {
      const a = Math.atan2(sy - vh / 2, sx - vw / 2), k = Math.min((vw / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (vh / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
      const ax = vw / 2 + Math.cos(a) * k, ay = vh / 2 + Math.sin(a) * k;
      c.save(); c.translate(ax, ay); c.rotate(a); c.fillStyle = '#2a2740'; c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.closePath(); c.fill();
      c.fillStyle = '#ffc93c'; c.beginPath(); c.moveTo(11, 0); c.lineTo(-6, -8); c.lineTo(-1, 0); c.lineTo(-6, 8); c.closePath(); c.fill(); c.restore();
      c.font = '700 13px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      const dm = dist(P.x, P.y, tx, ty) / 10, txt = dm >= 1000 ? (dm / 1000).toFixed(1) + ' km' : Math.round(dm) + ' m', ox = ax - Math.cos(a) * 30, oy = ay - Math.sin(a) * 30;
      c.lineWidth = 3; c.strokeStyle = 'rgba(42,39,64,.85)'; c.strokeText(txt, ox, oy); c.fillStyle = '#fff8ea'; c.fillText(txt, ox, oy);
    }
  }
  if (P.flash > 0) { const g = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.7); g.addColorStop(0, 'rgba(216,54,43,0)'); g.addColorStop(1, 'rgba(216,54,43,' + Math.min(0.55, P.flash).toFixed(3) + ')'); c.fillStyle = g; c.fillRect(0, 0, vw, vh); }
}

const SKIN = ['#f0c9a4', '#d9a577', '#b57d52', '#8a5a3a', '#5e3b26'], HAIR = ['#2a211c', '#5a3a22', '#b08a4a', '#8c8c8c', '#1a1a1e', '#7a3420'];
const SHIRT = ['#c94f4f', '#4f7ec9', '#e6dccb', '#5aa06a', '#d9a13a', '#8f6bb5', '#3d4250', '#d47aa2', '#4bb0b0', '#a8683a'];
function drawPed(c, p) {
  c.save(); c.translate(p.x, p.y);
  if (p.dead) {
    c.globalAlpha = clamp((26 - (p.deadT || 0)) / 4, 0, 1);
    c.rotate(p.a); c.fillStyle = p.shirt; c.beginPath(); c.ellipse(0, 0, 9, 5.5, 0, 0, TAU); c.fill();
    c.fillStyle = p.skin; c.beginPath(); c.arc(9, 1, 3.6, 0, TAU); c.fill(); c.fillRect(-12, -4, 6, 2.4); c.fillRect(-12, 2, 6, 2.4);
    c.restore(); return;
  }
  if (p.swim) {   // head and shoulders above the water
    const k = 0.5 + 0.5 * Math.sin(G.time * 5);
    c.strokeStyle = 'rgba(230,248,248,' + (0.5 - 0.3 * k) + ')'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 9 + k * 5, 0, TAU); c.stroke();
    c.rotate(p.a); c.fillStyle = p.shirt; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(-2, 0, 4, 6.5, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.fillStyle = p.skin; c.beginPath(); c.arc(1.5, 0, 3.7, 0, TAU); c.fill(); c.fillStyle = p.hat || p.hair; c.beginPath(); c.arc(0.9, 0, 3.7, Math.PI * 0.5, Math.PI * 1.5); c.fill();
    c.restore(); return;
  }
  c.fillStyle = 'rgba(10,10,25,.28)'; c.beginPath(); c.ellipse(1.5, 3, 7, 5, 0, 0, TAU); c.fill();
  c.rotate(p.a);
  const sw = Math.sin(p.walk || 0) * (p.moving ? 4 : 0);
  c.fillStyle = '#23242b'; c.beginPath(); c.ellipse(sw, -3, 3.2, 2, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-sw, 3, 3.2, 2, 0, 0, TAU); c.fill();
  if (p === P) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, 0, 5.6, 8.2, 0, 0, TAU); c.stroke(); }
  c.fillStyle = p.shirt; c.beginPath(); c.ellipse(0, 0, 4.6, 7.4, 0, 0, TAU); c.fill();
  c.fillStyle = p.skin;
  const wp = p.weapon;
  if (wp === 'bat') { const pu = p.punch > 0 ? 0.9 : 0; c.beginPath(); c.arc(4, 5, 2, 0, TAU); c.fill(); c.save(); c.translate(4, 5); c.rotate(0.5 - pu * 1.6); c.fillStyle = '#b08a52'; c.fillRect(0, -1.3, 15, 2.6); c.restore(); }
  else if (wp && wp !== 'fist' && wp !== 'grenade') { c.beginPath(); c.arc(5, 3.5, 2, 0, TAU); c.fill(); c.fillStyle = '#17181c'; c.fillRect(5, 2.6, wp === 'pistol' ? 7 : 12, 2); }
  else { const pu = p.punch > 0 ? 6 : 0; c.beginPath(); c.arc(1.5 - sw * 0.6, -7, 1.9, 0, TAU); c.fill(); c.beginPath(); c.arc(1.5 + sw * 0.6 + pu, 7 - pu * 0.5, 1.9, 0, TAU); c.fill(); if (wp === 'grenade') { c.fillStyle = '#3d5a3a'; c.beginPath(); c.arc(3 + sw * 0.6, 7.5, 2.4, 0, TAU); c.fill(); } }
  c.fillStyle = p.skin; c.beginPath(); c.arc(0.8, 0, 3.7, 0, TAU); c.fill();
  c.fillStyle = p.hat || p.hair; c.beginPath(); c.arc(0.2, 0, 3.7, Math.PI * 0.5, Math.PI * 1.5); c.fill();
  if (p.hat) { c.beginPath(); c.arc(0.8, 0, 3.9, 0, TAU); c.fill(); if (p.kind === 'cop') { c.fillStyle = '#e8c860'; c.fillRect(2.4, -0.8, 1.6, 1.6); } }
  c.restore();
}

function drawGps(c) {
  const g = G.gps;
  if (!g || !g.pts || g.pts.length < 2) return;
  c.strokeStyle = 'rgba(224,52,154,.42)'; c.lineWidth = 9; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(g.pts[0].x, g.pts[0].y); for (let i = 1; i < g.pts.length; i++) c.lineTo(g.pts[i].x, g.pts[i].y); c.stroke();
}
