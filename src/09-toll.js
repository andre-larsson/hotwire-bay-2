'use strict';
// ---------------------------------------------------------------------------
// The toll booth (W.toll, placed by genToll): an island in the middle of the
// road with a booth on it, a barrier arm across each direction and a seagull
// on the roof. Traffic slows and the arm lifts for it. You stop beside the
// booth for a second and pay, or drive through the arm and break it: a style
// bonus, and a small crime if the police are near. Broken arms are mended in
// the morning (G.broken). The seagull flies up when a fast car (G.fast) comes
// near, circles once and lands TOLL_GULL seconds later: its whole flight
// follows from the moment it took off (W.toll.gullT).
// ---------------------------------------------------------------------------
const TOLL = 10;                                  // dollars, each way
const TOLL_IW = 6, TOLL_IL = 40;                  // the island: half its width and half its length, px
const TOLL_BW = 7, TOLL_BL = 14, TOLL_BH = 28;    // the booth: half width, half length, height
const TOLL_A = 17;                                // each arm stands this far past the middle of the booth, in its direction of travel
const TOLL_GULL = 20, GULL_R = 210;               // seconds the seagull is up, and the radius of its circle
const TOLL_KZ = 0.0006;                           // how far a raised point leans away from the middle of the view, per px of height and of distance (as roofs do)

// A point in the booth's frame: a along the road (t points at the bridge), n across it (n = t turned right).
const _tf = { a: 0, n: 0 };
function tollFrame(B, x, y) { const dx = x - B.x, dy = y - B.y; _tf.a = dx * B.tx + dy * B.ty; _tf.n = dx * B.nx + dy * B.ny; return _tf; }
// The arm on side n of the island is for the traffic that keeps right there: it goes along sg * t.
const tollArmAt = (B, n) => B.arms[n >= 0 ? 0 : 1];

// Traffic: the speed to keep near the booth. It slows on the way in, waits if the arm is still down, and goes
// through at a crawl. Infinity when the booth is not in its way.
function tollPace(v) {
  const B = W.toll;
  if (!B || Math.abs(v.x - B.x) + Math.abs(v.y - B.y) > 700) return Infinity;
  const f = tollFrame(B, v.x, v.y), h = Math.cos(v.a) * B.tx + Math.sin(v.a) * B.ty, hl = v.t.len / 2;
  if (Math.abs(f.n) > B.hw + 30 || Math.abs(h) < 0.3) return Infinity;
  const arm = tollArmAt(B, f.n), d = (arm.sg * TOLL_A - f.a) * Math.sign(h);   // centre to the arm, ahead of the car
  if (d > 320 || d < -hl - 10) return Infinity;
  if (d <= 0) return 120;
  if (!arm.dead && arm.lift < 0.6 && d < hl + 30) return 0;
  return 95 + Math.max(0, d - 40) * 1.25;
}
// Racers, chasers and the police drive down the middle of the road. Near the booth they aim for their own side
// of the island instead. Returns the point to steer at (a shared object).
const _ta = { x: 0, y: 0 };
function tollAvoid(v, x, y) {
  const B = W.toll;
  _ta.x = x; _ta.y = y;
  if (!B || Math.abs(v.x - B.x) + Math.abs(v.y - B.y) > 600) return _ta;
  const f = tollFrame(B, v.x, v.y), va = f.a, vn = f.n, g = tollFrame(B, x, y), ta = g.a, sg = ta >= va ? 1 : -1;
  if (Math.abs(vn) > B.hw + 60 || sg * va > TOLL_IL + v.t.len / 2 || sg * ta < -TOLL_IL - 20) return _ta;   // off the road, past the island, or not going past it
  const side = sg * Math.max(22, TOLL_IW + v.t.wid / 2 + 8), a = sg * Math.min(sg * ta, TOLL_IL + 140);
  _ta.x = B.x + B.tx * a + B.nx * side; _ta.y = B.y + B.ty * a + B.ny * side;
  return _ta;
}

// The island is solid: cars bounce off it as they do off a wall.
function tollSolid(B, v) {
  const o = v.t.len / 2 - v.t.wid / 2, r = v.t.wid / 2, fx = Math.cos(v.a), fy = Math.sin(v.a);
  for (let k = -1; k <= 1; k++) {
    const cx = v.x + fx * o * k, cy = v.y + fy * o * k, f = tollFrame(B, cx, cy);
    let da = f.a - clamp(f.a, -TOLL_IL, TOLL_IL), dn = f.n - clamp(f.n, -TOLL_IW, TOLL_IW), d = Math.hypot(da, dn), pen = r - d;
    if (d >= r) continue;
    if (d < 0.01) { da = 0; dn = f.n >= 0 ? 1 : -1; d = 1; pen = r + TOLL_IW - Math.abs(f.n); }   // the centre is inside: out through the nearer side
    const nx = (B.tx * da + B.nx * dn) / d, ny = (B.ty * da + B.ny * dn) / d;
    v.x += nx * pen; v.y += ny * pen;
    const vn = v.vx * nx + v.vy * ny;
    if (vn >= 0) continue;
    v.vx -= 1.25 * vn * nx; v.vy -= 1.25 * vn * ny; v.vx *= 0.97; v.vy *= 0.97;
    v.a += clamp((fx * ny - fy * nx) * k * -vn * 0.0006, -0.12, 0.12);
    if (-vn > 95) { damageVehicle(v, (-vn - 95) * 0.085, 'env'); sparks(cx - nx * r, cy - ny * r, 5); sfxAt('crash', v.x, v.y, clamp(-vn / 400, 0.2, 1)); if (v === P.veh) G.shake = Math.min(12, G.shake + -vn / 60); }
  }
}
// A car against an arm that is down. Yours, nosing up to it, is held. Anything faster breaks it.
function tollArm(B, arm, v) {
  const o = v.t.len / 2 - v.t.wid / 2, r = v.t.wid / 2 + 1.5, fx = Math.cos(v.a), fy = Math.sin(v.a), A = arm.sg * TOLL_A, n1 = B.hw + 2;
  for (let k = -1; k <= 1; k++) {
    const f = tollFrame(B, v.x + fx * o * k, v.y + fy * o * k), an = arm.sg * f.n, da = f.a - A, dn = an < TOLL_IW ? TOLL_IW - an : an > n1 ? an - n1 : 0;
    if (da * da + dn * dn >= r * r) continue;
    const va = v.vx * B.tx + v.vy * B.ty;
    if (v === P.veh && Math.abs(va) < 70) {
      const s = da ? Math.sign(da) : -Math.sign(va) || 1, push = s * Math.sqrt(r * r - dn * dn) - da;
      v.x += B.tx * push; v.y += B.ty * push;
      if (va * s < 0) { v.vx -= va * B.tx; v.vy -= va * B.ty; }
      return;
    }
    tollBreak(B, arm, v);
    return;
  }
}
function tollBreak(B, arm, v) {
  arm.dead = true; G.broken.push(arm);
  const A = arm.sg * TOLL_A, m = arm.sg * (TOLL_IW + B.hw + 2) / 2, x = B.x + B.tx * A + B.nx * m, y = B.y + B.ty * A + B.ny * m, sp = Math.hypot(v.vx, v.vy);
  arm.deb = { x, y, a: Math.atan2(B.ny, B.nx), vx: v.vx * 0.7 + (rnd() - 0.5) * 70, vy: v.vy * 0.7 + (rnd() - 0.5) * 70, va: rnd.range(-12, 12), z: 9, vz: 90 + sp * 0.25 };
  v.vx *= 0.94; v.vy *= 0.94;
  sparks(x, y, 5); sfxAt('crash', x, y, 0.55);
  for (let k = 0; k < 6; k++) part('spark', x, y, v.vx * 0.5 + (rnd() - 0.5) * 180, v.vy * 0.5 + (rnd() - 0.5) * 180, 0.4 + rnd() * 0.4, 2.4, k % 2 ? '#e2463f' : '#fff8ea');
  if (v === P.veh) { S.stats.smashed++; style('Toll dodger', 80); crime(0.6, 0); }
}

function stepToll(dt) {
  const B = W.toll;
  if (!B || Math.abs(P.x - B.x) + Math.abs(P.y - B.y) > 3200) return;
  const pv = P.veh && !P.veh.t.boat ? P.veh : null, wait = [Infinity, Infinity];
  for (const arm of B.arms) arm.want = false;
  if (pv) {   // your car, in front of an arm you have not paid for: it does not lift for the cars queued behind you
    const f = tollFrame(B, pv.x, pv.y), arm = tollArmAt(B, f.n), d = TOLL_A - arm.sg * f.a;
    if (B.paid !== arm.sg && Math.abs(f.n) < B.hw + 30 && d > -pv.t.len / 2 - 8) wait[arm.sg > 0 ? 0 : 1] = d;
  }
  for (const v of G.vehicles) {
    if (v.gone || v.t.boat || v.z > 10 || Math.abs(v.x - B.x) + Math.abs(v.y - B.y) > 700) continue;
    tollSolid(B, v);
    // the arms lift for whoever the game drives on its way through, and for you once you have paid
    const f = tollFrame(B, v.x, v.y), h = Math.cos(v.a) * B.tx + Math.sin(v.a) * B.ty, arm = tollArmAt(B, f.n);
    if (Math.abs(h) > 0.3 && Math.abs(f.n) < B.hw + 30 && (v === pv ? B.paid === arm.sg : v.npc && !v.wreck)) {
      const d = (arm.sg * TOLL_A - f.a) * Math.sign(h);
      if (d > -v.t.len / 2 - 8 && d < Math.max(220, Math.abs(v.speed) * 1.3) && !(Math.sign(h) === arm.sg && wait[arm.sg > 0 ? 0 : 1] < d)) arm.want = true;
    }
    for (const a of B.arms) if (!a.dead && a.lift < 0.5) tollArm(B, a, v);
  }
  if (!P.veh && !P.dead && !P.swim) {   // on foot: the island is a kerb to stand on, the booth is in the way
    const f = tollFrame(B, P.x, P.y), da = f.a - clamp(f.a, -TOLL_BL, TOLL_BL), dn = f.n - clamp(f.n, -TOLL_BW, TOLL_BW), d = Math.hypot(da, dn);
    if (d < P.r) {
      if (d < 0.01) { const push = (f.a >= 0 ? 1 : -1) * (P.r + TOLL_BL) - f.a; P.x += B.tx * push; P.y += B.ty * push; }   // inside: out at an end, onto the island
      else { const k = (P.r - d) / d; P.x += (B.tx * da + B.nx * dn) * k; P.y += (B.ty * da + B.ny * dn) * k; }
    }
  }
  // paying: a second at a standstill beside the booth, in front of the arm
  if (pv && !P.dead) {
    const f = tollFrame(B, pv.x, pv.y), arm = tollArmAt(B, f.n), d = TOLL_A - arm.sg * f.a, an = Math.abs(f.n);
    if (!arm.dead && B.paid !== arm.sg && an > TOLL_IW && an < B.hw + 14 && d > 0 && d < 120 && Math.abs(pv.speed) < 20) {
      B.payT += dt;
      if (B.payT >= 1) {
        B.payT = 0;
        if (spend(TOLL)) { B.paid = arm.sg; floater(pv.x, pv.y - 30, '-' + fmtCash(TOLL) + ' toll', '#ffe08a', 15); tip('toll', 'Toll paid. The arm lifts. Some people drive through it instead: it breaks, and the police mind if they see.'); }
        else if (!B.short) { B.short = true; toast('The toll is ' + fmtCash(TOLL) + '. You are short.'); }
      }
    } else B.payT = 0;
    if (B.paid && (dist(pv.x, pv.y, B.x, B.y) > 400 || (B.paid === arm.sg && d < -pv.t.len / 2 - 10))) B.paid = 0;
  } else B.paid = 0;
  if (dist(P.x, P.y, B.x, B.y) > 400) B.short = false;
  for (const arm of B.arms) {
    if (!arm.dead) { arm.deb = null; arm.lift = clamp(arm.lift + (arm.want ? 1.8 : -1.1) * dt, 0, 1); continue; }
    const d = arm.deb;   // the broken arm, thrown: it tumbles, bounces and lies where it lands until the morning
    if (!d || (d.z <= 0 && d.vz === 0 && Math.abs(d.vx) + Math.abs(d.vy) < 1)) continue;
    d.vz -= 640 * dt; d.z += d.vz * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt;
    if (d.z <= 0) {
      d.z = 0; d.vz = d.vz < -60 ? -d.vz * 0.3 : 0;
      const k = Math.exp(-6 * dt); d.vx *= k; d.vy *= k; d.va *= k;
      if (W.tileAt(d.x, d.y) === T.WATER) { splash(d.x, d.y, 6); arm.deb = null; }
    }
  }
  // the seagull: up when something fast comes by, unless it is up already
  const t = G.time - B.gullT;
  if (!(t >= 0 && t < TOLL_GULL)) for (const v of G.fast) if (dist(v.x, v.y, B.x, B.y) < 150) { B.gullT = G.time; break; }
}

// What the HUD says on the way up to the arm.
function tollPrompt() {
  const B = W.toll, v = P.veh;
  if (!B || !v || v.t.boat || Math.abs(v.x - B.x) + Math.abs(v.y - B.y) > 400) return '';
  const f = tollFrame(B, v.x, v.y), arm = tollArmAt(B, f.n), d = TOLL_A - arm.sg * f.a, an = Math.abs(f.n);
  if (arm.dead || B.paid === arm.sg || an < TOLL_IW || an > B.hw + 14 || d < 0 || d > 220 || Math.abs(v.speed) > 160) return '';
  return Math.abs(v.speed) < 20 && d < 120 ? 'Paying the toll' : 'Stop at the booth to pay the toll, ' + fmtCash(TOLL);
}

// ---- drawing ------------------------------------------------------------------
// A point h px up, as the camera sees it: leaning away from the middle of the view, as roofs do.
const _tu = { x: 0, y: 0 };
function tollUp(x, y, h) { const k = h * TOLL_KZ * G.depthK; _tu.x = x + (x - G.cam.x) * k; _tu.y = y + (y - G.cam.y) * k; return _tu; }
function tollHull(pts) {   // convex hull, for shadows
  pts = pts.slice().sort((p, q) => p.x - q.x || p.y - q.y);
  const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), lo = [], hi = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
const tollPoly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); };

const TOLL_LIFT = 1.25;   // radians: how far up a lifted arm stands
const tollPt = (B, a, n) => ({ x: B.x + B.tx * a + B.nx * n, y: B.y + B.ty * a + B.ny * n });
const tollShadow = sun => 'rgba(78,52,112,' + (0.27 * (1 - sun.night) * (1 - 0.75 * G.rain)).toFixed(3) + ')';
// the striped bar of an arm, along a path already begun on c
function tollBar(c, w) {
  c.lineCap = 'butt'; c.lineJoin = 'round';
  c.strokeStyle = INK; c.lineWidth = w + 1.8; c.stroke();
  c.strokeStyle = '#fff8ea'; c.lineWidth = w; c.stroke();
  c.strokeStyle = '#e2463f'; c.setLineDash([7, 7]); c.lineDashOffset = -3; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
}
// A thrown arm: in the air (z > 0) it is drawn after the cars, on the ground before them.
function tollDebris(c, B, d, sun) {
  const Ld = (B.hw + 2 - TOLL_IW - 7) * 0.5, ex = Math.cos(d.a) * Ld, ey = Math.sin(d.a) * Ld, h = d.z + 2, sx = sun.sx * h / 30, sy = sun.sy * h / 30;
  c.strokeStyle = 'rgba(78,52,112,.3)'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(d.x - ex + sx + 1, d.y - ey + sy + 2); c.lineTo(d.x + ex + sx + 1, d.y + ey + sy + 2); c.stroke();
  const q = tollUp(d.x, d.y, h), qx = q.x, qy = q.y;
  c.beginPath(); c.moveTo(qx - ex, qy - ey); c.lineTo(qx + ex, qy + ey); tollBar(c, 2.8);
}

// Under the cars: TOLL on the lanes, the island, the shadows, and a thrown arm lying where it fell.
function drawTollGround(c, vis, sun) {
  const B = W.toll;
  if (!B || !vis(B.x, B.y, B.hw + 240)) return;
  c.save(); c.translate(B.x, B.y); c.rotate(Math.atan2(B.ty, B.tx));
  // TOLL on every lane before its arm, the right way up for whoever drives up to it
  c.font = '800 12px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e2703a';
  for (const sg of [1, -1]) for (let l = 0; (l + 0.5) * TILE < B.hw; l++) { c.save(); c.translate(sg * (TOLL_A - 150), sg * (l + 0.5) * TILE); c.rotate(sg * Math.PI / 2); c.fillText('TOLL', 0, 0); c.restore(); }
  // the island: a kerb with hazard stripes at both ends
  c.fillStyle = COL.curb; rr(c, -TOLL_IL - 1.5, -TOLL_IW - 1.5, TOLL_IL * 2 + 3, TOLL_IW * 2 + 3, 5); c.fill();
  c.fillStyle = COL.walk; rr(c, -TOLL_IL, -TOLL_IW, TOLL_IL * 2, TOLL_IW * 2, 4); c.fill();
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? INK : '#ffc93c'; c.fillRect(e > 0 ? TOLL_IL - 10 + i * 3.4 : -TOLL_IL + i * 3.4, -TOLL_IW, 3.4, TOLL_IW * 2); }
  c.restore();
  // shadows of the booth and of each arm, in the sun
  if (sun.night < 0.95) {
    const sh = tollShadow(sun), so = { x: sun.sx * TOLL_BH / 30, y: sun.sy * TOLL_BH / 30 }, foot = [tollPt(B, -TOLL_BL, -TOLL_BW), tollPt(B, TOLL_BL, -TOLL_BW), tollPt(B, TOLL_BL, TOLL_BW), tollPt(B, -TOLL_BL, TOLL_BW)];
    c.fillStyle = sh; tollPoly(c, tollHull([...foot, ...foot.map(p => ({ x: p.x + so.x, y: p.y + so.y }))])); c.fill();
    c.strokeStyle = sh; c.lineWidth = 3; c.lineCap = 'round';
    for (const arm of B.arms) {
      const L = arm.dead ? 7 : B.hw + 2 - TOLL_IW, th = arm.dead ? 0 : arm.lift * TOLL_LIFT, p0 = tollPt(B, arm.sg * TOLL_A, arm.sg * TOLL_IW), h1 = 10 + L * Math.sin(th), k = arm.sg * L * Math.cos(th);
      c.beginPath(); c.moveTo(p0.x + sun.sx / 3, p0.y + sun.sy / 3); c.lineTo(p0.x + B.nx * k + sun.sx * h1 / 30, p0.y + B.ny * k + sun.sy * h1 / 30); c.stroke();
    }
  }
  for (const arm of B.arms) if (arm.deb && arm.deb.z <= 0) tollDebris(c, B, arm.deb, sun);
  c.lineCap = 'round';
}

// Over the cars: the arms (a post at the far side, the housing on the island, the striped bar between, lifted
// by `lift`) and the booth, glass walls on the sides that face the camera and then the roof.
function drawToll(c, vis, sun) {
  const B = W.toll;
  if (!B || !vis(B.x, B.y, B.hw + 240)) return;
  for (const arm of B.arms) {
    const sg = arm.sg, post = tollPt(B, sg * TOLL_A, sg * (B.hw + 5)), p0 = tollPt(B, sg * TOLL_A, sg * TOLL_IW), ux = B.nx * sg, uy = B.ny * sg;
    c.fillStyle = INK; c.beginPath(); c.arc(post.x, post.y, 2.6, 0, TAU); c.fill();
    c.fillStyle = '#ffc93c'; c.beginPath(); c.arc(post.x, post.y, 1.2, 0, TAU); c.fill();
    // the bar, in pieces that widen as they rise, nearer the camera
    const L = arm.dead ? 7 : B.hw + 2 - TOLL_IW, th = arm.dead ? 0 : arm.lift * TOLL_LIFT, N = 6;
    let last = tollUp(p0.x, p0.y, 10), lx = last.x, ly = last.y;
    for (let i = 1; i <= N; i++) {
      const s = L * i / N, h = 10 + s * Math.sin(th), q = tollUp(p0.x + ux * s * Math.cos(th), p0.y + uy * s * Math.cos(th), h);
      c.beginPath(); c.moveTo(lx, ly); c.lineTo(q.x, q.y); c.lineDashOffset = 0; tollBar(c, 2.8 * (1 + h * 0.005));
      lx = q.x; ly = q.y;
    }
    if (arm.dead) { c.fillStyle = '#fff8ea'; c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(lx - B.tx * 2, ly - B.ty * 2); c.lineTo(lx + ux * 3.5, ly + uy * 3.5); c.lineTo(lx + B.tx * 2, ly + B.ty * 2); c.closePath(); c.fill(); c.stroke(); }   // splintered end
    const hb = tollUp(p0.x - ux, p0.y - uy, 9);
    c.save(); c.translate(hb.x, hb.y); c.rotate(Math.atan2(B.ty, B.tx)); c.fillStyle = '#3b3a5c'; rr(c, -4, -4, 8, 8, 2); c.fill(); c.fillStyle = arm.dead || arm.lift < 0.95 ? '#ff5a4d' : '#7fe08a'; c.beginPath(); c.arc(0, 0, 1.6, 0, TAU); c.fill(); c.restore();
    if (arm.deb && arm.deb.z > 0) tollDebris(c, B, arm.deb, sun);
  }
  const cam = G.cam, at = (a, n, h) => { const p = tollPt(B, a, n), q = tollUp(p.x, p.y, h); return { x: q.x, y: q.y }; };
  const foot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, n]) => tollPt(B, a * TOLL_BL, n * TOLL_BW)), top = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, n]) => at(a * TOLL_BL, n * TOLL_BW, TOLL_BH));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, p = foot[i], q = foot[j], mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    if ((cam.x - mx) * (mx - B.x) + (cam.y - my) * (my - B.y) <= 0) continue;
    c.fillStyle = '#9fd3dc'; tollPoly(c, [p, q, top[j], top[i]]); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();
    c.strokeStyle = 'rgba(42,39,64,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo((p.x + top[i].x) / 2, (p.y + top[i].y) / 2); c.lineTo((q.x + top[j].x) / 2, (q.y + top[j].y) / 2); c.stroke();
  }
  c.fillStyle = B.roof; tollPoly(c, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, n]) => at(a * (TOLL_BL + 2), n * (TOLL_BW + 2), TOLL_BH))); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = shade(B.roof, 0.2); tollPoly(c, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, n]) => at(a * (TOLL_BL - 1.5), n * (TOLL_BW - 1.5), TOLL_BH))); c.fill();
  c.lineCap = 'round';
}

// Where the seagull is, t seconds into its flight (t < 0 or past TOLL_GULL: on the roof). It goes up, out over
// the bridge on a circle that starts and ends at the booth, and comes down where it was.
const _gl = { x: 0, y: 0, h: 0, a: 0, fly: false };
function gullAt(B, t) {
  const sx = B.x + B.tx * (TOLL_BL - 4), sy = B.y + B.ty * (TOLL_BL - 4);
  if (!(t >= 0 && t < TOLL_GULL)) { _gl.x = sx; _gl.y = sy; _gl.h = TOLL_BH + 1; _gl.a = Math.atan2(-B.ty, -B.tx) + 0.6 * Math.sin(G.time * 0.21) + (Math.sin(G.time * 0.9) > 0.6 ? 0.5 : 0); _gl.fly = false; return _gl; }
  const u = t / TOLL_GULL, e = u - 0.3 * Math.sin(TAU * u) / TAU, s = Math.floor(B.gullT * 7) % 2 ? 1 : -1;
  const cx = sx + B.tx * GULL_R, cy = sy + B.ty * GULL_R, ph = Math.atan2(-B.ty, -B.tx) + s * TAU * e;
  _gl.x = cx + Math.cos(ph) * GULL_R; _gl.y = cy + Math.sin(ph) * GULL_R;
  _gl.h = TOLL_BH + 1 + 120 * smooth(0, 0.1, u) * (1 - smooth(0.86, 1, u));
  _gl.a = ph + s * Math.PI / 2; _gl.fly = true;
  return _gl;
}
// A herring gull from above, beak along +x. Wings folded, or spread and shortened by how far they are into a beat.
function gullShape(c, fly, beat) {
  c.lineWidth = 0.9; c.strokeStyle = INK; c.lineJoin = 'round';
  if (fly) for (const s of [-1, 1]) {
    const span = 12 * (1 - 0.5 * beat), back = 2 + 2.5 * beat;
    c.fillStyle = '#b9bfcb'; c.beginPath(); c.moveTo(2.2, s * 1.4); c.quadraticCurveTo(1.6, s * span * 0.65, -1 - back, s * span); c.lineTo(-3.4 - back, s * span * 0.9); c.quadraticCurveTo(-3, s * span * 0.45, -2.6, s * 1.4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.moveTo(-0.2 - back, s * span * 0.82); c.lineTo(-1 - back, s * span); c.lineTo(-3.4 - back, s * span * 0.9); c.lineTo(-2.6 - back, s * span * 0.74); c.closePath(); c.fill();
  }
  c.fillStyle = '#fbfaf6'; c.beginPath(); c.ellipse(-0.6, 0, 5.4, 2.5, 0, 0, TAU); c.fill(); c.stroke();
  if (!fly) { c.fillStyle = '#b9bfcb'; c.beginPath(); c.ellipse(-1.6, 0, 3.8, 2.1, 0, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(-4.2, -1); c.lineTo(-6.6, 0); c.lineTo(-4.2, 1); c.closePath(); c.fill(); }
  c.fillStyle = '#fbfaf6'; c.beginPath(); c.arc(4.4, 0, 2, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(6, -0.7); c.lineTo(8.6, 0); c.lineTo(6, 0.7); c.closePath(); c.fill();
}
// The seagull, after the buildings: on its roof, or in the air with its shadow on the ground below.
function drawGull(c, vis, sun) {
  const B = W.toll;
  if (!B) return;
  const g = gullAt(B, G.time - B.gullT);
  if (!vis(g.x, g.y, 200)) return;
  const day = 1 - sun.night;
  if (g.fly && day > 0.05) {
    c.fillStyle = 'rgba(78,52,112,' + (0.22 * day).toFixed(3) + ')';
    c.beginPath(); c.ellipse(g.x + sun.sx * g.h / 30, g.y + sun.sy * g.h / 30, 7, 3, g.a, 0, TAU); c.fill();
  }
  const t = G.time - B.gullT, u = t / TOLL_GULL, beating = g.fly && (u < 0.12 || u > 0.86 || (G.time + B.gullT) % 3.2 < 0.8), beat = beating ? Math.abs(Math.sin(G.time * 13)) : 0.08;
  const q = tollUp(g.x, g.y, g.h);
  c.save(); c.translate(q.x, q.y); c.rotate(g.a); c.scale(1.3, 1.3); gullShape(c, g.fly, beat); c.restore();
}
