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
  const bump = (c0, w) => smooth(0, 1, 1 - Math.abs(h - c0) / w), gold = Math.max(bump(6.4, 1.5), bump(19, 1.9));   // the low sun of dawn and dusk
  const len = 1 + gold * 1.25;   // the paper casts a short shadow down and to the right
  return { night, gold, sx: 1.4 * len, sy: 2.2 * len, h };
}
const castShadow = sun => 'rgba(23,56,67,' + (0.36 * (1 - sun.night) * (1 - 0.75 * G.rain)).toFixed(3) + ')';
const SPOT_R = 130;   // the radius of the helicopter's searchlight on the ground
const isCop = v =>v.type === 'police' || v.type === 'swat' || v.type === 'pursuit' || v.type === 'pboat';
const jobMarkerColor = kind => kind === 'target' ? '#fa5845' : kind === 'pickup' ? '#ffae31' : ROUTE;

function wallCols(b) { const base = WALL[b.style] || b.col; return [shade(base, -0.34), shade(base, -0.16), shade(base, -0.42), shade(base, -0.06), shade(base, -0.3)]; }   // the four walls, and their top round the roof
// A building is its footprint on the ground and its roof, which is the footprint scaled away from the camera.
function drawBuilding(c, b, camx, camy, z) {
  const X = b.x * TILE, Y = b.y * TILE, X2 = X + b.w * TILE, Y2 = Y + b.h * TILE, k = b.style === 'container' ? 0 : Math.min(0.2, b.ht * 0.013) * G.depthK;
  if (b.style === 'light') {
    const gx = (X + X2) / 2, gy = (Y + Y2) / 2, tx = gx + (gx - camx) * 0.2 * G.depthK, ty = gy + (gy - camy) * 0.2 * G.depthK, dx = tx - gx, dy = ty - gy, l = Math.hypot(dx, dy);
    c.fillStyle = b.brine ? SALT.plinth : '#8f8a80'; c.beginPath(); c.arc(gx, gy, 38, 0, TAU); c.fill();
    if (b.brine) { c.fillStyle = shade(SALT.wall, -0.1); c.beginPath(); c.arc(gx, gy, 33, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke(); }   // the foot of the tower
    if (l > 2) {
      const nx = -dy / l, ny = dx / l, seg = (t0, t1, col, s0, s1) => {   // a band of the tower from t0 to t1 of its height, across s0 to s1 of its width
        const w0 = lerp(33, 24, t0), w1 = lerp(33, 24, t1), a = s0 == null ? -1 : s0, e = s1 == null ? 1 : s1;
        c.fillStyle = col; c.beginPath(); c.moveTo(gx + dx * t0 + nx * w0 * e, gy + dy * t0 + ny * w0 * e); c.lineTo(gx + dx * t1 + nx * w1 * e, gy + dy * t1 + ny * w1 * e); c.lineTo(gx + dx * t1 + nx * w1 * a, gy + dy * t1 + ny * w1 * a); c.lineTo(gx + dx * t0 + nx * w0 * a, gy + dy * t0 + ny * w0 * a); c.closePath(); c.fill();
      };
      if (b.brine) {   // whitewash with rust run down it, and the dark gallery under the lantern room
        seg(0, 1, SALT.wall); c.globalAlpha = 0.5;
        for (const [s0, s1, t0, t1] of [[-0.75, -0.55, 0.08, 0.7], [-0.2, -0.08, 0.3, 0.95], [0.35, 0.6, 0.02, 0.55], [0.7, 0.82, 0.45, 0.92], [-0.95, -0.8, 0.6, 0.97]]) seg(t0, t1, SALT.rust, s0, s1);
        c.globalAlpha = 1; seg(0, 0.06, shade(SALT.wall, -0.25)); seg(0.9, 1, SALT.iron);
      } else { seg(0, 1, '#ece8dc'); seg(0.2, 0.4, '#c4372c'); seg(0.6, 0.8, '#c4372c'); }
    }
    c.drawImage(roofImage(b), tx - 30, ty - 30, 60, 60);
    return;
  }
  if (k < 0.004) { c.drawImage(roofImage(b), X, Y); drawSign(c, b, (X + X2) / 2, (Y + Y2) / 2, 1); return; }
  const rx = X + (X - camx) * k, ry = Y + (Y - camy) * k, rx2 = X2 + (X2 - camx) * k, ry2 = Y2 + (Y2 - camy) * k, wc = b.wc || (b.wc = wallCols(b));
  const lit = (b.style === 'tower' || b.style === 'shop' || b.style === 'oldtown' || b.style === 'house') && !b.dark;   // dark: nobody is home
  const quad = (ax, ay, bx, by, qx, qy, dx, dy, col) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(qx, qy); c.lineTo(dx, dy); c.closePath(); c.fill(); c.strokeStyle = INK + '68'; c.lineWidth = 1.3; c.stroke();
    if (b.ht >= 3 && (Math.abs(dx - ax) + Math.abs(dy - ay)) * z > 9) {
      c.strokeStyle = INK + '30'; c.lineWidth = 1.5; c.beginPath();
      for (let i = 1; i < b.ht; i++) { const t = i / b.ht; c.moveTo(lerp(ax, dx, t), lerp(ay, dy, t)); c.lineTo(lerp(bx, qx, t), lerp(by, qy, t)); }
      c.stroke();
    }
    if (lit && G.night > 0.3 && _walls.length < 1400 && (Math.abs(dx - ax) + Math.abs(dy - ay)) * z > 5) _walls.push(ax, ay, bx, by, qx, qy, dx, dy, b.ht, b.sd % 13);
  };
  if (camx < X) quad(X, Y, X, Y2, rx, ry2, rx, ry, wc[0]);
  if (camx > X2) quad(X2, Y, X2, Y2, rx2, ry2, rx2, ry, wc[1]);
  if (camy < Y) quad(X, Y, X2, Y, rx2, ry, rx, ry, wc[2]);
  if (camy > Y2) quad(X, Y2, X2, Y2, rx2, ry2, rx, ry2, wc[3]);
  // the top of the walls: the roof's sheet lies inside the footprint (drawRoof's inset), so without this the ground
  // showed between the walls and the sheet
  c.fillStyle = wc[4]; c.fillRect(rx, ry, rx2 - rx, ry2 - ry); c.strokeStyle = INK + '68'; c.lineWidth = 1.3; c.strokeRect(rx, ry, rx2 - rx, ry2 - ry);
  c.drawImage(roofImage(b), rx, ry, rx2 - rx, ry2 - ry);
  drawSign(c, b, (rx + rx2) / 2, (ry + ry2) / 2, (rx2 - rx) / (X2 - X));
}

// The old lift bridge (W.oldBridge, from 05-world.js): a bascule bridge whose two leaves went up for a tug and
// stuck a third of the way, drawn with height like the other things that stand up off the street (upAt), the water
// OLD_WATER under the street. Each leaf is a slab hinged at its bank and raised OLD_TILT: slate on top with the lane
// line and rusty railings, lit by the sun or not by the way it faces, its girder and its pale tip where they face us,
// and its shadow on the water along the sun. On the bank, over the jump (the leaf is its kick): the approach slab,
// the pit the leaf's heel went down into, a barrier pushed aside and a "Closed for repair" board. In the gap, at
// the water, the little blue tug it went up for. The first leaf's tip has a red lamp that still blinks at night
// (oldBridgeLamp). The user found the flat leaves of 0.42 weird (2026-12-05).
const OLD_L = 64, OLD_TILT = 0.8, OLD_HW = 30, OLD_HINGE = 18, OLD_WATER = 40, OLD_T = 5, OLD_GIRDER = 13;
const OLD_U1 = OLD_HINGE + OLD_L * Math.cos(OLD_TILT), OLD_H1 = OLD_L * Math.sin(OLD_TILT);
function oldPt(b, u, v, h) { const cs = Math.cos(b.a), sn = Math.sin(b.a), p = upAt(b.x + cs * u - sn * v, b.y + sn * u + cs * v, h); return [p.x, p.y]; }
const leafPt = (b, f, v, dh) => oldPt(b, OLD_HINGE + (OLD_U1 - OLD_HINGE) * f, v, OLD_H1 * f + (dh || 0));   // f of the way from the hinge to the tip
function oldQuad(c, col, a, b, d, e) { c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath(); c.fill(); grainPath(c); }
function drawOldBridge(c, sun, shK, day) {
  const o = W.oldBridge, hw = OLD_HW, b0 = o.banks[0], b1 = o.banks[1];
  // the tug, down at the water in the gap: hull, fenders, wheelhouse, funnel
  const tp = upAt(o.tug.x, o.tug.y, -OLD_WATER);
  c.save(); c.translate(tp.x, tp.y); c.rotate(b0.a + Math.PI / 2 + Math.sin(G.time * 0.9) * 0.04);
  c.fillStyle = 'rgba(8,50,70,.25)'; rr(c, -15, -5, 34, 15, 7); c.fill();
  paperPoly(c, INK, -17, -6.5, 10, -6.5, 16, -4, 20, 0, 16, 4, 10, 6.5, -17, 6.5);
  paperPoly(c, '#4085bd', -16, -5.5, 10, -5.5, 15, -3.2, 18, 0, 14, 3.3, 9, 5, -16, 5); grainPath(c);
  c.fillStyle = INK; for (const fx of [-12, -4, 4]) { c.beginPath(); c.arc(fx, -7, 1.6, 0, TAU); c.arc(fx, 7, 1.6, 0, TAU); c.fill(); }
  c.fillStyle = COL.white; c.fillRect(-9, -4, 11, 8); c.fillStyle = '#9cc0ee'; c.fillRect(-1, -3, 2, 6);
  c.fillStyle = INK; c.beginPath(); c.arc(-13, 0, 2.8, 0, TAU); c.fill(); c.fillStyle = '#e54a36'; c.beginPath(); c.arc(-13, 0, 1.5, 0, TAU); c.fill();
  c.restore();
  // the shadows of the leaves on the water, kept to the water
  if (day > 0.05) {
    const x0 = Math.floor(Math.min(b0.x, b1.x) / TILE) - 4, x1 = Math.floor(Math.max(b0.x, b1.x) / TILE) + 4, y0 = Math.floor(Math.min(b0.y, b1.y) / TILE) - 4, y1 = Math.floor(Math.max(b0.y, b1.y) / TILE) + 4;
    c.save(); c.beginPath(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (W.tile(x, y) === T.WATER) c.rect(x * TILE, y * TILE, TILE, TILE); c.clip();
    c.fillStyle = shK;
    for (const b of o.banks) {
      const bc = Math.cos(b.a), bs = Math.sin(b.a), sh = (f, v) => { const u = OLD_HINGE + (OLD_U1 - OLD_HINGE) * f, h = OLD_H1 * f, d = shadowAt(sun, h + OLD_WATER), x = b.x + bc * u - bs * v + d.x, y = b.y + bs * u + bc * v + d.y, p = upAt(x, y, -OLD_WATER); return [p.x, p.y]; };
      const p = [sh(0, -hw), sh(1, -hw), sh(1, hw), sh(0, hw)];
      c.beginPath(); for (const q of p) c.lineTo(q[0], q[1]); c.closePath(); c.fill();
    }
    c.restore();
  }
  o.banks.forEach((b, i) => {
    const cs = Math.cos(b.a), sn = Math.sin(b.a);
    // on the bank: the approach slab over the jump, the pit the heel went into, the barrier pushed aside and the board
    c.save(); c.translate(b.x, b.y); c.rotate(b.a);
    paperPoly(c, '#cfc5ae', -24, -hw - 4, OLD_HINGE + 1, -hw - 4, OLD_HINGE + 1, hw + 4, -24, hw + 4); grainPath(c);
    c.fillStyle = COL.bridge; c.fillRect(-22, -hw + 2, OLD_HINGE - 10 + 22, hw * 2 - 4); grainPath(c);
    c.fillStyle = '#1d2530'; c.fillRect(OLD_HINGE - 9, -hw, 8, hw * 2);
    c.fillStyle = '#e8b931'; for (let k = 0; k < 6; k++) c.fillRect(-22, -hw + 2 + k * (hw * 2 - 4) / 6, 4, (hw * 2 - 4) / 12);
    c.strokeStyle = 'rgba(226,190,90,.7)'; c.lineWidth = 2; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(-16, 0); c.lineTo(OLD_HINGE - 11, 0); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(-4, -hw - 2); c.rotate(-2.6);
    c.fillStyle = '#2a2740'; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill();
    c.fillStyle = '#fff8ea'; c.strokeStyle = INK; c.lineWidth = 1; c.fillRect(0, -2.5, 50, 5); c.strokeRect(0, -2.5, 50, 5);
    c.fillStyle = '#d23a2e'; for (let k = 0; k < 6; k += 2) c.fillRect(k * 50 / 6, -2.5, 50 / 6, 5);
    c.restore();
    c.save(); c.translate(-14, hw + 15); c.rotate(-b.a);   // the board faces the camera, so it reads the right way up
    c.fillStyle = '#5a4632'; c.fillRect(-18, 4, 2.5, 6); c.fillRect(15.5, 4, 2.5, 6);
    c.fillStyle = '#f3e6c4'; c.strokeStyle = '#b8402f'; c.lineWidth = 1.5; c.beginPath(); c.rect(-21, -7, 42, 13); c.fill(); grainPath(c); c.stroke();
    c.fillStyle = '#b8402f'; c.font = '700 6.2px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CLOSED FOR', 0, -2.6); c.fillText('REPAIR', 0, 3.2);
    c.restore();
    c.restore();
    // the leaf: its edge where it faces us, its tip, its top, then the lane line, the railings and the lamp
    for (const sg of [-1, 1]) if (sg * (-sn * 0.1 + cs * 0.2) > 0) oldQuad(c, DECK_SIDE, leafPt(b, 0, sg * hw), leafPt(b, 1, sg * hw), leafPt(b, 1, sg * hw, -OLD_T), leafPt(b, 0, sg * hw, -OLD_GIRDER));   // a girder, deepest at the hinge
    oldQuad(c, COL.white, leafPt(b, 1, -hw), leafPt(b, 1, hw), leafPt(b, 1, hw, -OLD_T), leafPt(b, 1, -hw, -OLD_T));
    const lit = -(cs * sun.sx + sn * sun.sy) / Math.hypot(sun.sx, sun.sy);   // the top faces back over the hinge: towards the sun or away
    oldQuad(c, shade(COL.bridge, 0.16 * lit), leafPt(b, 0, -hw), leafPt(b, 1, -hw), leafPt(b, 1, hw), leafPt(b, 0, hw));
    let p = leafPt(b, 0.04, 0), q = leafPt(b, 0.97, 0);
    c.strokeStyle = 'rgba(226,190,90,.7)'; c.lineWidth = 2; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); c.setLineDash([]);
    c.lineCap = 'round';
    for (const sg of [-1, 1]) {
      const v = sg * (hw - 2);
      c.strokeStyle = '#6b3520'; c.lineWidth = 2;
      for (let k = 0; k <= 4; k++) { p = leafPt(b, k / 4, v); q = leafPt(b, k / 4, v, 7); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
      p = leafPt(b, 0, v, 7); q = leafPt(b, 1, v, 7); c.strokeStyle = '#9a4e2c'; c.lineWidth = 3; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
    }
    if (i === 0) {
      p = leafPt(b, 0.97, -hw + 4); q = leafPt(b, 0.97, -hw + 4, 9);
      c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
      c.fillStyle = '#7a1d18'; c.beginPath(); c.arc(q[0], q[1], 2.6, 0, TAU); c.fill();
    }
    c.lineCap = 'butt';
  });
}
const oldBridgeLamp = () => { const q = leafPt(W.oldBridge.banks[0], 0.97, -OLD_HW + 4, 9); return { x: q[0], y: q[1], on: Math.floor(G.time * 1.1) % 2 === 0 }; };
const alarmOn = v => Math.floor((ALARM_T - v.alarmT) * 4) % 2 === 0;   // on for the first quarter second
function drawVehicle(c, v) {
  const t = v.t, z = v.z || 0, zs = 1 + z / 240, hl = t.len / 2, hw = t.wid / 2;
  c.save(); c.translate(v.x + 2 + z * 0.3, v.y + 3 + z * 0.55); c.rotate(v.a); c.fillStyle = '#152c3a59'; rr(c, -hl, -hw, t.len, t.wid, 4); c.fill(); c.restore();
  c.save(); c.translate(v.x, v.y - z * 0.3); c.rotate(v.a);
  if (v.eng === 2) { const j = Math.sin(G.time * 71 + v.id) * 0.55; c.translate(j * 0.4, j); c.rotate(j * 0.012); }   // turning over on the starter: it shakes
  else if (v.blipT > ENG_BLIP * 0.6) c.translate(0, Math.sin(G.time * 50) * 0.4);   // and shudders as it catches
  if (zs !== 1) c.scale(zs, zs);
  const sp = carSprite(v.type, v.color, v.wreck);
  c.drawImage(sp, -sp.width / SPR / 2, -sp.height / SPR / 2, sp.width / SPR, sp.height / SPR);
  if (!v.wreck && v.hp < v.maxHp * 0.94) drawDamage(c, v);
  if (!v.wreck) {
    if ((t.bike || v.type === 'jetski') && (v.npc || v === P.veh)) {   // the rider
      const me = v === P.veh;
      const rx = t.pedal ? -2 : -3;
      if (t.pedal && Math.abs(v.speed) > 12) { const k = Math.sin(G.time * (5 + Math.abs(v.speed) * 0.04) + v.id) * 2.2; c.fillStyle = '#2b2d33'; c.fillRect(-1 + k, -5.4, 2.4, 1.8); c.fillRect(-1 - k, 3.6, 2.4, 1.8); }   // the feet go round
      c.save(); c.translate(rx, 0); c.scale(FIG, FIG); figure(c, me ? S.look : riderLook(v), { ride: true }); c.restore();   // the same size as on foot
    }
    if (v.flash > 0) { c.globalAlpha = Math.min(0.6, v.flash * 4); c.fillStyle = '#fff'; rr(c, -hl, -hw, t.len, t.wid, 5); c.fill(); c.globalAlpha = 1; }
    if (isCop(v) && v.type !== 'pboat') {
      const on = v.siren && Math.floor(G.time * 6) % 2 === 0;
      c.fillStyle = v.siren ? (on ? '#ff3b30' : '#5a1a16') : '#a32a23'; c.fillRect(-4, -hw + 3, 5, hw - 4);
      c.fillStyle = v.siren ? (on ? '#12306e' : '#3d8bff') : '#2a57b0'; c.fillRect(-4, 1, 5, hw - 4);
    }
    if (v.alarmT > 0 && alarmOn(v)) {   // the alarm blinks all four indicators (their glow is drawn after the night pass)
      c.fillStyle = '#ffae1a'; c.strokeStyle = 'rgba(42,39,64,.75)'; c.lineWidth = 1;
      for (const [x, y] of [[hl - 5, -hw + 1], [hl - 5, hw - 5], [-hl + 1, -hw + 1], [-hl + 1, hw - 5]]) { c.fillRect(x, y, 4, 4); c.strokeRect(x, y, 4, 4); }
    }
    const bk = v.ai && v.ai.blink;   // a traffic car's turn signal (planTraffic and trafficAI in 09-ai.js), at the front and back corner of that side
    if (bk && G.time * 1.5 % 1 < 0.5) {
      const y = bk > 0 ? hw - 2.8 : -hw - 0.2;
      c.fillStyle = INK; c.fillRect(hl - 8.7, y - 0.7, 5.4, 4.4); c.fillRect(-hl + 0.8, y - 0.7, 5.4, 4.4);
      c.fillStyle = '#ff9412'; c.fillRect(hl - 8, y, 4, 3); c.fillRect(-hl + 1.5, y, 4, 3);
    }
    if (v.in.thr < 0 && v.speed > 20 && !t.boat) { c.fillStyle = '#ff5a4d'; c.fillRect(-hl, -hw + 2, 2.5, Math.min(5, t.wid - 4)); if (!t.bike) c.fillRect(-hl, hw - 7, 2.5, 5); }
    if (v.boost > 0) { const f = 10 + rnd() * 12; c.fillStyle = '#7fd4ff'; c.beginPath(); c.moveTo(-hl, -3.5); c.lineTo(-hl - f, 0); c.lineTo(-hl, 3.5); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-hl, -1.6); c.lineTo(-hl - f * 0.5, 0); c.lineTo(-hl, 1.6); c.closePath(); c.fill(); }
  }
  c.restore();
}

// ---- cosmetic damage -----------------------------------------------------------------
// The worse a car's health, the worse it looks (k, 0 new to 1 scrap): scratches first, then dents where it was hit
// (v.dents, from dentAt in 08-vehicles.js; a car that was never seen hit, out of the garage say, gets them from its
// id), bare primer, a cracked windscreen, a headlight out and at last a bumper hanging off one corner, which
// scrapes sparks at speed (stepVehicle). Bikes only scratch; boats and bicycles show nothing. Drawn every frame
// over the cached sprite, in the car's own frame, and only for a car that has lost some health. What happens to the
// body stays on the body and what happens to the glass on the glass (cabinOf): cracks used to run over the hood and
// the roof, and dents and scratches over the windows, which the user found off.
const HANG_K = 0.62;   // past this much damage a bumper hangs off
// The end a loose bumper hangs from: the one that took the harder blows, else the back.
const bumperEnd = v => { let f = 0, r = 0; for (const d of v.dents || []) if (d.x > v.t.len * 0.3) f += d.s; else if (d.x < -v.t.len * 0.3) r += d.s; return f > r ? 1 : -1; };
function drawDamage(c, v) {
  const t = v.t;
  if (t.pedal || t.boat) return;
  const k = clamp(1 - v.hp / v.maxHp, 0, 1), hl = t.len / 2, hw = t.wid / 2, H = n => thash(v.id, n), u = (h, a, b) => a + (b - a) * (h % 1000) / 1000;
  const cab = cabinOf(v.type), in0 = cab && (cab.bed ? -hl + 3 : cab.x0), nose = v.type === 'super' || t.ev ? 7 : 4, tail = t.ev ? 4.5 : 2.4;
  c.save(); c.beginPath();
  if (cab) {   // the body with its cut corners (paperBody), without the cabin and the bed of a pickup
    c.moveTo(-hl + tail, -hw); c.lineTo(hl - nose, -hw); c.lineTo(hl, -hw * 0.6); c.lineTo(hl, hw * 0.6); c.lineTo(hl - nose, hw); c.lineTo(-hl + tail, hw); c.lineTo(-hl, hw * 0.71); c.lineTo(-hl, -hw * 0.71); c.closePath();
    c.rect(in0, -cab.hy, cab.x1 - in0, cab.hy * 2); c.clip('evenodd');
  } else { c.rect(-hl, -hw, t.len, t.wid); c.clip(); }
  // scratches along the sides: bare metal with a dark edge
  c.lineCap = 'round';
  for (let i = 0, n = Math.floor(k * 10); i < n; i++) {
    const h = H(i + 11), side = h & 1 ? 1 : -1, x0 = u(h >>> 3, -hl + 4, hl - 12), l = u(h >>> 7, 5, 14), door = cab && x0 + l > in0 && x0 < cab.x1;
    const y0 = side * (door ? u(h >>> 13, hw - 2, hw - 0.9) : u(h >>> 13, hw * 0.4, hw - 1)), dy = u(h >>> 17, -1.6, 1.6) * (door ? 0.3 : 1);
    c.strokeStyle = 'rgba(30,28,36,.3)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x0, y0 + 0.5); c.lineTo(x0 + l, y0 + dy + 0.5); c.stroke();
    c.strokeStyle = 'rgba(255,250,236,.62)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + l, y0 + dy); c.stroke();
  }
  if (t.bike) { c.restore(); return; }
  if (k > 0.4) for (let i = 0; i < (k > 0.7 ? 3 : 1); i++) {   // bare primer where the paint came off
    const h = H(i + 41), y = u(h >>> 11, -hw * 0.6, hw * 0.6), r = u(h >>> 5, 2, 3.6);
    const hood = cab ? hl - cab.x1 - 8 : 0, boot = cab ? in0 + hl - 7 : hl * 1.3, x = u(h, 0, 1) * (Math.max(0, hood) + Math.max(0, boot)) < hood ? u(h >>> 3, cab.x1 + 3, hl - 5) : u(h >>> 3, -hl + 4, -hl + 4 + Math.max(0, boot));   // on the hood or the boot, by their length
    c.fillStyle = 'rgba(150,152,158,.55)'; c.beginPath();
    for (let j = 0; j < 6; j++) { const a = j * TAU / 6, q = r * (0.7 + ((h >>> (j * 3)) & 7) / 14); if (j) c.lineTo(x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q); else c.moveTo(x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q); }
    c.closePath(); c.fill();
  }
  let D = v.dents;
  if (!D || !D.length) D = v.oldDents || (v.oldDents = [0, 1, 2].map(i => { const h = H(i + 61), e = h & 3, a = u(h >>> 4, -0.7, 0.7); return { x: e < 2 ? (e ? hl : -hl) : a * hl, y: e < 2 ? a * hw : (e === 2 ? hw : -hw), s: 14, h }; }));
  for (const d of D) {
    if (d.s < 5) {   // a bullet hole
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(d.x * 0.92, d.y * 0.86, 1.7, 0, TAU); c.fill();
      c.fillStyle = '#15181f'; c.beginPath(); c.arc(d.x * 0.92, d.y * 0.86, 1.1, 0, TAU); c.fill();
      continue;
    }
    const depth = clamp(d.s / 22, 0.35, 1.4) * (0.45 + k), r = Math.min(10, 2.4 + 5 * depth), h = d.h, cx = d.x - Math.sign(d.x) * (Math.abs(d.x) >= hl - 0.1 ? r * 0.25 : 0), cy = d.y - Math.sign(d.y) * (Math.abs(d.y) >= hw - 0.1 ? r * 0.25 : 0);
    c.fillStyle = 'rgba(16,20,30,.4)'; c.beginPath();
    for (let j = 0; j < 8; j++) { const a = j * TAU / 8 + (h & 7) * 0.1, q = r * (0.55 + ((h >>> (j * 3)) & 7) / 12); if (j) c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); else c.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,250,236,.4)'; c.lineWidth = 0.7; c.beginPath();
    for (let j = 0; j < 3; j++) { const a = ((h >>> (j * 5 + 2)) & 31) / 31 * TAU; c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); }
    c.stroke();
    // the edge of the body pushed in: a ragged dark line along it
    c.strokeStyle = 'rgba(16,20,30,.55)'; c.lineWidth = 1.2; c.beginPath();
    const along = Math.abs(d.x) >= hl - 0.1;
    for (let j = -2; j <= 2; j++) { const o = j * r * 0.45, z = ((h >>> (j + 8)) & 1) * 1.2 + 0.6; const x = along ? d.x - Math.sign(d.x) * z : d.x + o, y = along ? d.y + o : d.y - Math.sign(d.y) * z; if (j === -2) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke();
  }
  c.restore();
  if (k > 0.5) {   // a headlight out, on the side that hit something if the front did
    let side = H(91) & 1 ? 1 : -1;
    for (const d of D) if (d.x > hl * 0.5 && d.s >= 5) { side = Math.sign(d.y) || side; break; }
    c.fillStyle = '#2b2620'; c.fillRect(hl - 3.2, side > 0 ? hw - 7.2 : -hw + 2.3, 2.8, 4.9);
    c.fillStyle = 'rgba(255,242,179,.7)'; c.fillRect(hl - 2.6, side > 0 ? hw - 6 : -hw + 3, 0.8, 0.8); c.fillRect(hl - 1.6, side > 0 ? hw - 4.2 : -hw + 4.6, 0.7, 0.7);
  }
  if (k > 0.35 && cab && cab.w0 != null) {   // stones through the windscreen: stars of cracks, cut to the glass
    c.save(); c.beginPath(); c.moveTo(cab.w0, -cab.hy); c.lineTo(cab.x1 - 1.5, -cab.hy); c.lineTo(cab.x1, cab.hy); c.lineTo(cab.w0, cab.hy); c.closePath(); c.clip();
    for (let i = 0; i < (k > 0.68 ? 2 : 1); i++) {
      const h = H(81 + i * 7), y = (i ? -1 : 1) * (H(79) & 1 ? 1 : -1) * u(h, 0.12, 0.7) * cab.hy, x = (cab.w0 + cab.x1) / 2 - 0.4;
      c.strokeStyle = 'rgba(236,246,255,.8)'; c.lineWidth = 0.45; c.beginPath();
      for (let j = 0; j < 7; j++) {   // longest across the car, as the glass is, and each with a kink in it
        const a = j * TAU / 7 + (h & 15) * 0.2, l = 2.2 + ((h >>> (j * 2)) & 3) * 0.9 + k * 2.4, q = a + (((h >>> (j + 9)) & 3) - 1.5) * 0.22;
        c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.55); c.lineTo(x + Math.cos(q) * l * 0.7, y + Math.sin(q) * l);
      }
      c.stroke(); c.fillStyle = 'rgba(236,246,255,.9)'; c.beginPath(); c.arc(x, y, 0.75, 0, TAU); c.fill();
    }
    c.restore();
  }
  if (k > HANG_K) {   // the bumper, off at one corner, swinging as the car moves
    const e = bumperEnd(v), cs = H(97) & 1 ? 1 : -1, x = e * (hl - 0.5), y = cs * (hw - 1.5), sw = clamp(Math.abs(v.speed) / 200, 0, 1);
    const a = 0.14 + 0.25 * (k - HANG_K) + sw * 0.07 * Math.sin(G.time * 19 + v.id);
    c.save(); c.translate(x, y); c.rotate(cs * e * a);
    c.fillStyle = shade(v.color, -0.5); rr(c, e > 0 ? -1 : -1.2, -cs * t.wid * 0.78, 2.2, cs * t.wid * 0.78, 1); c.fill();
    c.restore();
  }
}

// The lock you are picking (G.pick, pickLock in 11-player.js): a padlock by the driver's door in a ring that fills
// with each press and drains when you stop. It jumps at each press.
function drawPick(c, pk) {
  const v = pk.v, d = sidePos(v, 1), j = pk.jig > 0 ? Math.sin(pk.jig * 90) * 1.6 : 0, x = (v.x + d.x) / 2 + j, y = (v.y + d.y) / 2 - 2, R = 11;
  c.fillStyle = INK + 'd0'; c.beginPath(); c.arc(x, y, R + 3, 0, TAU); c.fill();
  c.lineWidth = 3; c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,248,234,.22)'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
  c.strokeStyle = pk.k > 0.75 ? '#7fe08a' : ROUTE; c.beginPath(); c.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + TAU * pk.k); c.stroke();
  c.strokeStyle = '#fff8ea'; c.lineWidth = 1.7; c.beginPath(); c.arc(x, y - 2.5, 3, Math.PI, 0); c.stroke();   // the shackle
  c.fillStyle = '#fff8ea'; rr(c, x - 4.5, y - 2.5, 9, 7, 1.5); c.fill();
  c.fillStyle = INK; c.fillRect(x - 0.7, y - 0.5, 1.4, 2.8);
}

// ---- things with a height ----------------------------------------------------------
// Fountains, lamp posts and street furniture stand up off the ground in three ways at once, so that they still do
// with the 3D view off (G.depthK 0) and at night: a short shadow down and to the right (the paper's, as the buildings
// cast, in castShadow), the top cut out again and lifted up and to the left of the side (LIFT, like the layers of a
// car's body), and the parts that are high leaning away from the middle of the view as roofs do (LEAN per px of
// height and of distance, the toll booth's TOLL_KZ). The user found the fountain flat.
const LEAN = 0.0006, LIFT_X = -0.1, LIFT_Y = -0.2;
const STONE = '#c9bb9c', STONE_D = '#8f8371';
const _up = { x: 0, y: 0 };
function upAt(x, y, h) { const k = h * LEAN * G.depthK; _up.x = x + (x - G.cam.x) * k + LIFT_X * h; _up.y = y + (y - G.cam.y) * k + LIFT_Y * h; return _up; }
// A drum from height h0 to h1 of radius r: its side as the hull of the two end circles, then its top.
function drum(c, x, y, r, h0, h1, side, top) {
  const a = upAt(x, y, h0), ax = a.x, ay = a.y, b = upAt(x, y, h1), dx = b.x - ax, dy = b.y - ay, l = Math.hypot(dx, dy);
  c.fillStyle = side; c.beginPath(); c.arc(ax, ay, r, 0, TAU); c.fill(); grainPath(c, ax - x, ay - y);
  if (l > 0.2) { const nx = -dy / l * r, ny = dx / l * r; c.beginPath(); c.moveTo(ax + nx, ay + ny); c.lineTo(b.x + nx, b.y + ny); c.lineTo(b.x - nx, b.y - ny); c.lineTo(ax - nx, ay - ny); c.closePath(); c.fill(); grainPath(c, ax - x, ay - y); }
  if (top) { c.fillStyle = top; c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill(); grainPath(c, b.x - x, b.y - y); }
  return b;
}
// The shadow of something h px tall standing at (x, y): the shape again, moved by the sun (fill or stroke it).
const shadowAt = (sun, h) => { _up.x = sun.sx * h / 6; _up.y = sun.sy * h / 6; return _up; };
function lampFoot(c, l, sun, shK, day) {
  if (day > 0.05) {
    const o = shadowAt(sun, 44);
    c.strokeStyle = shK; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.x + o.x, l.y + o.y); c.stroke();
    c.fillStyle = shK; c.beginPath(); c.arc(l.x + o.x, l.y + o.y, 3, 0, TAU); c.fill();
  }
  c.fillStyle = '#2c2e36'; c.beginPath(); c.arc(l.x, l.y, 3, 0, TAU); c.fill();
}
function lampPost(c, l) {
  const t = upAt(l.x, l.y, 44), tx = t.x, ty = t.y;
  c.strokeStyle = '#2c2e36'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(tx, ty); c.stroke();
  c.fillStyle = '#2c2e36'; c.beginPath(); c.arc(tx, ty, 3.2, 0, TAU); c.fill(); grainPath(c, tx - l.x, ty - l.y);
  c.fillStyle = '#e9d9a0'; c.beginPath(); c.arc(tx - 0.3, ty - 0.4, 1.7, 0, TAU); c.fill();
}
const PROP_H = { hydrant: 7, bin: 9, box: 11, cone: 6, bench: 6 };
function drawProp(c, k, sun, shK, day) {
  const x = k.x, y = k.y, h = PROP_H[k.k] || 6;
  if (day > 0.05) {
    const o = shadowAt(sun, h); c.fillStyle = shK;
    if (k.k === 'bench') { rr(c, x - 9 + o.x, y - 3.5 + o.y, 18, 7, 1.5); c.fill(); }
    else if (k.k === 'box') { rr(c, x - 4.5 + o.x, y - 4.5 + o.y, 9, 9, 2.5); c.fill(); }
    else { c.beginPath(); c.arc(x + o.x, y + o.y, k.k === 'cone' ? 3.5 : KNOCK_R[k.k] || 5, 0, TAU); c.fill(); }
  }
  if (k.k === 'hydrant') {
    const t = drum(c, x, y, 4.2, 0, 5, '#8e2720', '#c4372c');
    c.fillStyle = '#8e2720'; c.fillRect(t.x - 5.6, t.y - 1.1, 11.2, 2.2);   // the outlets either side
    const cap = upAt(x, y, 7); c.fillStyle = '#e8695e'; c.beginPath(); c.arc(cap.x, cap.y, 2.2, 0, TAU); c.fill();
  } else if (k.k === 'bin') {
    const t = drum(c, x, y, 5, 0, 9, '#26382f', '#3d5a4a');
    c.fillStyle = '#1b2822'; c.beginPath(); c.arc(t.x, t.y, 3.1, 0, TAU); c.fill();
  } else if (k.k === 'box') {   // a post box: a box with its side showing, a slot on the lid
    const t = upAt(x, y, 11), tx = t.x, ty = t.y;
    c.fillStyle = '#1d3f80'; rr(c, x - 4.5, y - 4.5, 9, 9, 2.5); c.fill(); grainPath(c);
    c.beginPath(); c.moveTo(x - 4.5, y - 2); c.lineTo(tx - 4.5, ty - 2); c.lineTo(tx + 4.5, ty + 2); c.lineTo(x + 4.5, y + 2); c.closePath(); c.fill(); grainPath(c);
    c.fillStyle = '#2a57b0'; rr(c, tx - 4.5, ty - 4.5, 9, 9, 2.5); c.fill(); grainPath(c, tx - x, ty - y); c.fillStyle = '#9cc0ee'; c.fillRect(tx - 3, ty - 1, 6, 1.6);
  } else if (k.k === 'bench') {   // slats on legs, and the back a little higher
    const s = upAt(x, y, 4), sx = s.x, sy = s.y;
    c.fillStyle = '#3c2a1a'; c.fillRect(x - 8, y - 3, 1.6, 6); c.fillRect(x + 6.4, y - 3, 1.6, 6);
    c.fillStyle = '#7a5a3a'; rr(c, sx - 9, sy - 3.5, 18, 7, 1.5); c.fill(); grainPath(c, sx - x, sy - y);
    c.strokeStyle = '#5c4129'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(sx - 8.5, sy - 1); c.lineTo(sx + 8.5, sy - 1); c.moveTo(sx - 8.5, sy + 1.4); c.lineTo(sx + 8.5, sy + 1.4); c.stroke();
    const b = upAt(x, y - 3, 8); c.fillStyle = '#5c4129'; rr(c, b.x - 9, b.y - 1.6, 18, 2.6, 1); c.fill(); grainPath(c, b.x - x, b.y - (y - 3));
  } else {   // a traffic cone
    c.fillStyle = '#b4561c'; c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill(); grainPath(c);
    const m = upAt(x, y, 3); c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(m.x, m.y, 3, 0, TAU); c.fill();
    const t = upAt(x, y, 6); c.fillStyle = '#e8792b'; c.beginPath(); c.arc(t.x, t.y, 1.5, 0, TAU); c.fill();
  }
}
// A photo spot (13-postcards.js): a tripod with an instant camera on it, turned to the place, on a dashed ring that
// says where to stand. It goes when the picture is taken.
const PHOTO_INK = '#ae3528';
function drawPhotoSpots(c, vis, sun, shK, day, pulse) {
  if (!spotsOn() || G.state !== 'play') return;
  for (const e of cardsHere()) {
    const sp = e.spot;
    if (!sp || S.cards[e.c.id] || !vis(sp.x, sp.y, 40)) continue;
    const x = sp.x, y = sp.y, H = 18, feet = [0, 1, 2].map(i => { const fa = sp.a + Math.PI + (i - 1) * 2.1; return [x + Math.cos(fa) * 9, y + Math.sin(fa) * 9]; });
    c.fillStyle = PHOTO_INK; c.globalAlpha = 0.16 + 0.1 * pulse; c.beginPath(); c.arc(x, y, 24, 0, TAU); c.fill();
    c.globalAlpha = 0.9; c.strokeStyle = PHOTO_INK; c.lineWidth = 2.5; c.setLineDash([7, 6]); c.lineDashOffset = -G.time * 12; c.beginPath(); c.arc(x, y, 24, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    if (day > 0.05) {   // the legs and the camera, laid along the sun
      const o = shadowAt(sun, H), ox = o.x, oy = o.y;
      c.strokeStyle = shK; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); for (const f of feet) { c.moveTo(f[0], f[1]); c.lineTo(x + ox, y + oy); } c.stroke();
      c.fillStyle = shK; c.save(); c.translate(x + ox, y + oy); c.rotate(sp.a); rr(c, -6, -7.5, 12, 15, 2.5); c.fill(); c.restore();
    }
    const top = upAt(x, y, H), tx = top.x, ty = top.y;
    c.strokeStyle = '#2d3340'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (const f of feet) { c.moveTo(f[0], f[1]); c.lineTo(tx, ty); } c.stroke();
    c.save(); c.translate(tx, ty); c.rotate(sp.a);
    c.fillStyle = '#fff8ea'; rr(c, -6, -7.5, 12, 15, 2.5); c.fill(); grainPath(c);       // the body, seen from above, its lens to the place
    c.fillStyle = INK; c.fillRect(-6, -7.5, 3.4, 15);                                    // the dark back, where the print comes out
    c.fillStyle = '#2d3340'; rr(c, 5.2, -4, 4.4, 8, 1.5); c.fill();                     // the lens
    c.fillStyle = PHOTO_INK; c.fillRect(-1.5, -7.5, 4, 2.8);                             // the shutter button
    c.restore();
  }
}
// A fountain: a stone basin with the water lying lower than its rim (the rim's shadow falls across it), a column up
// the middle to a bowl that spills over all round, a jet out of the top and rings on the water where it lands.
function drawFountain(c, f, sun) {
  const x = f.x, y = f.y, t = G.time, day = 1 - sun.night, shK = castShadow(sun);
  if (day > 0.05) { const o = shadowAt(sun, 9); c.fillStyle = shK; c.beginPath(); c.arc(x + o.x, y + o.y, 18.5, 0, TAU); c.fill(); }
  c.fillStyle = INK; c.beginPath(); c.arc(x, y, 18.6, 0, TAU); c.fill();
  const rim = drum(c, x, y, 18, 0, 9, STONE_D, COL.white), rx = rim.x, ry = rim.y;
  c.strokeStyle = STONE_D; c.lineWidth = 0.8; c.beginPath(); c.arc(rx, ry, 15, 0, TAU); c.stroke();
  const w = upAt(x, y, 5), wx = w.x, wy = w.y;
  c.save(); c.beginPath(); c.arc(wx, wy, 14, 0, TAU); c.clip();
  c.fillStyle = COL.water; c.fillRect(wx - 15, wy - 15, 30, 30);
  for (let i = 0; i < 3; i++) {   // rings spread from where the bowl spills
    const ph = (t * 0.45 + i / 3) % 1; c.strokeStyle = 'rgba(220,244,244,' + (0.55 * (1 - ph)).toFixed(3) + ')'; c.lineWidth = 1;
    c.beginPath(); c.arc(wx, wy, 9.5 + ph * 4.5, 0, TAU); c.stroke();
  }
  c.fillStyle = 'rgba(23,56,67,.32)'; c.beginPath(); c.arc(wx, wy, 16, 0, TAU); c.arc(wx + 2.4, wy + 3.4, 14, 0, TAU, true); c.fill();   // the rim's shadow on the water
  if (day > 0.05) { const o = shadowAt(sun, 18); c.strokeStyle = shK; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + o.x, wy + o.y); c.stroke(); }
  c.restore();
  drum(c, x, y, 3.6, 5, 17, STONE_D, STONE);   // the column
  drum(c, x, y, 8.4, 16, 19, STONE_D, COL.white);   // the bowl
  const b = upAt(x, y, 19), bx = b.x, by = b.y;
  c.fillStyle = '#8fd3ee'; c.beginPath(); c.arc(bx, by, 6.6, 0, TAU); c.fill();
  // the water that spills over the edge of the bowl into the basin, running down
  c.strokeStyle = 'rgba(226,247,247,.75)'; c.lineWidth = 1.2; c.setLineDash([2.5, 2.5]); c.lineDashOffset = -t * 18;
  c.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = i * TAU / 14 + 0.2, ca = Math.cos(a), sa = Math.sin(a), p0 = upAt(x + ca * 8.6, y + sa * 8.6, 18), x0 = p0.x, y0 = p0.y, p1 = upAt(x + ca * 11, y + sa * 11, 5);
    c.moveTo(x0, y0); c.lineTo(p1.x, p1.y);
  }
  c.stroke(); c.setLineDash([]);
  // the jet: a spout, a column of water and the drops that fall back into the bowl
  const sp = drum(c, x, y, 1.6, 19, 22, STONE_D, STONE), sx = sp.x, sy = sp.y, top = upAt(x, y, 34);
  c.strokeStyle = 'rgba(233,251,246,.7)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(top.x, top.y); c.stroke();
  c.fillStyle = '#e9fbf6';
  for (let i = 0; i < 10; i++) {
    const ph = (t * 1.3 + i * 0.37) % 1, a = i * TAU / 10 + 0.3, r = 1 + ph * 6, h = 33 - 14 * ph * ph, d = upAt(x + Math.cos(a) * r, y + Math.sin(a) * r, h);
    c.beginPath(); c.arc(d.x, d.y, 1.1, 0, TAU); c.fill();
  }
}

// ---- under a bridge ---------------------------------------------------------------
// A boat or a swimmer under a bridge is drawn straight after the ground, and the deck is laid over it again from
// the ground chunks, so that it passes under: the lines, marks, people and cars on the deck stay on top, and the
// whole of it is hidden alike, head and all. A dark shape on the deck shows where it is.
const _deck = [], _deckQ = { x: 0, y: 0, r: 0 };
function deckOver(x, y, r, a) {   // the bridge tiles within r of (x, y), into _deck; a: the way a boat points
  _deck.length = 0; _deckQ.x = x; _deckQ.y = y; _deckQ.r = r;
  for (let ty = Math.floor((y - r) / TILE); ty <= Math.floor((y + r) / TILE); ty++) for (let tx = Math.floor((x - r) / TILE); tx <= Math.floor((x + r) / TILE); tx++) if (W.tile(tx, ty) === T.BRIDGE) _deck.push(tx, ty);
  if (!_deck.length) return false;
  const k = r * 0.75, cx = Math.cos(a || 0) * k, cy = Math.sin(a || 0) * k;   // round a country road's deck the bridge tiles are water: under it only if a part of it is
  return deckAt(x, y) || deckAt(x + cx, y + cy) || deckAt(x - cx, y - cy) || deckAt(x - cy, y + cx) || deckAt(x + cy, y - cx);
}
// The ground chunks again over what is under a deck, cut to the decks there as they are drawn, with the side that
// hangs under them: a town street's bridge tiles, a country road's deck (deckSpans).
function deckCover(c, shape) {
  const { x, y, r } = _deckQ, m = r + 2 * TILE;
  c.save(); c.beginPath();
  for (let i = 0; i < _deck.length; i += 2) if (bridgeKind(_deck[i], _deck[i + 1]) === 2) c.rect(_deck[i] * TILE, _deck[i + 1] * TILE, TILE + DECK_G * DROP_X, TILE + DECK_G * DROP_Y);
  const ci = Math.floor(y / CPX) * W.CW + Math.floor(x / CPX);
  for (const e of W.cE[ci] || []) for (const { pts } of deckSpans(e)) {
    if (!pts.some(p => Math.abs(p.x - x) < m && Math.abs(p.y - y) < m)) continue;
    const w = deckWidth(e);
    for (const g of [0, DECK_G]) {
      pts.forEach((p, i) => { const d = Math.min(p.h, g); if (i) c.lineTo(p.x + p.nx * w + d * DROP_X, p.y + p.ny * w + d * DROP_Y); else c.moveTo(p.x + p.nx * w + d * DROP_X, p.y + p.ny * w + d * DROP_Y); });
      for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i], d = Math.min(p.h, g); c.lineTo(p.x - p.nx * w + d * DROP_X, p.y - p.ny * w + d * DROP_Y); }
      c.closePath();
    }
  }
  c.clip();
  for (let cy = Math.floor((y - r) / CPX); cy <= Math.floor((y + r) / CPX); cy++) for (let cx = Math.floor((x - r) / CPX); cx <= Math.floor((x + r) / CPX); cx++) {
    const e = chunkCache.get(cy * 64 + cx);
    if (e) c.drawImage(e.cv, cx * CPX, cy * CPX, CPX + 0.5, CPX + 0.5); else { c.fillStyle = COL.bridge; c.fillRect(cx * CPX, cy * CPX, CPX, CPX); }
  }
  c.fillStyle = 'rgba(20,32,48,.3)'; shape(); c.fill(); c.restore();
}
function drawUnder(c, x0, y0, x1, y1) {
  const vis = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  for (const v of G.vehicles) {
    v.under = false;
    if (!v.t.boat || v.z > 6 || !vis(v.x, v.y, 90) || !deckOver(v.x, v.y, v.t.len / 2 + 6, v.a)) continue;
    v.under = true; drawVehicle(c, v);
    deckCover(c, () => { c.translate(v.x, v.y); c.rotate(v.a); rr(c, -v.t.len / 2, -v.t.wid / 2, v.t.len, v.t.wid, 5); });
  }
  P.under = !P.veh && P.swim && !P.dead && G.state === 'play' && deckOver(P.x, P.y, 24);
  if (P.under) { drawPed(c, P); deckCover(c, () => { c.beginPath(); c.ellipse(P.x, P.y, 11, 11, 0, 0, TAU); }); }
}
function render() {
  const c = ctx, cam = G.cam, vw = G.vw, vh = G.vh, z = cam.zoom, sun = sunState();
  const dpr = G.dpr, sx = vw / 2 + (G.shx - cam.x) * z, sy = vh / 2 + (G.shy - cam.y) * z;
  const worldView = () => c.setTransform(dpr * z, 0, 0, dpr * z, sx * dpr, sy * dpr);
  G.night = sun.night; G.chunkBudget = G.warm > 0 ? 99 : 2; if (G.warm > 0) G.warm--;
  c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  c.fillStyle = COL.deep; c.fillRect(0, 0, vw, vh);
  worldView();
  const x0 = cam.x - vw / 2 / z - 8, y0 = cam.y - vh / 2 / z - 8, x1 = cam.x + vw / 2 / z + 8, y1 = cam.y + vh / 2 / z + 8;
  const cx0 = Math.floor(x0 / CPX), cy0 = Math.floor(y0 / CPX), cx1 = Math.floor(x1 / CPX), cy1 = Math.floor(y1 / CPX);
  // ground: nearest missing chunks are drawn first; the rest show the overview map until their turn
  const miss = [];
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    if (cx < 0 || cy < 0 || cx >= W.CW || cy >= W.CHH) continue;
    const e = chunkCache.get(cy * 64 + cx);
    if (e) { e.used = G.frame; c.drawImage(e.cv, cx * CPX, cy * CPX, CPX + 0.5, CPX + 0.5); } else miss.push([Math.hypot((cx + 0.5) * CPX - cam.x, (cy + 0.5) * CPX - cam.y), cx, cy]);
  }
  miss.sort((a, b) => a[0] - b[0]); G.miss = miss.length > 0;
  for (const [, cx, cy] of miss) {
    const im = getChunk(cx, cy);
    if (im) c.drawImage(im, cx * CPX, cy * CPX, CPX + 0.5, CPX + 0.5);
    else c.drawImage(mapCv, cx * CH * MAPS, cy * CH * MAPS, CH * MAPS, CH * MAPS, cx * CPX, cy * CPX, CPX + 0.5, CPX + 0.5);
  }
  drawUnder(c, x0, y0, x1, y1);   // boats and swimmers under a bridge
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
    for (const b of _blds) if (b.style === 'light') { const gx = (b.x + b.w / 2) * TILE, gy = (b.y + b.h / 2) * TILE; c.moveTo(gx + 36, gy); c.arc(gx, gy, 36, 0, TAU); } else c.rect(b.x * TILE + 2, b.y * TILE + 2, b.w * TILE - 4, b.h * TILE - 4);
    c.clip('evenodd'); c.beginPath();
    for (const b of _blds) {
      const ox = sun.sx * b.ht, oy = sun.sy * b.ht, X = b.x * TILE, Y = b.y * TILE, X2 = X + b.w * TILE, Y2 = Y + b.h * TILE;
      if (b.style === 'light') {   // a round tower: its base, its top and the band between them
        const gx = (X + X2) / 2, gy = (Y + Y2) / 2, l = Math.hypot(ox, oy) || 1, nx = -oy / l, ny = ox / l;
        c.moveTo(gx + 33, gy); c.arc(gx, gy, 33, 0, TAU); c.moveTo(gx + ox + 24, gy + oy); c.arc(gx + ox, gy + oy, 24, 0, TAU);
        c.moveTo(gx + nx * 33, gy + ny * 33); c.lineTo(gx + ox + nx * 24, gy + oy + ny * 24); c.lineTo(gx + ox - nx * 24, gy + oy - ny * 24); c.lineTo(gx - nx * 33, gy - ny * 33); c.closePath();
        continue;
      }
      if (ox >= 0 && oy >= 0) { c.moveTo(X, Y); c.lineTo(X2, Y); c.lineTo(X2 + ox, Y + oy); c.lineTo(X2 + ox, Y2 + oy); c.lineTo(X + ox, Y2 + oy); c.lineTo(X, Y2); }
      else if (ox < 0 && oy >= 0) { c.moveTo(X, Y); c.lineTo(X2, Y); c.lineTo(X2, Y2); c.lineTo(X2 + ox, Y2 + oy); c.lineTo(X + ox, Y2 + oy); c.lineTo(X + ox, Y + oy); }
      else if (ox >= 0) { c.moveTo(X, Y); c.lineTo(X + ox, Y + oy); c.lineTo(X2 + ox, Y + oy); c.lineTo(X2 + ox, Y2 + oy); c.lineTo(X2, Y2); c.lineTo(X, Y2); }
      else { c.moveTo(X + ox, Y + oy); c.lineTo(X2 + ox, Y + oy); c.lineTo(X2, Y); c.lineTo(X2, Y2); c.lineTo(X, Y2); c.lineTo(X + ox, Y2 + oy); }
      c.closePath();
    }
    c.fillStyle = castShadow(sun); c.fill(); c.restore();
  }

  // decals
  for (const d of G.decals) {
    if (!vis(d.x, d.y, 60)) continue;
    if (d.k === 0) { c.strokeStyle = 'rgba(12,21,32,' + (0.48 * d.a) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x2, d.y2); c.stroke(); }
    else if (d.k === 3) { c.strokeStyle = 'rgba(235,250,250,' + (0.5 * d.a) + ')'; c.lineWidth = d.r; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x2, d.y2); c.stroke(); }
    else { c.fillStyle = d.k === 1 ? 'rgba(120,18,22,' + (0.55 * d.a) + ')' : 'rgba(14,12,12,' + (0.5 * d.a) + ')'; c.beginPath(); c.arc(d.x, d.y, d.r, 0, TAU); c.fill(); }
  }
  const wet = G.wet, lampK = sun.night > 0.1 ? sun.night : 0, carK = Math.max(lampK, G.rain * 0.55);   // drivers put their lights on in the rain
  if (wet > 0.02) drawWet(c, x0, y0, x1, y1, z, wet);
  // a wet road throws the lights back: a streak under every lamp, and in front of and behind every car
  if (wet > 0.05 && (lampK || carK > 0.05)) {
    c.globalCompositeOperation = 'lighter';
    if (lampK) { const gl = glowSprite('rgba(255,190,110,1)'); c.globalAlpha = 0.5 * lampK * wet; eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 120)) c.drawImage(gl, l.x - 24, l.y - 8, 48, 120); }); }
    const wh = glowSprite('rgba(255,236,190,1)'), rd = glowSprite('rgba(255,60,50,1)');
    for (const v of G.vehicles) {
      if (v.wreck || v.t.boat || v.t.pedal || v.z > 6 || !vis(v.x, v.y, 200) || (!v.npc && v !== P.veh)) continue;
      const hl2 = v.t.len / 2, wd = v.t.wid;
      c.save(); c.translate(v.x, v.y); c.rotate(v.a);
      c.globalAlpha = 0.42 * carK * wet; c.drawImage(wh, hl2 - 8, -wd * 0.75, 130, wd * 1.5);
      c.globalAlpha = (v.in.thr < 0 && v.speed > 20 ? 0.6 : 0.34) * carK * wet; c.drawImage(rd, -hl2 - 62, -wd * 0.7, 70, wd * 1.4);
      c.restore();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  drawGps(c);
  if (W.oldBridge && vis(W.oldBridge.x, W.oldBridge.y, 260)) drawOldBridge(c, sun, castShadow(sun), 1 - sun.night);
  // street lamps and furniture, standing up off the ground (drawProp)
  const shK = castShadow(sun);
  eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 30)) lampFoot(c, l, sun, shK, day); });
  eachChunk(W.cK, k => { if (!k.dead && vis(k.x, k.y, 14)) drawProp(c, k, sun, shK, day); });
  drawTollGround(c, vis, sun);
  // ground markers
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 4);
  for (const p of W.pois) {
    if (!vis(p.x, p.y, 60)) continue;
    if (hqHidden(p)) continue;
    c.fillStyle = POI[p.type].c; c.globalAlpha = 0.2 + 0.1 * pulse; c.beginPath(); c.arc(p.x, p.y, 24, 0, TAU); c.fill();
    c.globalAlpha = 0.9; c.strokeStyle = POI[p.type].c; c.lineWidth = 2.5; c.setLineDash([7, 6]); c.lineDashOffset = -G.time * 12; c.beginPath(); c.arc(p.x, p.y, 24, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  drawPhotoSpots(c, vis, sun, shK, day, pulse);
  drawEyes(c, vis);
  eachChunk(W.cR, r => { if (S.jumps[r.id] && vis(r.x, r.y, 40)) { c.fillStyle = '#9be7ad'; c.beginPath(); c.arc(r.x, r.y, 7, 0, TAU); c.fill(); c.strokeStyle = '#2a2740'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(r.x - 3.5, r.y); c.lineTo(r.x - 1, r.y + 3); c.lineTo(r.x + 4, r.y - 3); c.stroke(); } });
  if (G.quest) for (const m of G.quest.markers) {
    const mx = m.e ? m.e.x : m.x, my = m.e ? m.e.y : m.y;
    if (!vis(mx, my, 140)) continue;
    const col = jobMarkerColor(m.k), r = (m.e ? 28 : m.r) * (0.92 + 0.08 * pulse);
    c.fillStyle = col; c.globalAlpha = (0.16 + 0.1 * pulse) * (m.dim ? 0.4 : 1); c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
    c.globalAlpha = m.dim ? 0.4 : 1; c.beginPath(); c.arc(mx, my, r, 0, TAU);
    c.strokeStyle = INK + '99'; c.lineWidth = 5; c.stroke();
    c.strokeStyle = col; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1;
  }
  if (G.waypoint) { c.beginPath(); c.arc(G.waypoint.x, G.waypoint.y, 16 + pulse * 4, 0, TAU); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.strokeStyle = COL.white; c.lineWidth = 3; c.stroke(); }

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

  drawSaltmere(c, vis);
  for (const p of G.peds) if (p.dead && vis(p.x, p.y, 30)) drawPed(c, p);
  for (const p of G.peds) if (!p.dead && vis(p.x, p.y, 30)) drawPed(c, p);
  if (!P.veh && G.state === 'play' && !P.under) drawPed(c, P);

  for (const v of G.vehicles) if (!(v.z > 6) && !v.under && vis(v.x, v.y, 90)) drawVehicle(c, v);
  drawToll(c, vis, sun);
  if (G.pick && G.state === 'play') drawPick(c, G.pick);
  eachChunk(W.cP, f => { if (f.k === 'fountain' && vis(f.x, f.y, 40)) drawFountain(c, f, sun); });
  eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 30)) lampPost(c, l); });   // over the people and cars that pass under it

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
  drawGull(c, vis, sun);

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

  // Night, first layer: the whole frame takes a blue cast. The second layer, below, is the darkness that lamps
  // and headlights cut holes in. Let the road and the warm paper keep some contrast through both passes.
  // Dawn and dusk warm it instead, and rain cloud greys it. The three are one multiply.
  const gold = sun.gold * (1 - 0.6 * G.rain), cloud = G.rain;
  if (sun.night > 0.03 || gold > 0.02 || cloud > 0.02) {
    const k = sun.night, ch = (n, g, w) => Math.round((255 - n * k) * (1 - g * gold) * (1 - w * cloud));
    c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(' + ch(78, 0, 0.17) + ',' + ch(69, 0.1, 0.14) + ',' + ch(24, 0.24, 0.08) + ')'; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.globalCompositeOperation = 'source-over';
  }
  // the low sun itself: a haze of light from the side it stands on
  if (gold > 0.03) {
    const east = sun.h < 12, a = 0.2 * gold * (1 - 0.6 * sun.night), g = c.createLinearGradient(east ? x1 : x0, 0, east ? x1 - (x1 - x0) * 0.8 : x0 + (x1 - x0) * 0.8, 0);
    g.addColorStop(0, 'rgba(255,150,70,' + a.toFixed(3) + ')'); g.addColorStop(0.45, 'rgba(255,120,90,' + (a * 0.35).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,120,90,0)');
    c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.globalCompositeOperation = 'source-over';
  }
  // additive lights: sirens, muzzle flashes, lamps and windows at night
  c.globalCompositeOperation = 'lighter';
  for (const v of G.vehicles) if (v.siren && !v.wreck && vis(v.x, v.y, 100)) { const on = Math.floor(G.time * 6) % 2 === 0; c.globalAlpha = 0.5; c.drawImage(glowSprite(on ? 'rgba(255,60,50,1)' : 'rgba(60,120,255,1)'), v.x - 70, v.y - 70, 140, 140); }
  for (const p of G.particles) if (p.k === 'flash') { c.globalAlpha = p.life / p.max; c.drawImage(glowSprite('rgba(255,210,120,1)'), p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); }
  if (sun.night > 0.1) {
    c.globalAlpha = 0.26 * sun.night;
    const gl = glowSprite('rgba(255,190,110,1)');
    eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 120)) c.drawImage(gl, l.x - 110, l.y - 110, 220, 220); });
    if (W.toll && vis(W.toll.x, W.toll.y, 120)) c.drawImage(gl, W.toll.x - 110, W.toll.y - 110, 220, 220);   // the lamp over the toll booth
    for (const p of W.pois) if (vis(p.x, p.y, 80) && !hqHidden(p)) { c.globalAlpha = 0.22 * sun.night; c.drawImage(glowSprite(p.type === 'hq' ? 'rgba(255,70,60,1)' : p.type === 'safehouse' || p.type === 'motel' ? 'rgba(80,230,150,1)' : p.type === 'contact' || p.type === 'phone' || p.type === 'race' || p.type === 'event' ? 'rgba(255,205,60,1)' : 'rgba(90,150,255,1)'), p.x - 70, p.y - 70, 140, 140); }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';

  // night: darken the frame, cut holes where lamps and headlights reach
  if (sun.night > 0.03) {
    const lc = lightCtx, ls = 0.5, lw = lightCv.width, lh = lightCv.height;
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1; lc.clearRect(0, 0, lw, lh);
    lc.fillStyle = 'rgba(12,27,56,' + (0.36 * sun.night).toFixed(3) + ')'; lc.fillRect(0, 0, lw, lh);
    lc.globalCompositeOperation = 'destination-out';
    lc.translate(lw / 2, lh / 2); lc.scale(z * ls, z * ls); lc.translate(-cam.x + G.shx, -cam.y + G.shy);
    // Let the reflective strip keep some of its colour through the darkness.
    const lane = G.gps && routeAhead(G.gps.lane);
    if (lane && lane.length > 1) {
      lc.globalAlpha = 0.58; lc.strokeStyle = '#fff'; lc.lineWidth = 7; lc.lineJoin = lc.lineCap = 'round';
      pathPts(lc, lane); lc.stroke();
    }
    const hole = glowSprite('rgba(255,255,255,1)');
    lc.globalAlpha = 0.44; eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 120)) lc.drawImage(hole, l.x - 95, l.y - 95, 190, 190); });
    if (W.toll && vis(W.toll.x, W.toll.y, 120)) lc.drawImage(hole, W.toll.x - 95, W.toll.y - 95, 190, 190);
    lc.globalAlpha = 0.42; for (const p of W.pois) if (vis(p.x, p.y, 100)) lc.drawImage(hole, p.x - 70, p.y - 70, 140, 140);
    if (G.state === 'play') { lc.globalAlpha = 0.5; lc.drawImage(hole, P.x - 75, P.y - 75, 150, 150); }
    const cone = coneSprite();
    for (const v of G.vehicles) {
      if (v.wreck || !vis(v.x, v.y, 300) || (!v.npc && v !== P.veh)) continue;
      lc.save(); lc.translate(v.x, v.y); lc.rotate(v.a); lc.globalAlpha = 0.9; lc.drawImage(cone, v.t.len / 2 - 6, -90, 250, 180); lc.globalAlpha = 0.5; lc.drawImage(hole, -50, -50, 100, 100); lc.restore();
    }
    for (const s of W.sites) if (s.kind === 'lighthouse' && vis(s.x, s.y, 700)) {
      if (s.beams === 2) {   // Saltmere light: two beams on opposite sides of the lamp, the lantern on the step, the lamp room
        const sm = W.saltmere, top = saltLamp(sm);
        lc.save(); lc.translate(top.x, top.y); lc.rotate(G.time * 0.55); lc.globalAlpha = 0.85; lc.drawImage(cone, 0, -150, 640, 300); lc.rotate(Math.PI); lc.drawImage(cone, 0, -150, 640, 300); lc.restore();
        lc.globalAlpha = 0.6; lc.drawImage(hole, top.x - 40, top.y - 40, 80, 80); lc.drawImage(hole, sm.lantern.x - 70, sm.lantern.y - 70, 140, 140);
      } else { lc.save(); lc.translate(s.x, s.y); lc.rotate(G.time * 0.7); lc.globalAlpha = 0.85; lc.drawImage(cone, 0, -150, 640, 300); lc.restore(); }
    }
    if (hl) { lc.globalAlpha = 0.95; lc.drawImage(spotSprite('rgba(255,255,255,1)'), hl.sx - SPOT_R, hl.sy - SPOT_R, SPOT_R * 2, SPOT_R * 2); }   // the helicopter's searchlight
    if (W.oldBridge) { const lp = oldBridgeLamp(); if (lp.on && vis(lp.x, lp.y, 60)) { lc.globalAlpha = 0.5; lc.drawImage(hole, lp.x - 30, lp.y - 30, 60, 60); } }
    lc.globalAlpha = 0.6; for (const v of G.vehicles) if (v.alarmT > 0 && alarmOn(v) && !v.wreck && vis(v.x, v.y, 100)) lc.drawImage(hole, v.x - 60, v.y - 60, 120, 120);
    for (const p of G.particles) if (p.k === 'flash' || p.k === 'fire') { lc.globalAlpha = 0.8 * p.life / p.max; lc.drawImage(hole, p.x - 70, p.y - 70, 140, 140); }
    c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    c.drawImage(lightCv, 0, 0, vw, vh);
    // lit windows on the walls that face the camera
    if (_walls.length) {
      worldView();
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,214,130,' + (0.34 * sun.night).toFixed(3) + ')'; c.lineWidth = 2.5; c.lineCap = 'butt'; c.setLineDash([5, 9]);
      const w = _walls;
      for (let i = 0; i < w.length; i += 10) {
        const ht = w[i + 8]; c.lineDashOffset = w[i + 9]; c.beginPath();
        for (let f = 0; f < ht; f++) { const t = (f + 0.5) / ht; c.moveTo(lerp(w[i], w[i + 6], t), lerp(w[i + 1], w[i + 7], t)); c.lineTo(lerp(w[i + 2], w[i + 4], t), lerp(w[i + 3], w[i + 5], t)); }
        c.stroke();
      }
      c.setLineDash([]); c.globalCompositeOperation = 'source-over';
    }
  }
  // The helicopter's searchlight is a hole in the darkness above, and a pale pool drawn over the scene here, so
  // that it shows at dusk and dawn too. By day it is not drawn. stepHeli in 09-ai.js aims it.
  const spotK = hl ? Math.max(sun.night, sun.gold) : 0;
  if (spotK > 0.03 && vis(hl.sx, hl.sy, SPOT_R)) {
    worldView();
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 * spotK; c.drawImage(spotSprite('rgba(236,244,255,1)'), hl.sx - SPOT_R, hl.sy - SPOT_R, SPOT_R * 2, SPOT_R * 2);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  // Bloom: the lights themselves, drawn over the darkness so that they stay bright. A lamp is a hot point in
  // a soft halo, a car has two white points in front and two red ones behind, brighter when it brakes.
  if (lampK || carK > 0.05) {
    worldView();
    c.globalCompositeOperation = 'lighter';
    if (lampK) {
      const core = glowSprite('rgba(255,224,160,1)'), halo = 46 + 30 * G.rain;
      c.globalAlpha = 0.8 * lampK; eachChunk(W.cL, l => { if (!l.dead && vis(l.x, l.y, 60)) c.drawImage(core, l.x - halo / 2, l.y - halo / 2, halo, halo); });
      if (W.saltmere) drawSaltLights(c, vis, lampK);
    }
    const wh = glowSprite('rgba(255,244,214,1)'), rd = glowSprite('rgba(255,60,50,1)'), amber = glowSprite('rgba(255,150,30,1)'), cone = coneSprite();
    for (const v of G.vehicles) {
      if (v.wreck || v.t.pedal || !vis(v.x, v.y, 220) || (!v.npc && v !== P.veh)) continue;
      const hl2 = v.t.len / 2, hw2 = v.t.wid / 2, one = v.t.bike || v.t.boat, brake = v.in.thr < 0 && v.speed > 20, zs = v.z ? v.z * 0.3 : 0;
      c.save(); c.translate(v.x, v.y - zs); c.rotate(v.a);
      c.globalAlpha = 0.11 * lampK; c.drawImage(cone, hl2 - 4, -62, 170, 124);                           // the beam, faintly
      c.globalAlpha = 0.9 * carK;
      if (one) c.drawImage(wh, hl2 - 13, -11, 22, 22); else { c.drawImage(wh, hl2 - 14, -hw2 - 7, 22, 22); c.drawImage(wh, hl2 - 14, hw2 - 15, 22, 22); }
      if (!v.t.boat) {
        const r = brake ? 26 : 16; c.globalAlpha = (brake ? 1 : 0.75) * carK;
        if (one) c.drawImage(rd, -hl2 - r / 2 + 2, -r / 2, r, r); else { c.drawImage(rd, -hl2 - r / 2 + 2, -hw2 + 3 - r / 2, r, r); c.drawImage(rd, -hl2 - r / 2 + 2, hw2 - 3 - r / 2, r, r); }
      }
      if (v.ai && v.ai.blink && G.time * 1.5 % 1 < 0.5) { const y = v.ai.blink * (hw2 - 1.3); c.globalAlpha = 0.9 * carK; c.drawImage(amber, hl2 - 14, y - 8, 16, 16); c.drawImage(amber, -hl2 - 4.5, y - 8, 16, 16); }   // the turn signal
      c.restore();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  if (W.oldBridge && sun.night > 0.1) {   // the old lift bridge's lamp, still blinking
    const lp = oldBridgeLamp();
    if (lp.on && vis(lp.x, lp.y, 60)) {
      worldView();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.9 * sun.night; c.drawImage(glowSprite('rgba(255,50,40,1)'), lp.x - 18, lp.y - 18, 36, 36); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }
  // car alarms: a glow at each blinking indicator, over the darkness, by day as well
  if (G.vehicles.some(v => v.alarmT > 0)) {
    worldView();
    c.globalCompositeOperation = 'lighter'; const am = glowSprite('rgba(255,160,30,1)');
    for (const v of G.vehicles) {
      if (!(v.alarmT > 0) || !alarmOn(v) || v.wreck || !vis(v.x, v.y, 60)) continue;
      const hl2 = v.t.len / 2 - 3, hw2 = v.t.wid / 2 - 3, r = 22 + 14 * sun.night;
      c.save(); c.translate(v.x, v.y - (v.z || 0) * 0.3); c.rotate(v.a); c.globalAlpha = 0.45 + 0.5 * sun.night;
      for (const [x, y] of [[hl2, -hw2], [hl2, hw2], [-hl2, -hw2], [-hl2, hw2]]) c.drawImage(am, x - r / 2, y - r / 2, r, r);
      c.restore();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  worldView(); drawWorldLabels(c, vis); drawNoticed(c, vis);
  if (G.rain > 0.02) drawRain(c, vw, vh, G.rain, sun.night);

  // screen-space: objective pointer and damage vignette
  c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  const tgt = G.nav;
  if (tgt && G.state === 'play') {
    const tx = tgt.x, ty = tgt.y, sx = (tx - cam.x) * z + vw / 2, sy = (ty - cam.y) * z + vh / 2, m = 46;
    if (sx < m || sy < m || sx > vw - m || sy > vh - m) {
      const a = Math.atan2(sy - vh / 2, sx - vw / 2), k = Math.min((vw / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (vh / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
      const ax = vw / 2 + Math.cos(a) * k, ay = vh / 2 + Math.sin(a) * k;
      c.save(); c.translate(ax, ay); c.rotate(a);
      paperPoly(c, INK, 16, 0, -10, -12, -4, 0, -10, 12);
      paperPoly(c, ROUTE, 11, 0, -6, -8, -1, 0, -6, 8); c.restore();
      c.font = '700 13px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      const dm = dist(P.x, P.y, tx, ty) / 10, txt = dm >= 1000 ? (dm / 1000).toFixed(1) + ' km' : Math.round(dm) + ' m', ox = ax - Math.cos(a) * 30, oy = ay - Math.sin(a) * 30;
      c.lineWidth = 3; c.strokeStyle = 'rgba(42,39,64,.85)'; c.strokeText(txt, ox, oy); c.fillStyle = '#fff8ea'; c.fillText(txt, ox, oy);
    }
  }
  if (P.flash > 0) { const g = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.7); g.addColorStop(0, 'rgba(216,54,43,0)'); g.addColorStop(1, 'rgba(216,54,43,' + Math.min(0.55, P.flash).toFixed(3) + ')'); c.fillStyle = g; c.fillRect(0, 0, vw, vh); }
}

// Paper labels sit over the lighting so the same signs stay legible after dark.
function drawWorldLabels(c, vis) {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const p of W.pois) {
    if (!vis(p.x, p.y, 40) || hqHidden(p)) continue;
    const near = dist(p.x, p.y, P.x, P.y) < 260, bob = Math.sin(G.time * 2.4 + p.id) * 2;
    poiIcon(c, p.type, p.x, p.y - 30 + bob, 9);
    if (near) {
      const txt = p.type === 'safehouse' && !S.safe[p.d] ? 'For sale' : p.type === 'event' ? p.name : p.type === 'hq' ? 'HQ of ' + p.name : POI[p.type].label;
      c.font = '700 12px ' + FONT;
      const tw = c.measureText(txt).width + 12, x = p.x - tw / 2, y = p.y - 59 + bob;
      c.fillStyle = INK + 'bf'; c.fillRect(x - 1, y - 1, tw + 4, 21);
      c.fillStyle = COL.white; c.fillRect(x, y, tw, 17);
      c.fillStyle = INK; c.fillText(txt, p.x, p.y - 50 + bob);
    }
  }
  if (G.quest) for (const m of G.quest.markers) {
    const mx = m.e ? m.e.x : m.x, my = m.e ? m.e.y : m.y;
    if (!vis(mx, my, 20) || m.dim) continue;
    const by = my - (m.e ? 34 : 14) + Math.sin(G.time * 5) * 3;
    paperPoly(c, INK, mx - 9, by - 12, mx + 9, by - 12, mx, by + 3);
    paperPoly(c, jobMarkerColor(m.k), mx - 6, by - 10, mx + 6, by - 10, mx, by);
  }
  for (const v of G.vehicles) if (v.tag && !v.wreck && vis(v.x, v.y, 40)) {   // racers and other named cars
    c.font = '700 12px ' + FONT;
    const tw = c.measureText(v.tag).width + 8; c.fillStyle = INK; c.fillRect(v.x - tw / 2, v.y - 40, tw, 15);
    c.fillStyle = v.tagCol || COL.white; c.fillText(v.tag, v.x, v.y - 32);
  }
  if (G.state === 'play') drawPadAim(c);
  for (const f of G.floaters) { c.globalAlpha = clamp(f.life * 2, 0, 1); c.font = '700 ' + f.size + 'px ' + FONT; c.lineWidth = 3; c.strokeStyle = INK + 'cc'; c.strokeText(f.text, f.x, f.y); c.fillStyle = f.col; c.fillText(f.text, f.x, f.y); }
  c.globalAlpha = 1;
}

// ---- rain ---------------------------------------------------------------------
// Puddles and the rings the drops make, in the world, under everything that stands on the ground. Both come
// from hashes of where they are, so nothing is stored: a puddle is always in the same place on a street.
function drawWet(c, x0, y0, x1, y1, z, wet) {
  const tx0 = Math.max(0, Math.floor(x0 / TILE)), ty0 = Math.max(0, Math.floor(y0 / TILE)), tx1 = Math.min(W.TW - 1, Math.floor(x1 / TILE)), ty1 = Math.min(W.TH - 1, Math.floor(y1 / TILE)), k = 0.45 + 0.55 * wet;
  c.fillStyle = 'rgba(84,140,186,' + (0.3 * wet).toFixed(3) + ')'; c.beginPath();
  const shine = [];
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const h = thash(tx, ty);
    if (h % 7) continue;
    const i = ty * W.TW + tx;
    if (W.tiles[i] !== T.ROAD && !(W.rmap[i] > 0)) continue;
    const px = (tx + 0.25 + ((h >>> 4) & 63) / 126) * TILE, py = (ty + 0.25 + ((h >>> 10) & 63) / 126) * TILE, rx = (8 + ((h >>> 16) & 7)) * k, ry = (4.5 + ((h >>> 19) & 3)) * k, a = ((h >>> 21) & 31) / 31 * Math.PI;
    c.moveTo(px + Math.cos(a) * rx, py + Math.sin(a) * rx); c.ellipse(px, py, rx, ry, a, 0, TAU);
    const ox = Math.cos(a + 1.2) * rx * 0.7, oy = Math.sin(a + 1.2) * rx * 0.7;
    c.moveTo(px + ox + rx * 0.62, py + oy); c.ellipse(px + ox, py + oy, rx * 0.62, ry * 0.7, a + 0.6, 0, TAU);
    shine.push(px, py, rx, ry, a);
  }
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,' + (0.5 * wet).toFixed(3) + ')'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < shine.length; i += 5) { c.moveTo(shine[i] + Math.cos(shine[i + 4] + 3.6) * shine[i + 2] * 0.55, shine[i + 1] + Math.sin(shine[i + 4] + 3.6) * shine[i + 2] * 0.55); c.ellipse(shine[i], shine[i + 1], shine[i + 2] * 0.55, shine[i + 3] * 0.5, shine[i + 4], 3.6, 4.9); }
  c.stroke();
  // the rings: one cell of the ground, one drop at a time
  const rain = G.rain;
  if (rain < 0.05 || z < 0.42) return;
  const CELL = 68, cx0 = Math.floor(x0 / CELL), cy0 = Math.floor(y0 / CELL), cx1 = Math.floor(x1 / CELL), cy1 = Math.floor(y1 / CELL), cut = rain * 235, bands = [[], [], []];
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const ph = (thash(cx, cy) & 1023) / 1023, cyc = G.time * 1.7 + ph * 9, n = Math.floor(cyc), f = cyc - n, h = thash(cx * 31 + n, cy * 17 - n);
    if ((h & 255) > cut) continue;
    bands[Math.min(2, Math.floor(f * 3))].push((cx + ((h >>> 8) & 255) / 255) * CELL, (cy + ((h >>> 16) & 255) / 255) * CELL, 1.2 + f * 6.5);
  }
  c.lineWidth = 1.1;
  for (let b = 0; b < 3; b++) {
    const q = bands[b];
    c.strokeStyle = 'rgba(240,250,255,' + [0.62, 0.4, 0.2][b] + ')'; c.beginPath();
    for (let i = 0; i < q.length; i += 3) { c.moveTo(q[i] + q[i + 2], q[i + 1]); c.arc(q[i], q[i + 1], q[i + 2], 0, TAU); }
    c.stroke();
  }
}
// The rain itself, on the screen: slanted streaks at three depths.
// The slant leans against the way you drive.
function drawRain(c, vw, vh, rain, night) {
  c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  const n = Math.round(clamp(vw * vh / 5200, 60, 260) * rain), v = P.veh, lean = -0.2 - (v && G.state === 'play' ? clamp(v.vx / 1100, -0.45, 0.45) : 0), t = G.time, H = vh + 80, Wd = vw + 320;
  c.lineCap = 'round';
  for (let band = 0; band < 3; band++) {
    const dk = [0.62, 0.86, 1.2][band];
    c.strokeStyle = 'rgba(226,241,255,' + ([0.24, 0.34, 0.46][band] * (1 - 0.22 * night)).toFixed(3) + ')';
    c.lineWidth = [0.9, 1.2, 1.6][band]; c.beginPath();
    for (let i = band; i < n; i += 3) {
      const h = thash(i, 911), len = (15 + (h & 15)) * dk, y = ((((h >>> 4) & 1023) / 1023) * H + t * (980 + ((h >>> 14) & 255)) * dk) % H - 40, x = ((((h >>> 22) & 1023) / 1023) * Wd + y * lean + Wd) % Wd - 160;
      c.moveTo(x, y); c.lineTo(x + lean * len, y + len);
    }
    c.stroke();
  }
}

// ---- people ---------------------------------------------------------------------
// One renderer for everybody, seen from above and facing +x. A look is
// { build, skin, hair, hairCol, hat, hatCol, top, topCol, inner, legs, shoes }: the player's is S.look
// (the Your look panel edits it), and everybody else gets one worked out from their id.
const SKIN = ['#f7dcc0', '#f0c9a4', '#d9a577', '#b57d52', '#8a5a3a', '#5e3b26'], HAIR = ['#2a211c', '#5a3a22', '#b08a4a', '#e8d28a', '#8c8c8c', '#1a1a1e', '#a2452a', '#e0349a', '#2fb6b0'];
const SHIRT = ['#c94f4f', '#4f7ec9', '#e6dccb', '#5aa06a', '#d9a13a', '#8f6bb5', '#3d4250', '#d47aa2', '#4bb0b0', '#a8683a'];
const CLOTH = ['#e2573f', '#ffc93c', '#fff3dc', '#3d9a5f', '#0f8b8d', '#3f8fc4', '#3b3a5c', '#9a6fc0', '#e36a9a', '#a8683a', '#8d8a97', '#23242b'];
const LEGS = ['#3b3a5c', '#23242b', '#4f6f9c', '#8a7a5c', '#6b4a3a', '#d9cdb6', '#5f7a4a'], SHOES = ['#fff8ea', '#23242b', '#7a4a2a', '#e2573f', '#ffc93c'];
const BUILDS = { slim: [0.86, 0.87], mid: [1, 1], broad: [1.08, 1.17], heavy: [1.32, 1.12] };   // how deep the body is, and how wide the shoulders
const HAIRS = ['short', 'long', 'bun', 'tail', 'afro', 'mohawk', 'bald', 'mullet'], HATS = ['none', 'cap', 'beanie', 'brim'], TOPS = ['tee', 'jacket', 'hoodie', 'vest'];
// pedLook and contactLook pick a haircut from the first seven by index, so the faces players know stay as they
// were. The mullet came later: bystanders get it by a roll of their own (1 in MULLET_ODDS), contacts never.
const HAIR_PICK = HAIRS.slice(0, 7), MULLET_ODDS = 30;
const BEARDS = ['none', 'stubble', 'tache', 'full'], SPECS = ['none', 'glasses', 'shades'];   // these two show on a portrait only: from above they are under the head
const defaultLook = () => ({ build: 'mid', skin: SKIN[2], hair: 'short', hairCol: HAIR[0], hat: 'cap', hatCol: '#ffc93c', top: 'jacket', topCol: '#e2573f', inner: '#fff3dc', legs: LEGS[0], shoes: SHOES[0], beard: 'none', specs: 'none' });
function pedLook(p) {
  const h = (p.id * 2654435761) >>> 0, pick = (a, s) => a[(h >>> s) % a.length], law = p.kind === 'cop' || p.kind === 'swat';
  const uni = { cop: 'cap', swat: 'beanie', vip: 'brim', crew: 'beanie', target: 'cap' }[p.kind];
  return { build: pick(['slim', 'mid', 'mid', 'mid', 'broad', 'heavy'], 3), skin: p.skin, hair: thash(p.id, 1984) % MULLET_ODDS === 0 ? 'mullet' : pick(HAIR_PICK, 7), hairCol: p.hair, hat: p.hat ? uni || 'cap' : (h >>> 11) % 6 === 0 ? pick(['cap', 'beanie', 'brim'], 13) : 'none', hatCol: p.hat || pick(SHIRT, 17),
    top: law ? 'tee' : p.kind === 'vip' ? 'jacket' : pick(TOPS, 19), topCol: p.shirt, inner: pick(['#fff3dc', '#e6dccb', '#3d4250', '#c9d6e8'], 23), legs: law ? '#23242b' : pick(LEGS, 25), shoes: law ? '#23242b' : pick(SHOES, 28) };
}
// The face of a district's contact: worked out from the seed, and dressed for the kind of place it is.
const FACE_STYLE = {
  village: [['beanie', 'cap', 'none'], ['hoodie', 'vest', 'jacket']], resort: [['brim', 'none', 'cap'], ['tee', 'tee', 'vest']], farm: [['brim', 'cap', 'none'], ['vest', 'tee', 'jacket']],
  mining: [['beanie', 'cap', 'none'], ['vest', 'jacket', 'hoodie']], industrial: [['cap', 'beanie', 'none'], ['hoodie', 'vest', 'jacket']], commercial: [['none', 'none', 'brim'], ['jacket', 'jacket', 'vest']],
  oldtown: [['none', 'brim', 'cap'], ['jacket', 'vest', 'tee']], residential: [['none', 'cap', 'none'], ['tee', 'hoodie', 'jacket']], downtown: [['none', 'none', 'brim'], ['jacket', 'jacket', 'jacket']],
};
function contactLook(d) {
  if (d.look) return d.look;
  const R = makeRng(thash(W.seed, d.id * 7919 + 31)), st = FACE_STYLE[d.key] || FACE_STYLE.residential, old = R() < 0.3, sharp = d.key === 'downtown' || d.key === 'commercial';
  const hair = R.pick(HAIR_PICK), beard = hair === 'long' || hair === 'bun' || hair === 'tail' ? 'none' : R.pick(['none', 'none', 'none', 'stubble', 'full', 'tache']);
  return (d.look = { build: R.pick(['slim', 'mid', 'mid', 'broad', 'heavy']), skin: R.pick(SKIN), hair, hairCol: old ? '#8c8c8c' : R.pick(HAIR.slice(0, 7)), hat: R.pick(st[0]), hatCol: R.pick(sharp ? ['#23242b', '#3b3a5c', '#8d8a97'] : CLOTH),
    top: R.pick(st[1]), topCol: R.pick(sharp ? ['#23242b', '#3b3a5c', '#8d8a97', '#a8683a'] : CLOTH), inner: R.pick(['#fff3dc', '#fff3dc', '#e36a9a', '#3f8fc4', '#ffc93c']), legs: R.pick(LEGS), shoes: R.pick(SHOES),
    beard, specs: R.pick(sharp ? ['none', 'glasses', 'shades'] : d.key === 'resort' ? ['none', 'shades', 'shades'] : ['none', 'none', 'none', 'glasses']) });
}
const riderLook = v => v.rider || (v.rider = Object.assign(pedLook({ id: v.id, kind: 'civ', skin: SKIN[v.id % SKIN.length], hair: HAIR[v.id % 6], shirt: SHIRT[v.id % SHIRT.length], hat: v.t.pedal ? null : '#23242b' }), v.t.pedal ? {} : { hat: 'beanie' }));
// o: { walk, moving, punch, weapon, dead, swim, ride, badge }
function figure(c, L, o) {
  const swim = o.swim, pace = swim ? swim.pace : 0, phase = swim ? swim.phase : 0;
  const B = BUILDS[L.build] || BUILDS.mid, bx = 4.7 * B[0], by = 7.3 * B[1], neck = 0.9, hx = neck + 5.3 * pace;
  let ink = INK;
  // Under water a part takes on the colour of the water round it (swim.water), k of the way, instead of going
  // see-through: drawn with alpha, its outline showed through its fill and the water through both.
  const wet = (col, k) => swim && k > 0 ? mixHex(col, swim.water, k) : col;
  const el = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
  const limb = (x0, y0, x1, y1, w, col, ex, ey) => {
    c.beginPath(); c.moveTo(x0, y0);
    if (ex !== undefined) c.lineTo(ex, ey);
    c.lineTo(x1, y1); c.strokeStyle = ink; c.lineWidth = w + 1.2; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  };
  const sw = o.dead ? 3.6 : o.moving && !o.ride && !swim ? Math.sin(o.walk || 0) * 4.2 : 0, wp = o.dead || o.ride || swim ? null : o.weapon, pu = o.punch > 0 ? 1 : 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // legs and shoes: a foot shows in front of the body, then behind it, as the figure walks
  if (!o.ride && !swim) for (const s of [-1, 1]) {
    const fx = o.dive ? -8.5 : s * sw, y = s * 3 * B[1];
    limb(0, y, fx, y, 3.4, L.legs);
    el(fx + 1.7, y, 3.3, 2.4, ink); el(fx + 1.7, y, 2.7, 1.8, L.shoes);
  }
  if (swim && pace > 0.03) {   // the kick shows faintly below the surface
    const kick = Math.sin(phase * 2), k = 1 - 0.27 * pace;
    ink = wet(INK, k);
    for (const s of [-1, 1]) {
      const fx = -15 + s * kick * 2.6, fy = s * (2.5 + s * kick * 1.7);
      limb(-3.2, s * 2.8, fx, fy, 3.2, wet(L.legs, k), -9.6, fy * 1.1);
      el(fx, fy, 2.5, 1.4, wet(L.shoes, k));
    }
    ink = INK;
  }
  // hair that falls behind the head goes under the body's outline, so it reads as lying on the shoulders
  const hair = L.hair, hc = L.hairCol;
  if (L.hat !== 'brim' && hair === 'long') { el(hx - 3.4, 0, 3.9, 5.2, ink); el(hx - 3.4, 0, 3.1, 4.4, hc); }
  // arms: the hand on the right carries the weapon or throws the punch
  const sleeve = L.top === 'vest' ? L.inner : L.topCol, bare = L.top === 'tee';
  for (const s of [-1, 1]) {
    const sy = s * (by - 1.4);
    let ax = -s * sw * 0.7 + 1.6, ay = s * (by + 0.5), ex, ey, k = 0;
    if (o.dead) { ax = 2.5 * s; ay = s * (by + 4.5); }
    else if (o.dive) { ax = 9.5; ay = s * (by - 1.6); }
    else if (o.ride) { ax = 6.2; ay = s * (by - 2.6); }
    else if (swim) {
      const reach = s * Math.cos(phase), recovery = -s * Math.sin(phase);
      ax = lerp(2 + 3 * reach, 3 + 13 * reach, pace);
      ay = s * (by + lerp(4.5 + 2.3 * recovery, 0.4 + 3.8 * Math.abs(recovery), pace));
      ex = lerp(-1 + 1.5 * reach, ax * 0.42, pace);
      ey = s * (by + lerp(2, 1.4 + 4 * Math.max(0, recovery), pace));
      k = 1 - lerp(0.58, lerp(0.45, 1, smooth(-0.2, 0.55, recovery)), pace);   // an arm comes out of the water as it swings forward
    }
    else if (s > 0 && wp === 'bat') { ax = 4.6; ay = 5.2 * B[1]; }
    else if (s > 0 && wp && wp !== 'fist' && wp !== 'grenade') { ax = 5.6; ay = 3.6 * B[1]; }
    else if (s > 0 && pu) { ax = 9.5; ay = by - 3.4; }
    const skin = wet(L.skin, k), cloth = wet(sleeve, k);
    ink = wet(INK, k);
    if (bare) { limb(0, sy, ax, ay, 2.6, skin, ex, ey); limb(0, sy, (ex ?? ax) * 0.45, lerp(sy, ey ?? ay, 0.45), 3, cloth); }
    else limb(0, sy, ax, ay, 3, cloth, ex, ey);
    el(ax, ay, 2.4, 2.4, ink); el(ax, ay, 1.8, 1.8, skin);
    ink = INK;
    if (s > 0 && wp === 'bat') { c.save(); c.translate(ax, ay); c.rotate(0.5 - pu * 1.6); c.fillStyle = ink; c.fillRect(-0.6, -1.9, 16.2, 3.8); c.fillStyle = '#c79a5c'; c.fillRect(0, -1.2, 15, 2.4); c.restore(); }
    else if (s > 0 && wp === 'grenade') { el(ax + 1.4, ay + 0.4, 2.9, 2.9, ink); el(ax + 1.4, ay + 0.4, 2.1, 2.1, '#4f7a4a'); }
    else if (s > 0 && wp && wp !== 'fist') { const len = wp === 'pistol' ? 7 : 12; c.fillStyle = ink; c.fillRect(ax - 0.4, ay - 1.7, len + 0.9, 3.4); c.fillStyle = '#4a4b57'; c.fillRect(ax + 0.3, ay - 1, len - 0.5, 2); }
  }
  // the body
  const bk = swim ? 1 - lerp(0.36, 0.62, pace) : 0;   // the body lies just under the surface
  if (swim) { c.save(); c.translate(-1.6 * pace, 0); c.scale(1 + 0.55 * pace, 0.8 + 0.1 * pace); }
  paperPoly(c, wet(ink, bk), -bx - 0.7, -by * 0.63, -bx * 0.6, -by - 0.7, bx * 0.5, -by, bx + 0.7, -by * 0.54, bx + 0.7, by * 0.54, bx * 0.5, by, -bx * 0.6, by + 0.7, -bx - 0.7, by * 0.63);
  paperPoly(c, wet(L.topCol, bk), -bx, -by * 0.59, -bx * 0.52, -by, bx * 0.45, -by + 0.6, bx, -by * 0.52, bx, by * 0.52, bx * 0.45, by - 0.6, -bx * 0.52, by, -bx, by * 0.59);
  paperPoly(c, INK + '33', -bx, -by * 0.59, -bx * 0.52, -by, -bx * 0.14, -by * 0.8, -bx * 0.25, by * 0.72, -bx * 0.52, by, -bx, by * 0.59);
  if (swim) { /* what is worn over the top is under the water */ }
  else if (L.top === 'jacket') {   // open at the front, over a shirt
    c.fillStyle = L.inner; c.beginPath(); c.moveTo(bx * 0.98, -by * 0.2); c.quadraticCurveTo(bx * 1.02, 0, bx * 0.98, by * 0.2); c.lineTo(0.5, by * 0.34); c.lineTo(0.5, -by * 0.34); c.closePath(); c.fill();
    c.strokeStyle = ink; c.lineWidth = 0.8; c.beginPath(); c.moveTo(bx * 0.98, -by * 0.2); c.lineTo(0.5, -by * 0.34); c.moveTo(bx * 0.98, by * 0.2); c.lineTo(0.5, by * 0.34); c.stroke();
  } else if (L.top === 'vest') { c.strokeStyle = ink; c.lineWidth = 0.8; c.beginPath(); c.moveTo(1, 0); c.lineTo(bx, 0); c.stroke(); el(bx * 0.55, -by * 0.42, 0.7, 0.7, ink); el(bx * 0.55, by * 0.42, 0.7, 0.7, ink); }
  else if (L.top === 'hoodie') { el(-2.9, 0, 3.9, 4.9, ink); el(-2.9, 0, 3.1, 4.1, L.topCol); el(-2.5, 0, 2.2, 3.1, 'rgba(42,39,64,.3)'); el(bx * 0.72, -1.3, 0.6, 0.6, '#fff8ea'); el(bx * 0.72, 1.3, 0.6, 0.6, '#fff8ea'); }
  else { c.strokeStyle = 'rgba(42,39,64,.35)'; c.lineWidth = 0.9; c.beginPath(); c.arc(neck, 0, 4.6, -0.9, 0.9); c.stroke(); }   // the neckline of a T-shirt
  if (o.badge && !swim) el(bx * 0.62, -by * 0.42, 1.1, 1.1, '#ffd75a');
  if (swim) c.restore();
  c.globalAlpha = o.dead ? c.globalAlpha : 1;
  // hair behind the head, then the head
  if (L.hat !== 'brim') {
    if (hair === 'bun') { el(hx - 4.4, 0, 2.7, 2.7, ink); el(hx - 4.4, 0, 1.9, 1.9, hc); }
    else if (hair === 'tail') { const k = o.moving ? Math.sin((o.walk || 0) + 1) * 1.6 : 0; c.fillStyle = ink; c.beginPath(); c.moveTo(hx - 2.6, -2.1); c.lineTo(hx - 9.6, k); c.lineTo(hx - 2.6, 2.1); c.closePath(); c.fill(); c.fillStyle = hc; c.beginPath(); c.moveTo(hx - 2.8, -1.3); c.lineTo(hx - 8.4, k); c.lineTo(hx - 2.8, 1.3); c.closePath(); c.fill(); }
    else if (hair === 'afro') { el(hx - 0.5, 0, 5.9, 5.9, ink); el(hx - 0.5, 0, 5.3, 5.3, hc); }
  }
  if (hair === 'mullet') {   // short on top, long at the back: a broad flap on the shoulders that swings as they walk, and shows under a sun hat too
    const k = o.moving ? Math.sin((o.walk || 0) + 1) * 1.3 : 0;
    c.fillStyle = hc; c.beginPath(); c.moveTo(hx - 1, -3.5); c.quadraticCurveTo(hx - 5, -4.5 + k * 0.4, hx - 7.7, -3 + k); c.lineTo(hx - 6.8, -1.5 + k); c.lineTo(hx - 8.4, k); c.lineTo(hx - 6.8, 1.5 + k); c.lineTo(hx - 7.7, 3 + k); c.quadraticCurveTo(hx - 5, 4.5 + k * 0.4, hx - 1, 3.5); c.closePath();
    c.fill(); c.strokeStyle = ink; c.lineWidth = 1.1; c.stroke();
  }
  const afro = hair === 'afro' && L.hat !== 'brim', hr = afro ? 5.3 : 3.75, hcx = afro ? hx - 0.5 : hx;
  if (!afro) { el(hx, -3.6, 1.3, 1.3, ink); el(hx, 3.6, 1.3, 1.3, ink); }                                // ears
  el(hx + 3.5, 0, 1.4, 1.5, ink);                                                                        // the nose shows which way they face
  if (!afro) el(hx, 0, 4.3, 4.3, ink);
  el(hx, 0, 3.7, 3.7, L.skin);
  if (!afro) { el(hx, -3.6, 0.8, 0.8, L.skin); el(hx, 3.6, 0.8, 0.8, L.skin); }
  el(hx + 3.5, 0, 0.85, 0.95, L.skin);
  // hair on top: all of the head but the face
  if (hair === 'mohawk') { c.strokeStyle = ink; c.lineWidth = 3.2; c.beginPath(); c.moveTo(hx - 3.6, 0); c.lineTo(hx + 2.2, 0); c.stroke(); c.strokeStyle = hc; c.lineWidth = 2.1; c.beginPath(); c.moveTo(hx - 3.6, 0); c.lineTo(hx + 2.2, 0); c.stroke(); }
  else if (hair === 'bald') el(hx - 0.8, -1.2, 1.3, 0.8, 'rgba(255,255,255,.25)');
  else { const a0 = (afro ? 0.3 : 0.37) * Math.PI; c.fillStyle = hc; c.beginPath(); c.arc(hcx, 0, hr, a0, TAU - a0); c.quadraticCurveTo(hcx + hr * 0.2, 0, hcx + hr * Math.cos(a0), hr * Math.sin(a0)); c.fill(); el(hcx - hr * 0.3, -hr * 0.4, hr * 0.4, hr * 0.2, 'rgba(255,255,255,.17)'); }
  // headwear
  const hat = L.hat, tc = L.hatCol;
  if (hat === 'cap') { el(hx + 3.9, 0, 3.4, 3.7, ink); el(hx + 3.9, 0, 2.8, 3.1, tc); el(hx + 4.4, 0, 2.1, 2.6, 'rgba(42,39,64,.16)'); el(hx - 0.3, 0, 4.4, 4.4, ink); el(hx - 0.3, 0, 3.8, 3.8, tc); el(hx - 1.2, -1.3, 1.7, 1, 'rgba(255,255,255,.22)'); }
  else if (hat === 'beanie') { el(hx - 0.3, 0, 4.5, 4.5, ink); el(hx - 0.3, 0, 3.9, 3.9, tc); el(hx - 0.3, 0, 2.9, 2.9, 'rgba(255,255,255,.12)'); el(hx - 0.5, 0, 1.4, 1.4, 'rgba(255,255,255,.4)'); }
  else if (hat === 'brim') { el(hx, 0, 6.9, 6.9, ink); el(hx, 0, 6.3, 6.3, tc); el(hx, 0, 6.3, 6.3, 'rgba(255,255,255,.2)'); el(hx, 0, 3.9, 3.9, 'rgba(42,39,64,.55)'); el(hx, 0, 3.4, 3.4, tc); el(hx - 0.9, -1, 1.5, 0.9, 'rgba(255,255,255,.22)'); }
}
// The same look from the front, for the wardrobe and for the faces of the contacts: 120 wide and 200 tall,
// with the feet at y = 196. t is a clock in seconds, for breathing and blinking. mood is 0 (guarded), 1 (a
// small smile, the default) or 2 (a grin). A look may also carry `beard` and `specs`, which only show here.
const BUILD_FRONT = { slim: [23, 18, 6.5, 9], mid: [27, 22, 7.5, 10.5], broad: [34, 25, 9.5, 11.5], heavy: [33, 35, 10, 13.5] };   // half shoulders, half waist, half arm, half leg
function portrait(c, L, t, mood) {
  const [sh, wa, arm, leg] = BUILD_FRONT[L.build] || BUILD_FRONT.mid, ink = INK, hc = L.hairCol, tc = L.hatCol, hat = L.hat, hair = L.hair, br = Math.sin(t * 2) * 0.8;
  const paint = col => { c.fillStyle = col; c.fill(); c.strokeStyle = ink; c.lineWidth = 2.6; c.stroke(); };
  const el = (x, y, rx, ry, col, bare) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); if (bare) { c.fillStyle = col; c.fill(); } else paint(col); };
  const box = (x, y, w, h, r, col) => { c.beginPath(); c.roundRect(x, y, w, h, r); paint(col); };
  const line = (pts, w, col) => { c.strokeStyle = col || ink; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
  c.lineJoin = 'round'; c.lineCap = 'round';
  const hy = 36, sy = 68 + br;   // head centre, shoulder line
  // behind everything: long hair, an afro, a hood
  if (hat !== 'brim' || hair === 'long' || hair === 'mullet') {
    if (hair === 'mullet') {   // short at the sides, then it falls from behind the ears to the shoulders and flicks out there
      c.beginPath(); c.moveTo(-15, hy - 12); c.lineTo(-19.5, hy + 6); c.quadraticCurveTo(-18, hy + 17, -23, sy - 7); c.quadraticCurveTo(-26, sy - 3, -32, sy - 3); c.lineTo(-19, sy + 6); c.lineTo(-13, sy + 2); c.lineTo(-6, sy + 6);
      c.lineTo(6, sy + 6); c.lineTo(13, sy + 2); c.lineTo(19, sy + 6); c.lineTo(32, sy - 3); c.quadraticCurveTo(26, sy - 3, 23, sy - 7); c.quadraticCurveTo(18, hy + 17, 19.5, hy + 6); c.lineTo(15, hy - 12); c.closePath(); paint(hc);
    }
    else if (hair === 'long') { c.beginPath(); c.moveTo(-22, hy - 6); c.quadraticCurveTo(-30, hy + 30, -24, sy + 16); c.lineTo(24, sy + 16); c.quadraticCurveTo(30, hy + 30, 22, hy - 6); c.closePath(); paint(hc); }
    else if (hair === 'afro') el(0, hy - 6, 32, 30, hc);
    else if (hair === 'tail') { c.beginPath(); c.moveTo(14, hy - 14); c.quadraticCurveTo(40, hy - 6, 32, hy + 34); c.quadraticCurveTo(24, hy + 12, 14, hy + 2); c.closePath(); paint(hc); }
    else if (hair === 'bun' && hat === 'none') el(0, hy - 27, 9.5, 9, hc);
  }
  if (L.top === 'hoodie') el(0, sy - 4, 27, 13, L.topCol);
  // legs and shoes
  for (const s of [-1, 1]) { const x = s * Math.max(leg + 1.5, wa * 0.5); box(x - leg, 122, leg * 2, 64, 6, L.legs); c.beginPath(); c.ellipse(x + s * 2.5, 189, leg + 3.5, 6.5, 0, 0, TAU); paint(L.shoes); }
  // arms: sleeves end at the wrist, or above the elbow on a T-shirt
  const sleeve = L.top === 'vest' ? L.inner : L.topCol;
  for (const s of [-1, 1]) {
    const x0 = s * (sh - 1), x1 = s * (Math.max(sh, wa) + arm * 0.7 + 2), y1 = 124 + br * 0.5;
    line([[x0, sy + 6], [x1, y1]], arm * 2 + 2.6); line([[x0, sy + 6], [x1, y1]], arm * 2, L.top === 'tee' ? L.skin : sleeve);
    if (L.top === 'tee') { const k = 0.42; line([[x0, sy + 6], [x0 + (x1 - x0) * k, sy + 6 + (y1 - sy - 6) * k]], arm * 2 + 4.6); line([[x0, sy + 6], [x0 + (x1 - x0) * k, sy + 6 + (y1 - sy - 6) * k]], arm * 2 + 2, sleeve); }
    el(x1, y1 + 2, arm * 1.02, arm * 1.02, L.skin);
  }
  // neck, then the body
  box(-7, hy + 14, 14, 22, 3, L.skin);
  const body = () => { c.beginPath(); c.moveTo(-sh + 7, sy - 4); c.lineTo(sh - 7, sy - 4); c.quadraticCurveTo(sh + 2, sy - 3, sh + 1, sy + 9); c.quadraticCurveTo(L.build === 'heavy' ? wa + 7 : (sh + wa) / 2, 104, wa, 130); c.lineTo(-wa, 130); c.quadraticCurveTo(L.build === 'heavy' ? -wa - 7 : -(sh + wa) / 2, 104, -sh - 1, sy + 9); c.quadraticCurveTo(-sh - 2, sy - 3, -sh + 7, sy - 4); c.closePath(); };
  body(); paint(L.topCol);
  c.save(); body(); c.clip();
  if (L.top === 'jacket') { c.beginPath(); c.moveTo(-9, sy - 6); c.lineTo(9, sy - 6); c.lineTo(6, 132); c.lineTo(-6, 132); c.closePath(); c.fillStyle = L.inner; c.fill(); line([[-9, sy - 6], [-6, 132]], 2); line([[9, sy - 6], [6, 132]], 2); line([[-9, sy - 4], [-17, sy + 12], [-7, sy + 24]], 2); line([[9, sy - 4], [17, sy + 12], [7, sy + 24]], 2); }
  else if (L.top === 'vest') { line([[0, sy - 4], [0, 132]], 2); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * wa * 0.55 - 6, 104, 12, 9, 2); c.strokeStyle = ink; c.lineWidth = 1.8; c.stroke(); } }
  else if (L.top === 'hoodie') { c.beginPath(); c.roundRect(-wa * 0.62, 104, wa * 1.24, 20, 6); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); line([[-5, sy], [-6, sy + 22]], 2.2, '#fff8ea'); line([[5, sy], [6, sy + 22]], 2.2, '#fff8ea'); }
  c.fillStyle = 'rgba(42,39,64,.12)'; c.fillRect(-60, 122, 120, 12);   // the hem is in shade
  c.restore();
  if (L.top !== 'hoodie') { c.beginPath(); c.ellipse(0, sy - 4, 8.5, 5, 0, 0, Math.PI); c.fillStyle = L.top === 'jacket' ? L.inner : L.skin; c.fill(); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); }
  else { c.beginPath(); c.ellipse(0, sy - 3, 12, 7, 0, 0, Math.PI); paint(L.topCol); }
  // head and face
  el(-19.5, hy + 2, 4, 5.5, L.skin); el(19.5, hy + 2, 4, 5.5, L.skin);
  el(0, hy, 19.5, 22, L.skin);
  const m = mood == null ? 1 : mood, beard = L.beard || 'none', specs = L.specs || 'none';
  // a beard or stubble lies on the jaw, inside the outline of the head
  if (beard === 'full' || beard === 'stubble') {
    c.save(); c.beginPath(); c.ellipse(0, hy, 18.2, 20.7, 0, 0, TAU); c.clip();
    c.beginPath(); c.moveTo(-22, hy + 3); c.quadraticCurveTo(-12, hy + 8, -8, hy + 6.5); c.quadraticCurveTo(0, hy + 3.5, 8, hy + 6.5); c.quadraticCurveTo(12, hy + 8, 22, hy + 3); c.lineTo(22, hy + 26); c.lineTo(-22, hy + 26); c.closePath();
    if (beard === 'full') { c.fillStyle = hc; c.fill(); c.strokeStyle = ink; c.lineWidth = 1.8; c.stroke(); } else { c.fillStyle = 'rgba(42,39,64,.17)'; c.fill(); }
    c.restore();
  }
  el(-10, hy + 9, 4.5, 3, 'rgba(226,87,63,.22)', true); el(10, hy + 9, 4.5, 3, 'rgba(226,87,63,.22)', true);
  const blink = t % 3.7 < 0.13;
  if (specs !== 'shades') {
    if (blink) { line([[-10, hy + 2], [-5, hy + 2]], 2); line([[5, hy + 2], [10, hy + 2]], 2); } else { el(-7.5, hy + 2, 2.3, 2.7, ink, true); el(7.5, hy + 2, 2.3, 2.7, ink, true); el(-6.8, hy + 1.2, 0.8, 0.8, '#fff', true); el(8.2, hy + 1.2, 0.8, 0.8, '#fff', true); }
  }
  const bw = m === 0 ? 1.6 : 0;   // guarded: the brows come down in the middle
  line([[-11, hy - 5.5 - bw * 0.5], [-4.5, hy - 6.5 + bw]], 2); line([[4.5, hy - 6.5 + bw], [11, hy - 5.5 - bw * 0.5]], 2);
  line([[0.8, hy + 2.5], [2.4, hy + 6.6], [-0.6, hy + 7.2]], 1.6);   // the nose
  // the mouth, on a patch of skin when a beard would hide it
  if (beard === 'full') el(0, hy + 12.2, 7, 4.2, L.skin, true);
  if (m === 2) { c.beginPath(); c.moveTo(-6, hy + 10.5); c.quadraticCurveTo(0, hy + 12, 6, hy + 10.5); c.quadraticCurveTo(0, hy + 18.5, -6, hy + 10.5); c.closePath(); c.fillStyle = '#fff8ea'; c.fill(); c.strokeStyle = ink; c.lineWidth = 1.8; c.stroke(); }
  else if (m === 0) line([[-4.6, hy + 12.9], [4.6, hy + 12.3]], 2);
  else { c.beginPath(); c.arc(0, hy + 9.5, 5.5, 0.18 * Math.PI, 0.82 * Math.PI); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); }
  if (beard === 'tache' || beard === 'full') { c.beginPath(); c.moveTo(-8.6, hy + 10.4); c.quadraticCurveTo(-4.5, hy + 5.6, 0, hy + 8.4); c.quadraticCurveTo(4.5, hy + 5.6, 8.6, hy + 10.4); c.quadraticCurveTo(4, hy + 9.6, 0, hy + 10.4); c.quadraticCurveTo(-4, hy + 9.6, -8.6, hy + 10.4); c.closePath(); c.fillStyle = hc; c.fill(); c.strokeStyle = ink; c.lineWidth = 1.5; c.stroke(); }
  if (specs !== 'none') {
    const dark = specs === 'shades';
    for (const sx of [-8, 8]) { c.beginPath(); c.roundRect(sx - 6, hy - 2.6, 12, 9.4, dark ? 3.5 : 4.5); c.fillStyle = dark ? '#23242b' : 'rgba(255,255,255,.28)'; c.fill(); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); if (dark) line([[sx - 3, hy], [sx + 0.5, hy]], 1.4, 'rgba(255,255,255,.5)'); }
    line([[-2, hy + 0.4], [2, hy + 0.4]], 2); line([[-14, hy + 0.4], [-19, hy - 0.6]], 2); line([[14, hy + 0.4], [19, hy - 0.6]], 2);
  }
  // hair in front, when no hat hides it
  const cap = (y, col) => { c.beginPath(); c.moveTo(-20.5, hy + y); c.bezierCurveTo(-23, hy - 30, 23, hy - 30, 20.5, hy + y); c.quadraticCurveTo(8, hy - 15 + y * 0.4, 0, hy - 12 + y * 0.4); c.quadraticCurveTo(-10, hy - 13 + y * 0.4, -20.5, hy + y); c.closePath(); paint(col); };
  if (hat === 'none') {
    if (hair === 'mohawk') box(-5.5, hy - 31, 11, 22, 5, hc);
    else if (hair === 'afro') cap(-4, hc);
    else if (hair !== 'bald') cap(hair === 'long' ? 3 : hair === 'mullet' ? -6 : -1, hc);   // a mullet is cut high at the sides
    if (hair === 'bald') el(-7, hy - 13, 5, 2.4, 'rgba(255,255,255,.3)', true);
  } else if (hair !== 'bald' && hair !== 'mohawk') { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 20, hy - 6); c.lineTo(s * 20.5, hy + 4); c.lineTo(s * 16.5, hy - 5); c.closePath(); paint(hc); } }
  // headwear
  const dome = (y, col) => { c.beginPath(); c.moveTo(-21.5, hy + y); c.bezierCurveTo(-24, hy - 33, 24, hy - 33, 21.5, hy + y); c.closePath(); paint(col); };
  if (hat === 'cap') { dome(-9, tc); c.beginPath(); c.moveTo(-21.5, hy - 9); c.quadraticCurveTo(0, hy - 15, 21.5, hy - 9); c.quadraticCurveTo(26, hy - 3, 0, hy - 3); c.quadraticCurveTo(-26, hy - 3, -21.5, hy - 9); c.closePath(); paint(tc); c.fillStyle = 'rgba(42,39,64,.14)'; c.fill(); el(0, hy - 25, 2.2, 1.6, 'rgba(255,255,255,.5)', true); }
  else if (hat === 'beanie') { dome(-7, tc); el(0, hy - 29, 6, 5.5, tc); el(0, hy - 29, 6, 5.5, 'rgba(255,255,255,.3)', true); box(-22.5, hy - 14, 45, 9.5, 4, tc); c.fillStyle = 'rgba(255,255,255,.22)'; c.fill(); for (let x = -16; x <= 16; x += 8) line([[x, hy - 12], [x, hy - 6.5]], 1.2, 'rgba(42,39,64,.3)'); }
  else if (hat === 'brim') { el(0, hy - 10, 37, 8.5, tc); el(0, hy - 10, 37, 8.5, 'rgba(255,255,255,.2)', true); dome(-11, tc); box(-20.8, hy - 17, 41.6, 6, 2, '#2a2740'); }
}
function drawSwimmer(c, p, L) {
  const phase = p.swimPhase, pace = p.swimPace;
  // Keep the water strokes off banks and docks. Each hand leaves a curl of foam as it enters.
  c.save(); c.beginPath();
  const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
  for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) {
    if (W.tile(x, y) === T.WATER) c.rect(x * TILE - p.x, y * TILE - p.y, TILE, TILE);
  }
  c.clip(); c.rotate(p.a); c.lineCap = 'round'; c.lineWidth = 1.5;
  for (const s of [-1, 1]) {
    const age = (phase / TAU + (s > 0 ? 0 : 0.5)) % 1, fade = 1 - age;
    const a = s > 0 ? 0 : Math.PI;
    c.strokeStyle = COL.wave;
    c.globalAlpha = fade * (1 - pace) * 0.65;
    c.beginPath(); c.ellipse(0, 0, 8 + 7 * age, 11 + 9 * age, 0, a + 0.15, a + Math.PI - 0.15); c.stroke();
    const x = 15 - age * 59, y = 9 + age * 10;
    c.globalAlpha = fade * fade * pace * 0.85;
    c.beginPath(); c.moveTo(x + 3, s * (y - 2)); c.quadraticCurveTo(x, s * (y + 1), x - 7 - age * 4, s * (y + 1)); c.stroke();
    c.strokeStyle = COL.foam;
    c.globalAlpha = (1 - smooth(0, 0.26, age)) * pace * 0.9;
    c.beginPath(); c.moveTo(x + 6, s * y); c.lineTo(x + 6 - 5 * age, s * (y + 2 + 10 * age));
    c.moveTo(x + 3, s * (y + 4)); c.lineTo(x + 2, s * (y + 5 + 7 * age)); c.stroke();
  }
  c.restore();
  const bob = Math.sin(phase * 2), roll = Math.sin(phase) * pace;
  c.rotate(p.a); c.translate(bob * 0.85, roll * 0.9); c.rotate(roll * 0.08);
  const scale = FIG * (1 + bob * 0.035);
  const dep = W.wdep[clamp(ty, 0, W.TH - 1) * W.TW + clamp(tx, 0, W.TW - 1)];   // the colour of the water here, as drawChunk paints it
  c.scale(scale, scale); figure(c, L, { swim: { pace, phase, water: WATER_PAPER[waterBand(dep)] } });
}
function drawPed(c, p) {
  const me = p === P, L = me ? S.look : p.L || (p.L = pedLook(p));
  c.save(); c.translate(p.x, p.y);
  if (p.dead) { c.globalAlpha = clamp((26 - (p.deadT || 0)) / 4, 0, 1); c.rotate(p.a); c.scale(FIG, FIG); figure(c, L, { dead: true }); c.restore(); return; }
  if (p.swim) { drawSwimmer(c, p, L); c.restore(); return; }
  if (p.diveT > 0 || p.downT > 0) {   // thrown flat: a hop off the ground, then lying where they landed
    const up = p.diveT > 0 ? Math.sin(clamp(p.diveT / 0.3, 0, 1) * Math.PI) : 0;
    c.fillStyle = '#17384359'; c.save(); c.rotate(p.a); c.beginPath(); c.ellipse(1 + up * 3, up * 5, 12, 6, 0, 0, TAU); c.fill(); c.restore();
    c.rotate(p.a); c.scale(FIG * (1 + up * 0.14), FIG * (1 + up * 0.14)); figure(c, L, { dive: true }); c.restore(); return;
  }
  c.fillStyle = '#17384359'; c.beginPath(); c.ellipse(2, 3.5, 8.5, 6.5, 0, 0, TAU); c.fill();
  if (me) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 12.5, 0, TAU); c.stroke(); }   // a ring on the ground, to find yourself in a crowd
  c.rotate(p.a); c.scale(FIG, FIG);
  figure(c, L, { walk: p.walk, moving: p.moving, punch: p.punch, weapon: p.weapon, badge: p.kind === 'cop' });
  c.restore();
}
const FIG = 1.1;   // people are drawn a little larger than they collide

// ---- Saltmere light ----------------------------------------------------------------
// On the last dry step of the keepers' stair a lantern burns, and Bosun lies beside it, waiting, as he does in
// Brinelight. He lifts his head and looks round when you come near, thumps his tail when you are close, and
// does not follow. Nothing of it is stored: it all comes from where the player is and the clock.
function drawSaltmere(c, vis) {
  const sm = W.saltmere;
  if (!sm) return;
  if (sm.buoy && vis(sm.buoy.x, sm.buoy.y, 40)) drawBuoy(c, sm);
  if (!vis(sm.dog.x, sm.dog.y, 60)) return;
  drawDog(c, sm);
  const L = sm.lantern, f = lanternFlicker();
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.45 * f; c.drawImage(glowSprite('rgba(255,190,90,1)'), L.x - 22, L.y - 22, 44, 44); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  c.save(); c.translate(L.x, L.y); c.rotate(sm.ua);   // the lantern from above: the glass between the corner posts, the cap, the handle
  c.fillStyle = 'rgba(42,39,64,.3)'; c.beginPath(); c.ellipse(1.5, 2.5, 5.5, 5, 0, 0, TAU); c.fill();
  c.fillStyle = INK; rr(c, -5, -5, 10, 10, 2.2); c.fill();
  c.fillStyle = mixHex(SALT.glass, '#ffffff', 0.35 * f); rr(c, -3.8, -3.8, 7.6, 7.6, 1.5); c.fill();
  c.fillStyle = SALT.iron; c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fill();
  c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3.6, -3.6); c.lineTo(-2, -2); c.moveTo(3.6, -3.6); c.lineTo(2, -2); c.moveTo(-3.6, 3.6); c.lineTo(-2, 2); c.moveTo(3.6, 3.6); c.lineTo(2, 2); c.stroke();
  c.beginPath(); c.arc(0, 0, 3.9, -2.4, -0.7); c.stroke();
  c.restore();
}
const lanternFlicker = () => 0.86 + 0.08 * Math.sin(G.time * 13) + 0.06 * Math.sin(G.time * 7.3 + Math.sin(G.time * 2.1) * 2);
function drawDog(c, sm) {
  const D = sm.dog, d = P.dead || G.state !== 'play' ? 1e9 : dist(P.x, P.y, D.x, D.y), lift = smooth(240, 130, d), wag = smooth(150, 80, d), K = 1.1;
  const body = sm.va + Math.PI, rest = 0.5 * Math.sign(angDiff(body, sm.ua)), yaw = lerp(rest, clamp(angDiff(body, Math.atan2(P.y - D.y, P.x - D.x)), -1.4, 1.4), lift);
  const el = (x, y, rx, ry, a, col, ink) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); } };
  c.save(); c.translate(D.x, D.y); c.rotate(body); c.scale(K, K);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = 'rgba(42,39,64,.28)'; c.beginPath(); c.ellipse(2, 2.5, 15, 7, 0, 0, TAU); c.fill();
  const tw = Math.sin(G.time * 11) * 2.6 * wag;   // the tail, thumping on the step
  c.beginPath(); c.moveTo(-10, 1.5); c.quadraticCurveTo(-15.5, 2 + tw, -16.5 + tw * 0.4, 6.5 + tw);
  c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = SALT.dog; c.lineWidth = 3; c.stroke();
  el(12.5, -4.9, 4.6, 2, 0.06, SALT.dogLight, 1); el(12.8, 4.9, 4.6, 2, -0.06, SALT.dogLight, 1);   // the forelegs, stretched out on either side of his head
  // the body, chest and haunches, under one outline
  c.beginPath(); c.ellipse(3.5, 0, 7.6, 6.2, 0, 0, TAU); c.moveTo(1, 0.6); c.ellipse(-5.5, 0.6, 6.6, 6, 0, 0, TAU);
  c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); c.fillStyle = SALT.dog; c.fill();
  el(-3, 6.4, 4.4, 2.2, 0.15, SALT.dogDark, 1.1);   // a hind leg, tucked in along his side
  el(-2, -2.4, 8, 2.1, 0, SALT.dogLight);
  c.restore();
  // the head: down on his paws, or lifted (larger, off the ground, with a shadow of its own) and turned to you
  const reach = (12 - lift * 2.2) * K, hx = D.x + Math.cos(body) * reach, hy = D.y + Math.sin(body) * reach - lift * 3.5, s = K * (1 + 0.12 * lift);
  if (lift > 0.02) { c.fillStyle = 'rgba(42,39,64,' + (0.22 * lift).toFixed(3) + ')'; c.beginPath(); c.ellipse(hx + 2, hy + 3.5 + lift * 2, 6.5, 5, 0, 0, TAU); c.fill(); }
  c.save(); c.translate(hx, hy); c.rotate(body + yaw); c.scale(s, s);
  el(-1.2, -4.3 - lift * 0.4, 3.6, 2.1, -0.35 - lift * 0.25, SALT.dogDark, 1);   // the ears hang down the sides of his head
  el(-1.2, 4.3 + lift * 0.4, 3.6, 2.1, 0.35 + lift * 0.25, SALT.dogDark, 1);
  el(0, 0, 5.4, 4.8, 0, SALT.dog, 1.2);
  el(-1, -1.4, 3, 1.6, 0, SALT.dogLight);
  el(5, 0, 3.8, 2.8, 0, SALT.dogLight, 1);
  c.fillStyle = INK; c.beginPath(); c.arc(8.3, 0, 1.4, 0, TAU); c.fill();
  if (lift > 0.5) { c.beginPath(); c.arc(2.2, -2.1, 0.85, 0, TAU); c.arc(2.2, 2.1, 0.85, 0, TAU); c.fill(); }
  else { c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(1.6, -2.8); c.lineTo(2.8, -1.6); c.moveTo(1.6, 2.8); c.lineTo(2.8, 1.6); c.stroke(); }
  c.restore();
}
// The bell-buoy: a float with an iron cage and a bronze bell in it, rocking on the swell (buoyTilt, 16-main.js).
function drawBuoy(c, sm) {
  const b = sm.buoy, tilt = buoyTilt(G.time, G.rain), ox = Math.cos(sm.ua) * tilt * 22, oy = Math.sin(sm.ua) * tilt * 22;
  for (let i = 0; i < 2; i++) { const k = (G.time * 0.45 + i * 0.5) % 1; c.strokeStyle = 'rgba(246,252,243,' + (0.55 * (1 - k)).toFixed(3) + ')'; c.lineWidth = 1.5; c.beginPath(); c.arc(b.x, b.y, 13 + k * 16, 0, TAU); c.stroke(); }
  c.fillStyle = 'rgba(8,50,70,.25)'; c.beginPath(); c.ellipse(b.x + 4, b.y + 6, 13, 11, 0, 0, TAU); c.fill();
  c.fillStyle = SALT.buoy; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(b.x, b.y, 12, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = shade(SALT.buoy, 0.4); c.lineWidth = 2.2; c.beginPath(); c.arc(b.x, b.y, 8, 0, TAU); c.stroke();
  const tx = b.x + ox, ty = b.y + oy - 8;
  c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath();
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.6; c.moveTo(b.x + Math.cos(a) * 8, b.y + Math.sin(a) * 8); c.lineTo(tx + Math.cos(a) * 3, ty + Math.sin(a) * 3); }
  c.stroke();
  c.fillStyle = SALT.bronze; c.beginPath(); c.arc(b.x + ox * 0.55, b.y + oy * 0.55 - 4, 4.6, 0, TAU); c.fill(); c.lineWidth = 1.1; c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(tx, ty, 2.8, 0, TAU); c.fill();
}
// At night: the lantern on the step, the great lamp at the top of the tower and the buoy's light, over the dark.
function drawSaltLights(c, vis, k) {
  const sm = W.saltmere, L = sm.lantern, f = lanternFlicker();
  if (vis(L.x, L.y, 80)) { c.globalAlpha = 0.85 * k * f; c.drawImage(glowSprite('rgba(255,196,104,1)'), L.x - 30, L.y - 30, 60, 60); c.globalAlpha = 0.25 * k * f; c.drawImage(glowSprite('rgba(255,170,80,1)'), L.x - 70, L.y - 70, 140, 140); }
  const top = saltLamp(sm);
  if (vis(top.x, top.y, 700)) {   // the two beams, gold in the air, and the lamp itself
    const gold = coneTint('#ffc870');
    c.save(); c.translate(top.x, top.y); c.rotate(G.time * 0.55); c.globalAlpha = 0.16 * k; c.drawImage(gold, 0, -150, 640, 300); c.rotate(Math.PI); c.drawImage(gold, 0, -150, 640, 300); c.restore();
    c.globalAlpha = 0.9 * k; c.drawImage(glowSprite('rgba(255,222,150,1)'), top.x - 45, top.y - 45, 90, 90);
  }
  const b = sm.buoy;
  if (b && vis(b.x, b.y, 60) && (G.time % 5) < 0.6) { const tilt = buoyTilt(G.time, G.rain); c.globalAlpha = 0.8 * k; c.drawImage(glowSprite('rgba(110,255,190,1)'), b.x + Math.cos(sm.ua) * tilt * 22 - 18, b.y + Math.sin(sm.ua) * tilt * 22 - 26, 36, 36); }
  c.globalAlpha = 1;
}
// Where the lamp of Saltmere light is drawn: the top of the tower, which leans away from the camera like every roof.
function saltLamp(sm) {
  const t = W.buildings[sm.tower], gx = (t.x + t.w / 2) * TILE, gy = (t.y + t.h / 2) * TILE;
  return { x: gx + (gx - G.cam.x) * 0.2 * G.depthK, y: gy + (gy - G.cam.y) * 0.2 * G.depthK };
}

// The route on the road, in the lane you drive in (G.gps.lane, made in stepGps), from beside you on (routeAhead).
function drawGps(c) {
  const l = G.gps && routeAhead(G.gps.lane);
  if (!l || l.length < 2) return;
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  pathPts(c, l);
  c.strokeStyle = G.rain > 0.02 ? '#122335de' : INK + 'b0'; c.lineWidth = 10 + 2 * G.rain; c.stroke();
  c.strokeStyle = ROUTE; c.lineWidth = 7; c.stroke();
  c.strokeStyle = '#fff6b8a8'; c.lineWidth = 1; c.setLineDash([4, 5]); c.stroke();
  c.restore();
}
