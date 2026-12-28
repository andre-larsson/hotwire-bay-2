'use strict';
// ---------------------------------------------------------------------------
// Game state, world population, the loop, boot.
// ---------------------------------------------------------------------------
const G = {
  state: 'title', paused: false, time: 0, frame: 0, clock: 480, payDay: 0,
  vehicles: [], peds: [], bullets: [], pickups: [], particles: [], decals: [], floaters: [], sprays: [], broken: [],
  cam: { x: 0, y: 0, zoom: 1 }, fast: [], solid: [], shx: 0, shy: 0, shake: 0, quest: null,
  heat: { v: 0, level: 0, seen: false, unseen: 0, evade: 0, lastX: 0, lastY: 0, done: [] },   // the rest is in resetHunt (09-police.js)
  arrest: 0, polT: 0, blockT: 0, nets: 0, heli: null, heliT: 0,
  night: 0, rain: 0, wet: 0, wx: { t: 200, on: false, k: 0, lock: false }, vw: 800, vh: 600, dpr: 1, rs: 2, dirty: 0, miss: false, maxChunks: 40, roofBudget: 14e6, chunkBudget: 2, warm: 0, depthK: 1, viewR: 800, spawnT: 0, parkT: 0, saveT: 0,
  gps: null, gpsT: 0, nav: null, waypoint: null, boards: {}, hotType: 'sports', downT: 0, god: false, titleA: rnd() * TAU,
};

function resize() {
  G.vw = cv.clientWidth || innerWidth; G.vh = cv.clientHeight || innerHeight;
  G.dpr = Math.min(window.devicePixelRatio || 1, 2, G.rs); G.dirty = 2;
  cv.width = Math.round(G.vw * G.dpr); cv.height = Math.round(G.vh * G.dpr);
  lightCv.width = Math.ceil(G.vw / 2); lightCv.height = Math.ceil(G.vh / 2);
  const zmin = Math.min(G.vw, G.vh) / (G.vw < 720 ? 560 : 700) * 0.5;
  G.maxChunks = clamp(Math.ceil((G.vw / zmin / CPX + 3) * (G.vh / zmin / CPX + 3)) + 12, 28, 90);
  G.roofBudget = G.vw < 720 ? 6e6 : 14e6;
}

function loadWorld(seedText) {
  W = generateWorld(seedText);
  clearChunks(); buildMap();
  G.vehicles = []; G.peds = []; G.bullets = []; G.pickups = []; G.particles = []; G.decals = []; G.floaters = []; G.sprays = []; G.broken = [];
  G.quest = null; G.gps = null; G.nav = null; G.waypoint = null; G.boards = {}; G.heli = null; G.warm = 3;
  if (G.state === 'title') {   // the county behind the title card, on a save of its own, with Bay Talk's listening record kept (talkStore) and the radio's level of the save there is
    const sv = readSave(), talk = S.talk;
    S = newSave(seedText, sv?.grain ?? S.grain); S.talk = talk; if (sv && sv.radioVol != null) S.radioVol = sv.radioVol;
    initProgress();
  }
  talkCounty();
}

// ---- keeping the streets, roads and water populated around the player ---------
// The village you start in is a quiet place: nothing faster than CALM_MAX px/s parks or drives there, or on
// the country roads within CALM_REACH tiles of it. The fast cars and bikes are out in the other towns, the
// city and the wider county. Spots with a fixed type (the airstrip, the speedway) keep their cars.
const CALM_MAX = 420, CALM_REACH = 40;
function calmAt(x, y, d) {
  if (d >= 0) return d === W.starter;
  const o = W.towns[W.districts[W.starter].town];
  return x > (o.X0 - CALM_REACH) * TILE && x < (o.X1 + CALM_REACH) * TILE && y > (o.Y0 - CALM_REACH) * TILE && y < (o.Y1 + CALM_REACH) * TILE;
}
function mixAt(x, y, d) { const m = TRAFFIC_MIX[d >= 0 ? W.districts[d].type : 'rural']; return calmAt(x, y, d) ? m.filter(e => VTYPES[e[0]].max <= CALM_MAX) : m; }
function spawnTraffic(rMin, rMax, warm) {
  for (let tries = 0; tries < 3; tries++) {
    const a = rnd() * TAU, r = rnd.range(Math.max(rMin, 120), rMax), ne = nearestEdge(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, 520, true);
    if (!ne || ne.e.len < 200 || ne.e.kind === 'dirt') continue;
    const e = ne.e, s = clamp(ne.s, 70, e.len - 70), fwd = rnd.chance(0.5), lane = rnd.int(0, e.hw - 1), p = lanePoint(e, fwd, fwd ? s : e.len - s, lane), x = p.x, y = p.y, tx = p.tx, ty = p.ty;
    if (dist(x, y, P.x, P.y) < rMin || (!warm && onScreen(x, y, 70))) continue;
    let clear = true;
    for (const v of G.vehicles) if (Math.abs(v.x - x) + Math.abs(v.y - y) < 110) { clear = false; break; }
    if (!clear) continue;
    const d = W.districtAt(x, y), type = rnd() < 0.02 ? 'police' : rnd.weighted(mixAt(x, y, d));
    const v = makeVehicle(type, x, y, Math.atan2(ty, tx));
    startTraffic(v, e, fwd, lane, s); v.vx = tx * e.speed * 0.6; v.vy = ty * e.speed * 0.6;
    return;
  }
}
function spawnPed(rMin, rMax, warm) {
  for (let i = 0; i < 6; i++) {
    const a = rnd() * TAU, r = rnd.range(rMin, rMax), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
    if (W.tileAt(x, y) !== T.WALK || (!warm && onScreen(x, y, 30))) continue;
    pickWander(makePed(rnd() < 0.015 ? 'cop' : 'civ', x, y));
    return;
  }
}
function stepSpawns(dt, warm) {
  G.spawnT -= dt;
  if (G.spawnT > 0 && !warm) return;
  G.spawnT = 0.14;
  const px = P.x, py = P.y, vr = G.viewR, rMin = warm ? 0 : vr + 60;
  const dId = W.districtAt(px, py), cfg = dId >= 0 ? DTYPES[W.districts[dId].type] : null, dayK = 1 - 0.5 * G.night;
  let cars = 0, peds = 0, sails = 0;
  for (const v of G.vehicles) {
    if (jobCar(v) || v === P.veh) continue;   // jobCar: the car of a job you stepped out of, the fare's own car too, waits for you
    const far = dist(v.x, v.y, px, py);
    if (v.npc && v.ai && v.ai.kind === 'traffic') { cars++; if (far > vr + 900 || (v.ai.stuck > 12 && far > vr + 90)) v.gone = true; }
    else if (v.npc && v.ai && v.ai.kind === 'sail') { sails++; if (far > vr + 1300) v.gone = true; }
    else if (far > vr + (v.owned ? 2800 : 1400)) v.gone = true;
  }
  for (const p of G.peds) { if (p.q) continue; if (dist(p.x, p.y, px, py) > vr + 680) p.gone = true; else if (!p.dead && p.kind === 'civ') peds++; }
  if (cars < Math.round((cfg ? 18 * cfg.cars : 9) * dayK)) spawnTraffic(rMin, vr + 520, warm);
  if (cfg && peds < Math.round(26 * cfg.peds * dayK * (1 - 0.45 * G.rain))) spawnPed(rMin, vr + 420, warm);   // fewer people walk in the rain
  G.parkT -= 0.14;
  if (G.parkT > 0 && !warm) return;
  G.parkT = 0.8;
  const reachR = vr + 720, c0x = clamp(Math.floor((px - reachR) / CPX), 0, W.CW - 1), c1x = clamp(Math.floor((px + reachR) / CPX), 0, W.CW - 1), c0y = clamp(Math.floor((py - reachR) / CPX), 0, W.CHH - 1), c1y = clamp(Math.floor((py + reachR) / CPX), 0, W.CHH - 1);
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) for (const s of W.cS[cy * W.CW + cx]) {
    if (s.v || s.taken || (!s.type && thash(s.id, W.seed % 997 + S.day) % 100 >= 52)) continue;
    const far = dist(s.x, s.y, px, py);
    if (far > reachR || (!warm && far < vr + 50)) continue;
    let clear = true;
    for (const v of G.vehicles) if (Math.abs(v.x - s.x) + Math.abs(v.y - s.y) < 60) { clear = false; break; }
    if (clear) s.v = makeVehicle(s.type || rnd.weighted(mixAt(s.x, s.y, s.d).filter(m => m[0] !== 'taxi' && m[0] !== 'bus')), s.x, s.y, s.a, { parked: true, spot: s.id });
  }
  // boats at the piers, and a few out on the water
  for (const m of W.moor) {
    if (m.v || m.taken || thash(m.id, W.seed % 991 + S.day) % 100 >= 72) continue;
    const far = dist(m.x, m.y, px, py);
    if (far > reachR || (!warm && far < vr + 50)) continue;
    const h = thash(m.id * 5, 77) % 100;
    m.v = makeVehicle(h < 45 ? 'skiff' : h < 80 ? 'speedboat' : 'jetski', m.x, m.y, m.a, { parked: true, moor: m.id });
  }
  if (sails < 3) {
    const a = rnd() * TAU, r = warm ? rnd.range(200, vr + 400) : vr + rnd.range(120, 500), x = px + Math.cos(a) * r, y = py + Math.sin(a) * r;
    if (waterAt(x, y) && W.tileAt(x, y) === T.WATER && waterAt(x + 120, y) && waterAt(x - 120, y) && waterAt(x, y + 120) && waterAt(x, y - 120)) {
      const v = makeVehicle(rnd.chance(0.6) ? 'skiff' : 'speedboat', x, y, rnd() * TAU);
      v.npc = true; v.ai = { kind: 'sail', t: 0, tx: x, ty: y, avT: 0, av: 0, panic: 0 };
    }
  }
}
function prewarm() {
  G.viewR = Math.hypot(G.vw, G.vh) / 2 / (G.cam.zoom || 1);
  for (let i = 0; i < 70; i++) stepSpawns(1, true);
  G.warm = 3;
}
function sweep() {
  for (let i = G.vehicles.length - 1; i >= 0; i--) { const v = G.vehicles[i]; if (v.gone) { if (v.spot >= 0) W.spots[v.spot].v = null; if (v.moor >= 0) W.moor[v.moor].v = null; if (P.veh === v) P.veh = null; G.vehicles.splice(i, 1); } }
  for (let i = G.peds.length - 1; i >= 0; i--) if (G.peds[i].gone) G.peds.splice(i, 1);
}

function stepGps(dt) {
  if (G.leadT <= 0 || !Number.isFinite(G.leadT)) { G.lead = campaignLead(); G.open = openDistricts(); G.leadT = 0.25; stepAskLead(); }
  G.leadT -= dt;
  const lead = visibleLead();
  // a job alone says where to go: your own waypoint stays on the map and is taken up again after it, also while the job has no marker
  let m = G.quest ? null : G.waypoint || (lead && lead.poi), bd = Infinity;
  if (G.quest) for (const q of G.quest.markers) { if (q.dim) continue; const d = dist(P.x, P.y, q.e ? q.e.x : q.x, q.e ? q.e.y : q.y); if (d < bd) { bd = d; m = q; } }
  if (!m) { G.nav = null; G.gps = null; return; }
  const tx = m.e ? m.e.x : m.x, ty = m.e ? m.e.y : m.y, d = dist(P.x, P.y, tx, ty);
  G.nav = { x: tx, y: ty, lead: !!lead && m === lead.poi };   // a district lead gets the route line, never the sat-nav voice
  if (m === G.waypoint && d < 90) { G.waypoint = null; G.gps = null; return; }
  G.gpsT -= dt;
  if (G.gpsT > 0) return;
  G.gpsT = 0.7;
  if (d < 280 || (P.veh && P.veh.t.boat) || P.swim || W.tileAt(tx, ty) === T.WATER || (G.quest && G.quest.noGps)) { G.gps = null; return; }
  const r = routePts(P.x, P.y, tx, ty);
  G.gps = r ? { pts: r.pts, lane: lanePts(r.pts), nodes: r.nodes } : null;   // pts on the centre lines (the map, the radar), lane in the right lane (on the road)
}

// Weather: dry spells and showers. G.rain is how hard it is raining now, and G.wet how wet the roads are:
// they soak in a few seconds and take a minute and a half to dry. A wet road has less grip (stepVehicle).
// A landmark event is timed on a dry course, so the rain holds off while one runs.
function stepWeather(dt) {
  const w = G.wx, ev = !!(G.quest && G.quest.ev);
  if (w.lock) return;
  w.t -= dt;
  if (w.t <= 0) { w.on = !w.on; w.k = w.on ? rnd.range(0.55, 1) : 0; w.t = w.on ? rnd.range(90, 210) : rnd.range(240, 540); }
  if (w.on && !ev && G.rain > 0.3) tip('rain', 'Rain. The roads are slippery until they dry.');
  G.rain += clamp((ev ? 0 : w.k) - G.rain, -dt * (ev ? 0.3 : 0.06), dt * 0.05);
  G.wet += clamp(G.rain - G.wet, -dt * (ev ? 0.3 : 0.011), dt * 0.07);
}
// For the test tools and the console: fix the weather at k (0 dry, 1 a downpour), or pass nothing to let it run.
function setWeather(k) { const w = G.wx; w.lock = k != null; if (w.lock) { G.rain = G.wet = w.k = k; w.on = k > 0; } }

// Saltmere light (genSaltmere, 05-world.js): a toast the first time you walk onto the islet, kept in S.saltmere, and
// the bell-buoy. It rocks on a swell that comes and goes, higher in the rain, and tolls at the end of each swing
// while the swell is up. Both come from the clock, so the picture (drawBuoy) and the sound agree.
const BUOY_W = TAU / 2.6;
const buoySwell = (t, rain) => (0.05 + 0.3 * Math.max(0, Math.sin(t * 0.19 + 0.7) * Math.sin(t * 0.083 + 2.1))) * (1 + rain);
const buoyTilt = (t, rain) => buoySwell(t, rain) * Math.sin(BUOY_W * t);
function stepSaltmere(dt) {
  const sm = W.saltmere;
  if (!sm || P.dead) return;
  if (!S.saltmere && dist(P.x, P.y, sm.x, sm.y) < 4.3 * TILE && W.tileAt(P.x, P.y) !== T.WATER) { S.saltmere = 1; toast('A lantern burns on the bottom step. The keeper has gone down.', true); }
  const b = sm.buoy, t = G.time, sw = b ? buoySwell(t, G.rain) : 0, end = x => Math.floor(BUOY_W * x / Math.PI + 0.5);
  if (b && sw > 0.12 && end(t) !== end(t - dt)) sfxAt('buoy', b.x, b.y, clamp((sw - 0.08) * 3.5, 0.35, 1), 1600);
}

function stepWorld(dt) {
  stepSpawns(dt);
  for (const v of G.vehicles) {
    if (v.gone) continue;
    if (v.npc && v.ai) { const k = v.ai.kind; if (k === 'traffic') trafficAI(v, dt); else if (k === 'police') policeAI(v, dt); else if (k === 'racer') racerAI(v, dt); else if (k === 'chaser') chaserAI(v, dt); else boatAI(v, dt); }
    stepVehicle(v, dt);
  }
  collideVehicles();
  // the cars a bystander jumps clear of: yours and the ones after you, at any speed that would hurt
  G.fast.length = 0;
  for (const v of G.vehicles) if (!v.gone && !v.wreck && !v.t.boat && v.z < 10 && (v === P.veh || (v.npc && v.ai && v.ai.kind !== 'traffic')) && Math.hypot(v.vx, v.vy) > (v.t.pedal ? 230 : 115)) G.fast.push(v);
  // what people on foot step round (pedSteer): you on foot, and the cars you have driven while they stand or creep, near the screen
  G.solid.length = 0;
  if (!P.veh && !P.dead) G.solid.push(P);
  for (const v of G.vehicles) if (v.owned && !v.gone && !v.t.boat && !(v.z > 0) && v.vx * v.vx + v.vy * v.vy < 900 && onScreen(v.x, v.y, 150)) G.solid.push(v);
  stepToll(dt);
  for (const p of G.peds) if (!p.gone) stepPed(p, dt);
  vehiclesVsPeople();
  stepBullets(dt); stepPickups(dt); stepEffects(dt); stepSprays(dt);
}
function step(dt) {
  G.time += dt; G.clock += dt; S.awake += dt;
  S.day = 1 + Math.floor(G.clock / 1440);
  const pd = Math.floor((G.clock - 360) / 1440);
  if (pd > G.payDay) { G.payDay = pd; dailyIncome(); }
  if (P.dead) { G.downT -= dt; if (G.downT <= 0) { if (G.retry) openRetry(); else respawn(); } }   // a failed job offers its checkpoint before the clinic does
  else stepRetry(dt);
  if (G.bonusAt && G.time >= G.bonusAt && !UI.panel && !P.dead && !G.quest && !G.retry && !G.heat.level && (!P.veh || Math.abs(P.veh.speed) < 40)) {
    G.bonusAt = 0;
    if (S.bonuses) openPanel('bonus');
  }
  stepWeather(dt); stepSaltmere(dt); stepPostcards(dt);
  stepPlayer(dt);
  stepPolice(dt); stepHeli(dt);
  stepWorld(dt);
  stepHeat(dt); stepQuest(dt); stepMission(dt); stepStyle(dt); stepGps(dt); stepSatnav(dt); stepCamera(dt); stepFog(dt);
  sweep();
  G.saveT += dt; if (G.saveT > 45) { G.saveT = 0; saveGame(); }
}
function stepTitle(dt) {
  G.time += dt; G.titleA += dt * 0.03;
  const o = W.towns[0], x = (o.X0 + o.X1) / 2 * TILE + Math.cos(G.titleA) * (o.X1 - o.X0) * TILE * 0.42, y = (o.Y0 + o.Y1) / 2 * TILE + Math.sin(G.titleA * 1.31) * (o.Y1 - o.Y0) * TILE * 0.5;
  P.x = x; P.y = y; P.dead = true; P.veh = null;
  G.cam.x = x; G.cam.y = y; G.cam.zoom = Math.max(0.5, Math.min(G.vw, G.vh) / 900); G.shx = G.shy = 0;
  G.viewR = Math.hypot(G.vw, G.vh) / 2 / G.cam.zoom;
  G.clock = 600 + G.time * 6;
  stepWorld(dt); sweep();
  stepTitleRadio();
}

function startGame(seedText, save) {
  G.state = 'boot';
  if (!W || W.seedText !== seedText) loadWorld(seedText);
  else { G.vehicles = []; G.peds = []; G.bullets = []; G.pickups = []; G.particles = []; G.decals = []; G.floaters = []; G.sprays = []; for (const s of W.spots) { s.v = null; s.taken = false; } for (const m of W.moor) { m.v = null; m.taken = false; } for (const o of G.broken) o.dead = false; G.broken = []; }
  const talk = S.talk;
  S = save || newSave(seedText, S.grain);
  if (!save) S.talk = talk;   // a new game keeps Bay Talk's listening record (a save there was has it already: talkStore)
  initProgress();
  talkReset();   // what Bay Talk has seen is this save's
  auMute();   // the save's sound switch and levels (the title card's radio stops: it plays only on the title)
  G.clock = S.clock; G.payDay = Math.floor((G.clock - 360) / 1440); G.time = 0; G.quest = null; G.retry = null; G.boards = {}; G.gps = null; G.waypoint = null; G.heli = null; G.heliT = 0;
  G.heat.v = 0; G.heat.level = 0; G.arrest = 0; G.hotType = rnd.pick(['sedan', 'compact', 'pickup', 'van', 'sports', 'suv']);
  ST.pts = 0; ST.mult = 1; ST.t = 0;
  if (!G.wx.lock) { G.rain = G.wet = 0; Object.assign(G.wx, { t: rnd.range(150, 330), on: false, k: 0 }); }
  const h = W.home;
  Object.assign(P, { x: h.x, y: h.y, a: Math.atan2(h.ny, h.nx), hp: clamp(S.hp || 100, 10, P.maxHp), armor: S.armor || 0, weapon: S.weapon || 'fist', veh: null, dead: false, flash: 0, cd: 0, stamina: 1, breath: 1, swim: false, lastHurt: -99, lastAttack: -99, windUntil: 0, spd: 0, stepT: -9 });
  G.cam.x = P.x; G.cam.y = P.y; G.cam.zoom = Math.min(G.vw, G.vh) / 700;
  LATER.length = 0; UI.tick = null; UI.afterPay = null; G.lead = null; G.open = null; G.leadT = 0; G.askLead = 0; G.state = 'play'; G.paused = false; UI.lastD = -2; UI.last = {};
  $('title').hidden = true; $('hud').hidden = false; $('overlay').hidden = true; setTouchUI(IN.touch);
  G.bonusAt = 0; awardPerkGoals();
  prewarm();
  if (!save) {   // a tired first car, parked on the pavement by your door
    const tx = -h.ny, ty = h.nx;
    openIntro(makeVehicle('compact', h.x + tx * 74, h.y + ty * 74, Math.atan2(ty, tx), { parked: true, owned: true, hp: 60, color: '#8c8f94', radio: TR.played ? TR.key : '' }));   // on the station you heard on the title
  } else if (!S.intro) openIntro();   // left before the first day was done: offer it again
  else { toast('Back in ' + dn(W.starter) + '. Day ' + S.day + '.'); if (noLead()) askLead(3); }
  saveGame();
}
function toTitle() {
  G.state = 'title'; G.paused = false; G.quest = null; G.gps = null; G.heat.v = 0; G.heat.level = 0; G.heli = null; G.rain = G.wet = 0;
  G.vehicles = []; G.peds = []; G.bullets = []; G.pickups = [];
  for (const s of W.spots) { s.v = null; s.taken = false; }
  for (const m of W.moor) { m.v = null; m.taken = false; }
  stopRadio();
  talkCounty();   // a chase, breaking news or Mindful Miles from the game stays behind: the title's Bay Talk has no game
  $('seedIn').value = W.seedText;
  showTitle();
}

// The street is drawn at the screen's pixel density, up to 2 (G.dpr). When the frames come slower than the
// screen shows them, it is drawn at a lower density, a quarter step a window, down to 1 (G.rs), and it goes
// back up after a spell of frames well on time, waiting longer each time it had to come down: the street gets a
// little softer instead of the game slower. If going down all the way does not make the frames quicker (a
// browser that holds them to 30 a second to save power, say), it goes back to where it was and does not try
// again for a while, longer each time. The interface is HTML and stays sharp. Judged over windows of 60 frames.
const RS = { w: [], best: 1000 / 60, good: 0, hold: 4, from: 0, top: 0, off: 0, fails: 0 };   // best: the screen's pace, 60 Hz or quicker
function stepRes(ms) {
  if (G.state !== 'play' || G.paused || ms > 120 || G.miss) return;   // only frames of the street that ran, with all its ground drawn
  const w = RS.w; w.push(ms);
  if (w.length < 60) return;
  const mean = w.reduce((a, b) => a + b, 0) / w.length; w.sort((a, b) => a - b);
  RS.best = Math.min(RS.best, Math.max(4, w[12])); w.length = 0;   // the screen's own pace: the quicker frames
  const full = Math.min(window.devicePixelRatio || 1, 2), slow = Math.max(18, RS.best * 1.3);
  if (RS.off > 0) RS.off--;
  if (mean > slow && G.dpr > 1 && !RS.off) {   // down a step
    if (!RS.from) { RS.from = mean; RS.top = G.dpr; RS.hold = Math.min(64, RS.hold * 2); }
    G.rs = Math.max(1, G.dpr - 0.25); RS.good = 0; resize(); return;
  }
  if (RS.from) {   // the way down is over: did it help?
    if (mean > RS.from * 0.9) { G.rs = RS.top; RS.off = Math.min(600, 30 << RS.fails++); resize(); }
    RS.from = 0; return;
  }
  if (mean < slow * 0.8 && G.dpr < full && ++RS.good >= RS.hold) { G.rs = Math.min(full, G.dpr + 0.25); RS.good = 0; resize(); }
}

let _last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.034, Math.max(0.001, (now - _last) / 1000 || 0.016));
  stepRes(now - _last);
  _last = now; G.frame++;
  stepPad();   // before the game's step, which reads what it finds
  if (G.state === 'title') stepTitle(dt);
  else if (G.state === 'play' && !G.paused) step(dt);
  // Behind a panel the street stands still, so it is drawn only until it is all there, or again after a change.
  if (G.state !== 'play' || !G.paused || G.dirty > 0 || G.miss) { render(); G.dirty--; }
  if (G.state === 'play') updateHud(dt);
  stepAudio();
  IN.hit = {};
}

function boot(data) {
  cv = $('cv'); ctx = cv.getContext('2d');
  lightCv = document.createElement('canvas'); lightCtx = lightCv.getContext('2d');
  resize(); addEventListener('resize', resize);
  bindPs5(); bindInput(); bindPad(); bindUI();
  const save = (data && data.save) || null, seed = save ? save.seed : randomSeed(), sv = !save && readSave();
  if (sv && sv.talk) S.talk = sv.talk;   // the title card's Bay Talk goes on from the save there is
  $('seedIn').value = seed;
  loadWorld(seed);
  if (save) startGame(seed, save); else showTitle();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { saveGame(); IN.k = {}; } });   // the radio plays on (stepAudio)
  requestAnimationFrame(frame);
}

// Keep a running game alive when a hosted page is updated under the player.
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => { if (G.state === 'play') { saveGame(); return { save: S }; } return {}; });
const _go = d => { const run = () => boot(d || {}); if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]).then(run, run); else run(); };
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(_go); else _go((window.claude && window.claude.hot && window.claude.hot.data) || {});
window.__hb = { G, P, ST, get S() { return S; }, get W() { return W; }, startGame, openPanel, addHeat, genOffer, startQuest, finishQuest, failQuest, makeVehicle, makePed, enterVehicle, exitVehicle, damageVehicle, hurtPed, hurtPlayer, playerDown, saveGame, routePts, nearestEdge, startTraffic, storeCar, takeCar, buyUpgrade, startCab, poiDistrict, surfaceAt, bigOffer, takeoverOffer, startEvent, holds, countHolds, trust, dailyIncome, weather: setWeather };
