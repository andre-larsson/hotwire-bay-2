'use strict';
// ---------------------------------------------------------------------------
// Player: input, walking, swimming, driving, shooting, style chains, heat
// (police attention), getting knocked out or booked, and the camera.
// ---------------------------------------------------------------------------
const P = { kind: 'player', x: 0, y: 0, a: 0, r: 8, hp: 100, maxHp: 100, armor: 0, veh: null, weapon: 'fist', cd: 0, stamina: 1, breath: 1, swim: false, swimPhase: 0, swimPace: 0, dead: false, deadKind: '', moving: false, walk: 0, spd: 0, stepT: -9, punch: 0, flash: 0, lastHurt: -99, hitT: -9 };
const IN = { k: {}, hit: {}, mx: 0, my: 0, mdown: false, touch: false, stick: { on: false, id: -1, x: 0, y: 0 }, tb: {}, aimT: 0, lastTouch: -1e9, pinch: { on: false, t0: -1e9, d0: 1, z0: 1 },
  pad: false, pd: { x: 0, y: 0, m: 0, rx: 0, ry: 0, rm: 0, steer: 0, thr: 0, brk: 0, hb: false, nos: false, sprint: false, fire: false, zoom: 0 } };   // a controller (11-pad.js): in use, its sticks and its triggers
const CAR_POI = { garage: 1, chop: 1, modshop: 1, race: 1, safehouse: 1, event: 1 };
const SWIM_SPEED = 66;

function bindInput() {
  const typing = e => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  addEventListener('keydown', e => {
    if (typing(e)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) IN.hit[e.code] = true;
    IN.k[e.code] = true;
  });
  addEventListener('keyup', e => { IN.k[e.code] = false; });
  addEventListener('blur', () => { IN.k = {}; IN.mdown = false; });
  cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); IN.mx = e.clientX - r.left; IN.my = e.clientY - r.top; IN.aimT = G.time; });
  cv.addEventListener('mousedown', e => { if (e.button !== 0 || performance.now() - IN.lastTouch < 1200 || padBusy()) return; IN.mdown = true; if (IN.touch) { IN.touch = false; setTouchUI(false); } });
  addEventListener('mouseup', e => { if (e.button === 0) IN.mdown = false; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { if (G.state === 'play' && !G.paused) zoomBy(Math.exp(-clamp(e.deltaY, -120, 120) * 0.0012)); }, { passive: true });

  // touch: left half is a floating stick, buttons on the right
  const stick = $('stick'), knob = $('knob'), zone = $('stickZone'), st = IN.stick;
  const place = (x, y) => { stick.style.left = x + 'px'; stick.style.top = y + 'px'; stick.hidden = false; };
  zone.addEventListener('pointerdown', e => { if (st.on || IN.pinch.on) return; st.on = true; st.id = e.pointerId; st.ox = e.clientX; st.oy = e.clientY; st.x = st.y = 0; const r = zone.getBoundingClientRect(); place(e.clientX - r.left, e.clientY - r.top); knob.style.transform = ''; zone.setPointerCapture(e.pointerId); e.preventDefault(); });
  zone.addEventListener('pointermove', e => { if (!st.on || e.pointerId !== st.id) return; let dx = e.clientX - st.ox, dy = e.clientY - st.oy; const d = Math.hypot(dx, dy), m = 46; if (d > m) { dx *= m / d; dy *= m / d; } st.x = dx / m; st.y = dy / m; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
  const end = e => { if (e.pointerId !== st.id) return; st.on = false; st.x = st.y = 0; stick.hidden = true; };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  for (const b of document.querySelectorAll('[data-tb]')) {
    const id = b.dataset.tb;
    b.addEventListener('pointerdown', e => { IN.tb[id] = true; IN.hit['tb_' + id] = true; b.classList.add('on'); e.preventDefault(); });
    const up = () => { IN.tb[id] = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  }
  addEventListener('touchstart', () => { IN.lastTouch = performance.now(); if (!IN.touch) { IN.touch = true; setTouchUI(true); } }, { passive: true });
  // Two fingers put down together, neither on a button, pinch the camera in and out. A thumb that has
  // been steering for a while is not half of a pinch, so a stray second touch does not take the stick away.
  const pin = IN.pinch, free = t => !(t.target && t.target.closest && t.target.closest('button, #overlay, #title'));
  const span = e => { const a = [...e.touches].filter(free); return a.length === 2 ? Math.hypot(a[0].clientX - a[1].clientX, a[0].clientY - a[1].clientY) : 0; };
  addEventListener('touchstart', e => {
    const now = performance.now(), d = span(e);
    if (d > 0 && now - pin.t0 < 350 && G.state === 'play' && !G.paused) { pin.on = true; pin.d0 = Math.max(30, d); pin.z0 = S.zoom; st.on = false; st.x = st.y = 0; stick.hidden = true; }
    if (e.touches.length === 1) pin.t0 = now;
  }, { passive: true });
  addEventListener('touchmove', e => { if (!pin.on) return; const d = span(e); if (d > 0) setZoom(pin.z0 * d / pin.d0); }, { passive: true });
  const unpin = e => { if (pin.on && e.touches.length < 2) pin.on = false; };
  addEventListener('touchend', unpin, { passive: true }); addEventListener('touchcancel', unpin, { passive: true });
}
// The player's own zoom: a factor on top of what the camera does by itself (closer on foot, wider at speed).
const ZOOM_MIN = 0.7, ZOOM_MAX = 1.4;
function setZoom(z) { S.zoom = clamp(z, ZOOM_MIN, ZOOM_MAX); }
function zoomBy(k) { setZoom((S.zoom || 1) * k); }
const hitKey = (...codes) => codes.some(c => IN.hit[c]);

function cycleWeapon(dir) {
  const have = WORDER.filter(w => w === 'fist' || S.weapons[w]);
  P.weapon = have[(have.indexOf(P.weapon) + dir + have.length) % have.length];
  sfx('ui');
}
const isThreat = p => p.hostile || (isLaw(p) && G.heat.level > 0) || (G.quest && p.q === G.quest && p.kind !== 'vip' && p.kind !== 'crew');
function autoTarget() {
  let best = null, bs = 1e9;
  for (const p of G.peds) {
    if (p.dead) continue;
    const d = dist(P.x, P.y, p.x, p.y);
    if (d > 330) continue;
    const threat = isThreat(p);
    if (!threat && Math.abs(angDiff(P.a, Math.atan2(p.y - P.y, p.x - P.x))) > 0.5) continue;
    const s = d + (threat ? 0 : 400);
    if (s < bs && losClear(P.x, P.y, p.x, p.y)) { bs = s; best = p; }
  }
  if (!best && G.quest) for (const m of G.quest.markers) if (m.e && m.k === 'target' && m.e.t && dist(P.x, P.y, m.e.x, m.e.y) < 330) best = m.e;
  if (!best) for (const v of G.vehicles) if (v.npc && v.ai && v.ai.kind === 'chaser' && !v.wreck && dist(P.x, P.y, v.x, v.y) < 330) best = v;
  return best ? Math.atan2(best.y - P.y, best.x - P.x) : null;
}
function tryFire(ang) {
  if (P.cd > 0 || P.swim) return;
  if (G.quest && G.quest.noGuns) { P.cd = 1.5; toast('No guns in the pit.'); return; }
  const id = P.weapon, wd = WEAPONS[id];
  if (wd.melee) {
    if (P.veh) return;
    P.cd = wd.rate; P.punch = 0.15; sfx('swing');
    for (const p of G.peds) {
      if (p.dead || dist(P.x, P.y, p.x, p.y) > wd.range || Math.abs(angDiff(P.a, Math.atan2(p.y - P.y, p.x - P.x))) > 1.1) continue;
      hurtPed(p, wd.dmg * (1 + 0.12 * S.perks.sharp), 'player'); p.x += Math.cos(P.a) * (id === 'bat' ? 14 : 7); p.y += Math.sin(P.a) * (id === 'bat' ? 14 : 7); sfx('punch'); rumble(id === 'bat' ? 0.55 : 0.3, 0.25, 110); if (id !== 'bat') break;
    }
    return;
  }
  if (P.veh && id !== 'pistol' && id !== 'smg') { P.cd = 0.6; toast('Only a pistol or SMG works from the driver’s seat.'); return; }
  if (S.ammo[id] <= 0) { P.cd = 0.35; sfx('dry'); toast('Out of ' + wd.name.toLowerCase() + '.'); const alt = WORDER.slice().reverse().find(w => !WEAPONS[w].melee && w !== 'grenade' && S.weapons[w] && S.ammo[w] > 0); P.weapon = alt || (S.weapons.bat ? 'bat' : 'fist'); return; }
  S.ammo[id]--; P.cd = wd.rate;
  fire(P, wd, ang, 'player');
  if (wd.pellets) rumble(0.85, 0.6, 190); else if (wd.rocket) rumble(1, 0.8, 320); else if (wd.nade) rumble(0.2, 0.3, 90); else rumble(id === 'rifle' ? 0.4 : 0.22, id === 'smg' ? 0.45 : 0.55, id === 'pistol' ? 110 : 75);
  if (!wd.nade) { G.shake = Math.min(6, G.shake + (wd.pellets ? 4 : wd.rocket ? 5 : 1.2)); crime(0.3, 0.1); }
}

function nearPoi(rad, phone = false) {
  let best = null, bd = rad;
  for (const p of W.pois) {
    if (p.type === 'hq' || (p.type === 'phone') !== phone) continue;
    const d = dist(P.x, P.y, p.x, p.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
const nearPayphone = () => !P.dead && !P.veh && !P.swim ? nearPoi(40, true) : null;
function nearVehicle() {
  let best = null, bd = 1e9;
  const under = P.swim && deckAt(P.x, P.y);
  for (const v of G.vehicles) {
    if (v.gone || v.wreck || v.fire > 0 || v.z > 0) continue;
    if (P.swim ? !v.t.boat && (under || deckAt(v.x, v.y)) : v.t.boat && deckAt(v.x, v.y)) continue;   // not between a bridge deck and the water under it
    const d = dist(P.x, P.y, v.x, v.y) - v.t.len / 2; if (d < (v.t.boat ? 36 : 24) && d < bd) { bd = d; best = v; }
  }
  return best;
}
// how: 'key' when you get in with E, 'pick' when you have just picked its lock. With E an engine that is off stays
// off, the key out (turnKey, engineStart in 08-vehicles.js); after a pick you hotwire it at once. A job's car runs at
// once (not the Pip of the first day, which teaches the key), and so does any car entered without `how` (the tools,
// a job's checkpoint).
function enterVehicle(v, how) {
  const off = v.eng === 0;
  if (v.npc) {
    if (isCop(v)) {
      crime(1.5, 1);
      if (v.ai && !v.ai.deployed && !v.t.boat) { const s = sidePos(v, 1); makePed('cop', s.x, s.y, { home: v, state: 'chase' }); }
    } else if (!v.vip && !v.t.boat) {
      const s = sidePos(v, 1), d = makePed('civ', s.x, s.y, { outOf: v });   // outOf: a fight about this car waits for you while you sit in it (brawl)
      // only a driver of the traffic comes back for their car: a racer's, a chaser's or a job's car is nobody's to fetch.
      // The car is somebody's (v.taken), so its owner may call Bay Talk about it.
      const theirs = !v.t.pedal && v.ai && v.ai.kind === 'traffic' && !jobCar(v);
      if (theirs) v.taken = true;
      if (theirs && ownersAllowed(v.x, v.y) && rnd.chance(JACK_CHASE)) { ownerOf(d, v, rnd.pick(['Hey! Give it back!', 'That\'s my car!', 'Oi! Get out!'])); d.downT = rnd.range(0.9, 1.4); }   // up off the road, then after it
      else if (rnd.chance(0.2)) { d.state = 'brawl'; d.fleeT = 8; } else { d.state = 'flee'; d.fleeT = 8; d.fx = v.x; d.fy = v.y; }
      crime(0.5, 0.3);
    } else if (!v.vip) crime(0.4, 0.2);
    S.stats.jacked++;
  } else if (!v.owned) {
    S.stats.stolen++;
    if (isCop(v)) crime(1, 1);
    else { crime(0.3, 0.06); if (hasAlarm(v) && !calmAt(v.x, v.y, W.districtAt(v.x, v.y))) carAlarm(v); if (!jobCar(v)) v.taken = true; }
  }
  if (v.spot >= 0) { W.spots[v.spot].taken = true; W.spots[v.spot].v = null; v.spot = -1; }
  if (v.moor >= 0) { W.moor[v.moor].taken = true; W.moor[v.moor].v = null; v.moor = -1; }
  v.npc = false; v.ai = null; v.parked = false; v.siren = false; v.owned = true;
  P.veh = v; P.swim = false; P.inT = G.time; G.pick = null; sfx('door'); if (!v.t.pedal) rumble(v.t.bike ? 0.16 : 0.32, 0.14, 110);   // the door, or the weight on a saddle
  const job = jobCar(v) && !(G.quest && G.quest.type === 'intro');
  if (how === 'pick' && off && !job) engineStart(v, true);
  else if (how === 'key' && off && !job && !v.t.pedal) { v.key = false; v.keyT = 0; tip('key', sayFor('The engine is off. Push the stick to start it.', 'The engine is off. X turns the key, and X again starts it. Holding W does both.', 'The engine is off. ' + pb('W') + ' turns the key, and ' + pb('W') + ' again starts it. Holding ' + pb('R2') + ' does both.')); }
  else if (v.eng !== 2) v.eng = 1;
  questEvent('enter', v);
  if (v.type === G.hotType && !G.quest) toast('The chop shop pays extra for a ' + v.t.name + ' today.');
  if (v.type === 'taxi' && !G.quest) tip('cab', IN.touch || IN.pad ? 'This is a cab. Start a cab shift from the pause menu.' : 'This is a cab. Press T to start a cab shift.');
  if (v.t.boat) tip('boat', 'Boats turn wide and stop slowly. Get out next to a dock or a beach, or you swim.');
  else tip('drive', sayFor('Point the stick where you want to go. BRAKE is the handbrake.', 'W/S throttle and brake, A/D steer, Space handbrake, E to get out.', pb('R2') + ' throttle, ' + pb('L2') + ' brake, left stick to steer, ' + pb('R1') + ' handbrake, ' + pb('N') + ' to get out.'));
  if (v.up.nos) tip('nos', 'This car has nitro. Hold ' + sayFor('BOOST', 'Shift', pb('S')) + '.');
  if (v.t.pedal) tip('pedal', 'A bicycle. Hold ' + sayFor('BOOST', 'Shift', pb('S')) + ' to pedal hard until your legs give out.');
  else if (v.t.ev) tip('ev', 'Electric. No gears: it pulls hardest from a standstill and slows itself when you lift off.');
  if (!v.t.pedal && keyOn(v)) startRadio(true);
}
// Two heights over the water: the deck of a bridge, and the water under it. Someone who swims in under a bridge
// stays in the water and comes out on a bank; someone who walks onto it stays on the deck, and goes into the
// water off its side. Boats pass under it (M_BOAT); cars drive over it.
const wetAt = (x, y, swimming) => { const t = W.tileAt(x, y); return t === T.WATER || (t === T.BRIDGE && (swimming || !deckAt(x, y))); };   // off the side of a country road's deck is water
function exitVehicle() {
  const v = P.veh;
  if (!v) return;
  const sp = Math.abs(v.speed), c = Math.cos(v.a), s = Math.sin(v.a), k = v.t.wid / 2 + 13, hl = v.t.len / 2 + 12;
  let spot = null;
  const cands = [[s * k, -c * k], [-s * k, c * k], [-c * hl, -s * hl], [c * hl, s * hl]];
  if (v.t.boat) for (const rr2 of [30, 46, 62]) for (let a = 0; a < 8; a++) cands.push([Math.cos(a * TAU / 8) * rr2, Math.sin(a * TAU / 8) * rr2]);
  for (const o of cands) {
    const x = v.x + o[0], y = v.y + o[1];
    const t = W.tileAt(x, y);
    if (!M_PED[t] && !(t === T.BRIDGE && (v.t.boat || !deckAt(x, y))) && !pushOut(x, y, P.r, M_PED).hit) { spot = { x, y }; break; }   // nobody climbs onto a bridge from a boat under it, nor steps off its side
  }
  if (!spot) for (const o of cands) { const x = v.x + o[0], y = v.y + o[1]; if (!M_CAR[W.tileAt(x, y)] && !pushOut(x, y, P.r, M_CAR).hit) { spot = { x, y }; break; } }   // into the water, then
  if (!spot) spot = nearestLand(v.x, v.y);
  P.veh = null; P.x = spot.x; P.y = spot.y; P.swim = wetAt(spot.x, spot.y, v.t.boat); v.in.thr = 0; v.in.steer = 0; v.in.hb = true; v.in.nos = false;
  if (v.eng === 0) v.key = false;   // the key comes out with you
  sfx('door'); stopRadio(); styleBank();
  if (sp > 150) { hurtPlayer(6 + sp * 0.05); toast('You bailed at speed.'); }
  questEvent('exit', v);
}
// Two buttons, so that a car standing at a door, a contact or a payphone never gets in the way of it (the user asked for
// "separate buttons to allow for interact with phone/location or car"): E is the car, in and out, and F is the place you
// are at (placeHere) or the photo to take. With no car in reach E does the place too, as it did before F could.
function doAction() {
  if (P.dead) return;
  if (P.veh) {
    if (P.veh.eng === 2 || G.time - (P.inT || -9) < 0.5) return;   // still getting in or starting it: a mashed E does not throw you out again
    exitVehicle(); return;
  }
  const v = nearVehicle();
  if (v) { if (locked(v)) pickLock(v); else enterVehicle(v, 'key'); return; }
  const at = placeHere();
  if (at) openPoi(at.poi);
}
// The place F answers: { poi, text, tb }, what it says after the button and on the button of a touch screen. On foot
// anything with a marker; in a car, driving slowly, only what takes a car.
function placeHere() {
  if (P.dead || P.swim) return null;
  if (P.veh) {
    const poi = !P.veh.t.boat && Math.abs(P.veh.speed) < 70 ? nearPoi(58) : null;
    if (!poi || !CAR_POI[poi.type]) return null;
    return { poi, text: { garage: 'Paint & Plates', chop: 'Sell this car', modshop: 'Tune this car', race: 'Enter a race', event: poi.name, safehouse: S.safe[poi.d] ? 'Safehouse garage' : 'View safehouse for sale' }[poi.type], tb: { chop: 'SELL', modshop: 'TUNE', race: 'RACE', event: 'START' }[poi.type] || 'ENTER' };
  }
  const phone = nearPayphone();
  if (phone) return { poi: phone, text: 'Answer the payphone', tb: 'ANSWER' };
  const poi = nearPoi(40);
  if (!poi) return null;
  return { poi, text: { contact: 'Talk to ' + poi.name.split(' ')[0], hardware: 'Shop at ' + poi.name, garage: 'Bring a car here to respray it', modshop: 'Bring a car here to tune it', dealer: 'Browse ' + poi.name, clinic: 'Get patched up', chop: 'Bring a car here to sell it', precinct: 'Central booking', motel: 'Take a room', race: 'Bring a car here to race', event: poi.name, safehouse: S.safe[poi.d] ? 'Enter safehouse' : 'View safehouse for sale' }[poi.type], tb: { contact: 'TALK', hardware: 'SHOP', dealer: 'SHOP' }[poi.type] || 'ENTER' };
}

// ---- the lock of a parked car -----------------------------------------------------------
// A parked car that is not yours is locked (locked). E, or USE on a touch screen, starts on the lock, and every press
// works it (pickLock): about PICK_N presses, more for a dearer car or a police car, quick enough that the work does
// not slip back (PICK_SLIP a second after PICK_HOLD s without one). Then the door opens and you hotwire it
// (enterVehicle with 'pick'). Walking off, getting hurt or anything else that takes you away drops it (stepPick).
// Bikes, boats, bicycles, your own cars, a car its driver has left, and the cars of a job are not locked.
const PICK_N = 6, PICK_SLIP = 0.35, PICK_HOLD = 0.45;
const jobCar = v => !!v.q || !!(G.quest && (G.quest.car === v || (G.quest.cars && G.quest.cars.includes(v))));
// Locked: a car standing in a parking spot (v.spot) that nobody has opened. A car you have driven is owned, a car
// someone got out of is open, and a job's car, a bike, a boat or a bicycle has no lock to pick.
const locked = v => v.spot >= 0 && v.parked && !v.npc && !v.owned && !v.open && !v.t.bike && !v.t.boat && !v.t.pedal && !jobCar(v);
const pickNeed = v => PICK_N + (v.t.value >= 3000 ? 5 : v.t.value >= 1200 ? 3 : v.t.value >= 600 ? 1 : 0) + (isCop(v) ? 4 : 0);
function pickLock(v) {
  let pk = G.pick;
  if (!pk || pk.v !== v) {
    pk = G.pick = { v, k: 0, t: 0, n: pickNeed(v), jig: 0 };
    tip('pick', 'Locked. Tap ' + sayFor('USE', 'E', pb('N')) + ' fast to pick the lock.');
    ownerComes(v);
  }
  pk.k += 1 / pk.n; pk.t = 0; pk.jig = 0.12; sfx('lock'); rumble(0, 0.32 + 0.3 * pk.k, 60);
  if (pk.k >= 0.999) { G.pick = null; sfx('unlock'); rumble(0.55, 0.4, 130); dsGlow('open'); enterVehicle(v, 'pick'); }
}
function stepPick(dt) {
  const pk = G.pick;
  if (!pk) return;
  if (P.veh || P.dead || P.swim || pk.v.gone || pk.v.npc || nearVehicle() !== pk.v) { G.pick = null; return; }
  pk.t += dt; pk.jig = Math.max(0, pk.jig - dt);
  if (pk.t > PICK_HOLD) pk.k = Math.max(0, pk.k - PICK_SLIP * dt);
}

// ---- owners --------------------------------------------------------------------------------
// Somebody whose car you take may come after it: the owner of a parked car, from a door nearby, OWNER_ODDS of the
// time you start on its lock (on a real parking spot only), and JACK_CHASE of the drivers you pull out, once they
// are up off the road. They run for the driver's door (stepReclaim, in 10-people.js). Beside you on foot they fight
// you for it; at an empty car they get in and drive it away (driveOff); with you in it and slower than GRAB_SPEED
// they pull you out (pullOut) and drive off, or fight you first and drive off after. They give up after OWNER_T s,
// or when the car is far away. Never in the calm start, a landmark event or the first day.
const OWNER_ODDS = 0.3, JACK_CHASE = 0.35, OWNER_T = 30, GRAB_SPEED = 45;
const ownersAllowed = (x, y) => !calmAt(x, y, W.districtAt(x, y)) && !(G.quest && (G.quest.ev || G.quest.type === 'intro'));
function ownerOf(p, v, shout) {
  Object.assign(p, { state: 'reclaim', car: v, giveT: OWNER_T, owner: true, run: 150 });
  floater(p.x, p.y - 24, shout, '#ffd27a', 14);
  return p;
}
function ownerComes(v) {
  if (v.ownerRolled || !(v.spot >= 0)) return;
  v.ownerRolled = true;
  if (!ownersAllowed(v.x, v.y) || !rnd.chance(OWNER_ODDS)) return;
  for (let i = 0; i < 80; i++) {   // out of a door: pavement a little way off, in sight of the car
    const a = rnd() * TAU, r = rnd.range(110, 230), x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r;
    if (PEDWALK(W.tileAt(x, y)) && !pushOut(x, y, 9, M_PED).hit && (i > 50 || losClear(x, y, v.x, v.y))) { ownerOf(makePed('civ', x, y, {}), v, rnd.pick(['Hey! That\'s my car!', 'Get away from my car!', 'Hey! Thief!'])); return; }
  }
}
function pullOut(p, v) {
  exitVehicle();
  const a = Math.atan2(P.y - v.y, P.x - v.x), o = pushProps(pushOut(P.x + Math.cos(a) * 14, P.y + Math.sin(a) * 14, P.r, M_CAR), P.r, true);
  P.x = o.x; P.y = o.y; hurtPlayer(5); G.shake = Math.max(G.shake, 6); sfxAt('punch', P.x, P.y);
  toast('The owner dragged you out of the ' + v.t.name + '.');
  if (rnd.chance(0.5)) { p.state = 'brawl'; p.fleeT = 6; p.cd = 0.5; } else driveOff(p, v);
}
function driveOff(p, v) {
  p.gone = true; sfxAt('door', v.x, v.y);
  v.owned = false; v.parked = false; v.eng = 1; v.alarmT = 0; v.open = true;
  if (v.spot >= 0) { W.spots[v.spot].taken = true; W.spots[v.spot].v = null; v.spot = -1; }   // out of its spot, as when you take a car
  toTraffic(v);
  if (v.npc) floater(v.x, v.y - 26, 'Mine!', '#ffd27a', 14);
}
// What E does, or the engine and the toll in a car; the place has a line of its own (placeHere, updateHud). at: you are
// at one, so in a car the way out is named beside it.
function promptText(at) {
  if (P.dead) return '';
  const key = sayFor('', 'E — ', pb('N') + ' ');
  if (P.veh) {
    if (P.veh.eng === 0 && !P.veh.t.pedal) return IN.pad ? (at || photoSpot() ? pb('R2') : keyOn(P.veh) ? pb('R2') + ' or ' + pb('W') : pb('W') + ' Turn the key · ' + pb('R2')) + ' Start the engine' : IN.touch ? '' : keyOn(P.veh) ? 'W or X — Start the engine' : 'X — Turn the key · W — Start the engine';   // on a controller the key and the photo share a button: at a photo spot it is the photo's
    const toll = tollPrompt();
    if (toll) return toll;
    return at && !IN.touch ? key + 'Get out' : '';
  }
  const nv = nearVehicle();
  if (nv) return locked(nv) ? (G.pick && G.pick.v === nv ? sayFor('', 'E E E — ', (pb('N') + ' ').repeat(3)) + 'Picking the lock' : key + 'Pick the lock of the ' + nv.t.name) : key + (nv.npc ? 'Jack the ' : 'Take the ') + nv.t.name;
  return '';
}

// At a gang's HQ, on foot or driving slowly: the next step towards taking the district (the sign over the HQ says whose
// it is). There is nothing to press, so it is not part of promptText. Not during a job, when no takeover can start.
const HQ_R = 95;
function hqText() {
  if (P.dead || P.swim || G.quest || (P.veh && (P.veh.t.boat || Math.abs(P.veh.speed) >= 70))) return '';
  const p = W.pois.find(o => o.type === 'hq' && !hqHidden(o) && dist(P.x, P.y, o.x, o.y) < HQ_R);
  if (!p) return '';
  const d = W.districts[p.d];
  return (takeoverState(d).ready ? '' : 'To take over ' + d.name + '\n') + takeoverNext(d);
}

function stepPlayer(dt) {
  P.cd -= dt; P.flash = Math.max(0, P.flash - dt * 1.3); P.punch = Math.max(0, P.punch - dt);
  if (P.dead) return;
  if (G.time - P.lastHurt > 7 && P.hp < P.maxHp * 0.4) P.hp = Math.min(P.maxHp * 0.4, P.hp + 4 * dt);
  const k = IN.k, pd = IN.pd, st = IN.pad ? { on: pd.m > 0, x: pd.x, y: pd.y } : IN.stick;   // the stick of a touch screen, or the left one of a controller
  const ax = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), ay = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
  const sm = Math.hypot(st.x, st.y), stickOn = st.on && sm > 0.16;
  const wx = G.cam.x + (IN.mx - G.vw / 2) / G.cam.zoom, wy = G.cam.y + (IN.my - G.vh / 2) / G.cam.zoom;
  let firing = IN.mdown || IN.tb.fire || k.ControlLeft || k.ControlRight || pd.fire, aim;
  if (P.veh) {
    const v = P.veh;
    let thr = -ay, steer = ax, hb = !!(k.Space || IN.tb.hb || pd.hb);
    if (IN.pad) { if (pd.thr || pd.brk) thr = pd.thr - pd.brk; if (pd.steer) steer = pd.steer; }   // triggers and wheel, as in a car; the touch stick points the way instead
    else if (stickOn) {
      const want = Math.atan2(st.y, st.x), d = angDiff(v.a, want);
      if (Math.abs(d) > 2.4 && v.speed < 70) { thr = -sm; steer = clamp(-angDiff(v.a + Math.PI, want) * 2.2, -1, 1); }
      else { steer = clamp(d * 2.2, -1, 1); thr = sm * (Math.abs(d) > 1.3 ? 0.55 : 1); }
    }
    v.in.thr = thr; v.in.steer = steer; v.in.hb = hb; v.in.nos = !!(k.ShiftLeft || k.ShiftRight || IN.tb.nos || pd.nos);
    P.x = v.x; P.y = v.y; P.a = v.a; P.swim = false; P.breath = Math.min(1, P.breath + dt / 8);
    S.stats.dist += Math.abs(v.speed) * dt; if (v.t.boat) S.stats.sea += Math.abs(v.speed) * dt;
    if (hitKey('KeyH')) { sfx(v.t.pedal ? 'bell' : 'horn'); alarm(v.x, v.y, v.t.pedal ? 70 : 150, 'env'); }
    if (hitKey('KeyR') && !v.t.pedal) nextStation();
    if (hitKey('KeyX')) toggleEngine();
    if (hitKey('KeyT') && v.type === 'taxi' && !G.quest) startCab();
    aim = IN.pad ? padAim() ?? autoTarget() : IN.touch ? autoTarget() : Math.atan2(wy - P.y, wx - P.x);
    if (aim == null) aim = v.a;
    if (firing && !IN.tb.hb) tryFire(aim);
  } else {
    let mx = stickOn ? st.x : ax, my = stickOn ? st.y : ay;
    const m = Math.hypot(mx, my), wasSwimming = P.swim;
    P.swim = wetAt(P.x, P.y, wasSwimming);
    // Backing away from where you face is slower than walking at it, and nobody sprints backwards. Sideways costs nothing.
    const back = m > 0.01 && !P.swim ? clamp(-(mx * Math.cos(P.a) + my * Math.sin(P.a)) / m, 0, 1) : 0;
    const sprint = !P.swim && m > 0.01 && back < 0.35 && (k.ShiftLeft || k.ShiftRight || (IN.pad ? pd.sprint : stickOn && sm > 0.93)) && P.stamina > 0.03;
    const sp = (P.swim ? SWIM_SPEED : sprint ? 232 : 150) * (1 + 0.07 * S.perks.run) * (stickOn ? clamp(sm * 1.2, 0.4, 1) : 1) * (1 - 0.42 * back);
    if (m > 0.01) {
      mx /= m; my /= m;
      // The pace eases towards sp, so turning from backing away to walking on, or breaking into a sprint, gathers speed
      // over half a second instead of jumping. Slowing down is quicker. Setting off after a stop is instant, as before.
      P.spd = G.time - P.stepT > 0.2 ? sp : P.spd + (sp - P.spd) * (1 - Math.exp(-dt * (sp > P.spd ? 5 : 10)));
      P.stepT = G.time;
      const o = pushOut(clamp(P.x + mx * P.spd * dt, 90, W.PW - 90), clamp(P.y + my * P.spd * dt, 90, W.PH - 90), P.r, M_CAR);
      if (!P.swim) pushProps(o, P.r, true);
      P.x = o.x; P.y = o.y; P.moving = true; P.walk += P.spd * dt * 0.14;
      P.swim = wetAt(P.x, P.y, wasSwimming);
      if (sprint) P.stamina = Math.max(0, P.stamina - dt / (4 + S.perks.run * 1.5));
    } else P.moving = false;
    if (!sprint) P.stamina = Math.min(1, P.stamina + dt / 5);
    if (P.swim) {
      if (!wasSwimming) P.swimPhase = P.swimPace = 0;
      const pace = P.moving ? clamp(P.spd / SWIM_SPEED, 0, 1) : 0;
      P.swimPace = lerp(P.swimPace, pace, 1 - Math.exp(-dt * 9));
      P.swimPhase = (P.swimPhase + dt * lerp(3.3, 6.5, P.swimPace)) % TAU;
      P.breath -= dt / (24 + 6 * S.perks.run);
      if (P.breath <= 0) { P.breath = 0; hurtPlayer(11 * dt); }
      tip('swim', 'You can swim, slowly, and not for long. The bar under your health is your breath.');
    } else P.breath = Math.min(1, P.breath + dt / 8);
    if (P.swim) aim = m > 0.01 ? Math.atan2(my, mx) : P.a;
    else if (IN.pad || IN.touch || G.time - IN.aimT > 4 && !IN.mdown) {
      if (k.Space) firing = true;
      aim = IN.pad ? padAim() : null;
      if (aim == null && firing) aim = autoTarget();
      if (aim == null) aim = m > 0.01 ? Math.atan2(my, mx) : P.a;
    } else aim = Math.atan2(wy - P.y, wx - P.x);
    P.a += clamp(angDiff(P.a, aim), -14 * dt, 14 * dt);
    if (firing || k.Space) tryFire(P.a);
  }
  if (k.Minus || k.NumpadSubtract || pd.zoom < 0) zoomBy(Math.exp(-dt * 1.1)); else if (k.Equal || k.NumpadAdd || pd.zoom > 0) zoomBy(Math.exp(dt * 1.1));
  if (hitKey('KeyQ', 'tb_wpn')) cycleWeapon(1);
  for (let i = 0; i < WORDER.length; i++) if (hitKey('Digit' + (i + 1)) && (i === 0 || S.weapons[WORDER[i]])) P.weapon = WORDER[i];
  stepPick(dt);
  const f = hitKey('KeyF', 'tb_phone'), at = f ? placeHere() : null, shot = f && !at ? photoSpot() : null;   // F: the place you are at, else a photo spot (13-postcards.js)
  if (at) openPoi(at.poi);
  else if (shot) takePhoto(shot);
  else if (hitKey('KeyE', 'Enter', 'tb_act')) doAction();
}

function hurtPlayer(dmg) {
  if (P.dead || G.god) return;
  if (P.armor > 0) { const ab = Math.min(P.armor, dmg * 0.7); P.armor -= ab; dmg -= ab; }
  P.hp -= dmg; P.flash = Math.min(0.9, P.flash + 0.3 + dmg / 80); P.lastHurt = G.time; G.pick = null;
  if (dmg > 0.5) rumble(clamp(0.3 + dmg / 45, 0, 1), 0.4, 160 + Math.min(200, dmg * 6));
  questEvent('hurt', dmg);
  if (P.hp <= 0) { P.hp = 0; playerDown('ko'); }
}
function playerDown(kind) {
  if (P.dead) return;
  P.dead = true; P.deadKind = kind; G.downT = 3.2;
  if (P.veh) { const v = P.veh; P.veh = null; v.in.thr = 0; v.in.hb = true; v.in.nos = false; }
  stopRadio(); styleBreak();
  if (G.quest && G.quest.type !== 'intro') failQuest(kind === 'ko' ? 'You went down.' : 'You got booked.');   // the first day survives it
  if (kind === 'ko') S.stats.kos++; else S.stats.busts++;
  banner(kind === 'ko' ? 'KNOCKED OUT' : 'BOOKED', holds('downtown') ? 'Your friends downtown are making calls.' : kind === 'ko' ? 'The clinic will bill you.' : 'They kept your ammo.', 'stop');
  sfx('fail');
}
function clearStreets() {
  G.pick = null;
  G.vehicles.length = 0; G.peds.length = 0; G.bullets.length = 0; G.pickups.length = 0; G.heli = null; G.sprays.length = 0;
  for (const s of W.spots) s.v = null;
  for (const m of W.moor) m.v = null;
}
function respawn() {
  const kind = P.deadKind, type = kind === 'ko' ? 'clinic' : 'precinct';
  let best = null, bd = Infinity;
  for (const p of W.pois) if (p.type === type) { const d = dist(p.x, p.y, P.x, P.y); if (d < bd) { bd = d; best = p; } }
  const friends = holds('downtown') > 0, fee = friends ? 0 : Math.min(kind === 'ko' ? 600 : 1000, Math.round(S.cash * (kind === 'ko' ? 0.1 : 0.15)));
  S.cash -= fee;
  if (kind === 'bust' && !friends) { for (const w of WORDER) if (S.ammo[w]) S.ammo[w] = 0; P.armor = 0; P.weapon = 'fist'; }
  clearStreets();
  P.dead = false; P.hp = P.maxHp * (kind === 'ko' ? 0.6 : 1); P.x = best.x; P.y = best.y; P.veh = null; P.flash = 0; P.swim = false; P.breath = 1;
  G.heat.v = 0; G.heat.level = 0; G.arrest = 0;
  G.clock += kind === 'ko' ? 180 : 360;
  G.cam.x = P.x; G.cam.y = P.y;
  prewarm();
  toast(kind === 'ko' ? best.name + ' patched you up' + (fee ? ' for ' + fmtCash(fee) + '.' : '.') : 'Released from ' + best.name + (fee ? '. Fine: ' + fmtCash(fee) + '.' : '.'));
  saveGame();
}

// ---- style: drifts, near misses and air time build a chain that pays out ------
const ST = { pts: 0, mult: 1, t: 0, label: '', driftT: 0, fastT: 0 };
function style(label, pts) {
  if (!P.veh || P.dead) return;
  ST.pts += pts * ST.mult * (1 + 0.2 * S.perks.show); if (pts >= 40) ST.mult = Math.min(9, ST.mult + 1);
  ST.t = 3.4; ST.label = label;
}
function styleBreak() { if (ST.pts >= 40 && !P.dead) floater(P.x, P.y - 34, 'Chain lost', '#ff8a80', 16); ST.pts = 0; ST.mult = 1; ST.t = 0; ST.label = ''; }
function styleBank() {
  if (ST.pts >= 60) {
    const pts = Math.round(ST.pts), cash = Math.max(5, Math.round(pts * 0.2 * (1 + holds('resort')) / 5) * 5), v = P.veh;
    addCash(cash); addXp(Math.round(pts / 90)); S.stats.style += pts; S.stats.bestChain = Math.max(S.stats.bestChain, pts);
    if (v && v.up.nos) v.nitro = Math.min(1, v.nitro + pts / 900);
    floater(P.x, P.y - 34, pts + ' style  +' + fmtCash(cash), '#ffe08a', 18); sfx('cash');
  }
  ST.pts = 0; ST.mult = 1; ST.t = 0; ST.label = '';
}
function stepStyle(dt) {
  const v = P.veh;
  if (v && !P.dead && v.z === 0) {
    const sp = Math.abs(v.speed);
    if (v.slip > (v.t.boat ? 150 : 95) && sp > 150 && (v.t.boat || surfaceAt(v.x, v.y) < 3)) {
      ST.driftT += dt; ST.pts += (v.t.boat ? 25 : 55) * dt * ST.mult; ST.t = Math.max(ST.t, 1.7); ST.label = v.t.boat ? 'Powerslide' : 'Drift';
      if (ST.driftT > 1.3) { ST.driftT = 0; ST.mult = Math.min(9, ST.mult + 1); }
    } else ST.driftT = 0;
    if (sp > v.t.max * 0.94 && sp > 400) { ST.fastT += dt; if (ST.fastT > 2.5) { ST.fastT = 0; style('Flat out', 60); } } else ST.fastT = 0;
  }
  if (ST.t > 0) { ST.t -= dt; if (ST.t <= 0) styleBank(); }
}
function stuntLanded(v, ok) {
  const j = v.jump, d = dist(j.x0, j.y0, v.x, v.y), r = j.r;
  if (!ok) { toast('Short by a car length. ' + Math.round(d / 10) + ' m.'); return; }
  style('Air ' + Math.round(d / 10) + ' m', 80 + d * 0.5);
  S.stats.air = Math.max(S.stats.air, d);
  if (d >= r.need * 0.9 && !S.jumps[r.id]) {
    S.jumps[r.id] = 1;
    const n = S.jumps.filter(Boolean).length;
    addCash(400); addXp(25); banner(r.bridge ? 'BRIDGE JUMP' : 'STUNT JUMP', n + ' of ' + W.ramps.length + ' landed · ' + fmtCash(400), 'caution'); sfx('win');
    if (n === W.ramps.length) { S.perkPts++; toast('Every jump in the county landed. +1 perk point.', true); }
    saveGame();
  }
}
function collectTape(t) {
  S.tapes[t.id] = 1;
  const n = S.tapes.filter(Boolean).length, big = n % 10 === 0;
  addCash(big ? 2000 : 250); addXp(big ? 60 : 15); sfx(big ? 'rank' : 'win');
  banner('TAPE FOUND', n + ' of ' + W.tapes.length + ' · ' + fmtCash(big ? 2000 : 250) + (big ? ' · +1 perk point' : ''), 'caution');
  if (big) S.perkPts++;
  saveGame();
}

// ---- heat: how badly the police want you ----------------------------------
function copNear(rad) {
  for (const p of G.peds) if (!p.dead && isLaw(p) && dist(p.x, p.y, P.x, P.y) < rad) return true;
  for (const v of G.vehicles) if (v.npc && !v.wreck && isCop(v) && dist(v.x, v.y, P.x, P.y) < rad) return true;
  return false;
}
// A crime raises heat if an officer is close; otherwise only sometimes (someone phones it in).
// The alarm of a parked car (hasAlarm in 08-vehicles.js). Police who are near enough to hear it come to look.
// Not in the starter village and the roads round it (calmAt), so the first day stays calm.
function carAlarm(v) {
  v.alarmT = ALARM_T; v.alarmPh = 0.5; v.alarmed = true;
  if (copNear(400)) crime(0.9, 0);
}
function crime(amt, unseenChance, minLevel) {
  if (P.dead || G.state !== 'play') return;
  const rural = W.districtAt(P.x, P.y) < 0;
  if (!copNear(480) && rnd() > unseenChance * (rural ? 0.4 : 1) * Math.pow(0.67, holds('residential'))) return;
  addHeat(amt, minLevel);
}
function addHeat(amt, minLevel) {
  const h = G.heat, before = h.level;
  if (h.v <= 0) { h.lastX = P.x; h.lastY = P.y; }
  h.v = clamp(Math.max(h.v + amt, minLevel ? minLevel - 0.5 : 0), 0, 5);
  h.level = Math.min(5, Math.ceil(h.v)); h.unseen = Math.min(h.unseen, 2);
  if (h.level > before) { sfx('heat'); if (before === 0) tip('heat', 'The light bar shows your heat. Break line of sight until it fades, or respray at Paint & Plates.'); }
}
function stepHeat(dt) {
  const h = G.heat;
  G.arrest = Math.max(0, G.arrest - dt * 0.6);
  if (h.v <= 0) { h.level = 0; h.seen = false; return; }
  h.level = Math.min(5, Math.ceil(h.v));
  const hidden = !P.veh && (P.swim ? deckAt(P.x, P.y) : W.tileAt(P.x, P.y) === T.FOREST), eye = hidden ? 150 : 430;   // under trees, or swimming under a bridge
  let seen = !!(G.heli && G.heli.sees);
  if (!seen) for (const p of G.peds) if (!p.dead && isLaw(p) && dist(p.x, p.y, P.x, P.y) < eye && losClear(p.x, p.y, P.x, P.y)) { seen = true; break; }
  if (!seen) for (const v of G.vehicles) if (v.npc && !v.wreck && isCop(v) && dist(v.x, v.y, P.x, P.y) < eye - 30 && losClear(v.x, v.y, P.x, P.y)) { seen = true; break; }
  h.seen = seen;
  if (seen) { h.lastX = P.x; h.lastY = P.y; h.unseen = 0; } else h.unseen += dt * (1 + 0.2 * S.perks.low + 0.25 * holds('oldtown'));
  const need = 7 + h.level * 4.5;
  h.evade = clamp(h.unseen / need, 0, 1);
  if (h.unseen >= need) {
    const lv = h.level; h.v = 0; h.level = 0; h.unseen = 0; h.evade = 0;
    addXp(6 * lv); S.stats.escapes++; toast('You lost them.'); sfx('pick'); if (P.veh) style('Clean getaway', 60 * lv);
  }
  if (G.arrest >= 1.3) playerDown('bust');
}
function stepPolice(dt) {
  const h = G.heat;
  G.polT -= dt; G.blockT -= dt;
  if (h.level < 1 || G.polT > 0 || P.dead) return;
  G.polT = 0.6;
  const wet = P.swim || (P.veh && P.veh.t.boat);
  let n = 0, nb = 0;
  for (const v of G.vehicles) if (v.npc && v.ai) { if (v.ai.kind === 'police') n++; else if (v.ai.kind === 'pboat') nb++; }
  // patrol cars already nearby join in first
  for (const v of G.vehicles) if (n < 7 && v.npc && v.ai && v.ai.kind === 'traffic' && isCop(v) && dist(v.x, v.y, P.x, P.y) < 900) { startPolice(v); n++; }
  if (wet && h.level >= (holds('village') ? 4 : 2) && nb < [0, 0, 1, 2, 2, 3][h.level]) {   // harbour patrol
    for (let k = 0; k < 12; k++) {
      const a = rnd() * TAU, r = G.viewR + rnd.range(150, 500), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
      if (!waterAt(x, y) || !waterAt(x + 60, y) || !waterAt(x - 60, y) || !waterAt(x, y + 60) || !waterAt(x, y - 60)) continue;
      const v = makeVehicle('pboat', x, y, Math.atan2(P.y - y, P.x - x)); v.npc = true; v.siren = true; v.ai = { kind: 'pboat', avT: 0, av: 0, cd: 1.5, stuckT: 0 }; v.vx = Math.cos(v.a) * 150; v.vy = Math.sin(v.a) * 150;
      break;
    }
  }
  if (n >= (wet ? 2 : [0, 1, 2, 3, 4, 6][h.level])) return;
  const pv = P.veh;
  // a roadblock ahead, when you are running down a country road
  if (h.level >= 3 && G.blockT <= 0 && pv && !pv.t.boat && Math.abs(pv.speed) > 240 && W.districtAt(P.x, P.y) < 0) {
    const ne = nearestEdge(P.x, P.y, 160, true);
    if (ne && ne.e.rural) {
      const q0 = edgeAt(ne.e, ne.s), fwd = q0.tx * pv.vx + q0.ty * pv.vy >= 0, s = ne.s + (fwd ? 1 : -1) * rnd.range(1300, 1700);
      if (s > 200 && s < ne.e.len - 200) {
        const q = edgeAt(ne.e, s), bx = q.x, by = q.y, nx = -q.ty, ny = q.tx, ang = Math.atan2(ny, nx);
        if (!onScreen(bx, by, 200)) {
          for (const o of [-0.55, 0.55]) { const v = makeVehicle(h.level >= 4 ? 'swat' : 'police', bx + nx * ne.e.hw * TILE * o, by + ny * ne.e.hw * TILE * o, ang + (o > 0 ? 0 : Math.PI)); startPolice(v); v.ai.block = 22; }
          G.blockT = 16; G.polT = 2;
          return;
        }
      }
    }
    G.blockT = 3;
  }
  const cands = nodesInRing(P.x, P.y, G.viewR + 120, G.viewR + 700);
  if (!cands.length) return;
  const nd = rnd.pick(cands), r = routePts(nd.x, nd.y, P.x, P.y), nx = r && r.pts.length > 2 ? r.pts[2] : W.nodes[nd.adj[0].to];
  const roll = rnd(), type = h.level >= 4 ? (roll < 0.35 ? 'swat' : roll < 0.7 ? 'pursuit' : 'police') : h.level === 3 && roll < 0.3 ? 'pursuit' : 'police';
  const v = makeVehicle(type, nd.x, nd.y, Math.atan2(nx.y - nd.y, nx.x - nd.x));
  startPolice(v); v.vx = Math.cos(v.a) * 200; v.vy = Math.sin(v.a) * 200;
  G.polT = 3.8 - h.level * 0.4;
}

function stepCamera(dt) {
  const cam = G.cam, v = P.veh, sp = v ? Math.hypot(v.vx, v.vy) : 0;
  const base = Math.min(G.vw, G.vh) / (G.vw < 720 ? 560 : 700);
  // On foot the camera moves in close while things are quiet, and pulls back for a fight: a gun in the hand, heat, or a recent hit.
  const calm = !v && !G.heat.level && ['fist', 'bat'].includes(P.weapon) && G.time - P.lastHurt > 6 && !(G.quest && G.quest.gang);
  // On a bike or a jet ski you are still in sight, so the camera stays nearer while it is slow: the rider does not shrink.
  const small = v && (v.t.bike || v.type === 'jetski');
  const tz = base * (S.zoom || 1) * (v ? lerp(small ? 1.25 : 0.94, 0.56, clamp(sp / (small ? 520 : 620), 0, 1)) * (1 - Math.min(0.12, (v.z || 0) / 900)) : calm ? 1.5 : 1.12);
  cam.zoom += (tz - cam.zoom) * Math.min(1, dt * (IN.pinch.on ? 12 : 2));
  const lx = v ? clamp(v.vx * 0.36, -230, 230) : Math.cos(P.a) * 34, ly = v ? clamp(v.vy * 0.36, -230, 230) : Math.sin(P.a) * 34;
  cam.x += (P.x + lx - cam.x) * Math.min(1, dt * 4.5); cam.y += (P.y + ly - cam.y) * Math.min(1, dt * 4.5);
  G.shake = Math.max(0, G.shake - dt * 30);
  G.shx = (rnd() - 0.5) * G.shake; G.shy = (rnd() - 0.5) * G.shake;
  G.viewR = Math.hypot(G.vw, G.vh) / 2 / cam.zoom;
}
