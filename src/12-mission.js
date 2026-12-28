'use strict';
// ---------------------------------------------------------------------------
// What a running job asks of you right now. The jobs (12-jobs.js, 12-story.js) keep the rules; missionNow() reads their
// state and says it in words: the known steps and the one you are on, one thing to do with one line under it, and the
// sign over the marker on the street. The card at the top, the briefing in the pause menu and the street all read it, so
// they never disagree. It uses the distances, speeds and vehicles the jobs themselves test.
//
//   steps, at   the steps the player has been told of, and the one they are on. A surprise is never in the list.
//   n, done     instead of steps on the strip: things to count (gates, envelopes, waves of cars)
//   obj, hud    the action, and the line under it
//   warn        something to put right first: the car you left, the room you walked out of
//   tag         [silhouette, words] over the marker you are going to
//   fight       a demanding stage even with no clock and no police
//   keep        what ends or spoils the job, for the briefing
// ---------------------------------------------------------------------------
const metres = px => (px < 9950 ? Math.max(10, Math.round(px / 100) * 10) + ' m' : (px / 10000).toFixed(1) + ' km');
const carWord = v => ((COLOR_NAME[v.color] || '') + ' ' + v.t.name).trim();
const at2 = m => (m.e || m);
// How far it is to a marker: along the route where there is one, else straight.
function wayTo(m) {
  const e = at2(m), straight = dist(P.x, P.y, e.x, e.y), pts = G.gps && G.nav && dist(G.nav.x, G.nav.y, e.x, e.y) < 60 ? routeAhead(G.gps.pts) : null;
  if (!pts) return straight;
  let l = dist(P.x, P.y, pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
  return Math.max(l, straight);
}
// On the way to a marker that wants you in its circle under `stop` px/s (reach): the distance, then what to do there.
function headTo(m, what, stop, r) {
  const e = at2(m), v = P.veh, d = dist(P.x, P.y, e.x, e.y), sp = v ? Math.abs(v.speed) : 0, ring = m.k === 'goal' ? 'the yellow circle' : 'the circle';
  r = r || m.r;
  if (v && d < r + clamp(sp * 1.1, 110, 420)) return sp > stop ? 'Slow down and stop in ' + ring : 'Stop inside ' + ring;
  return (!v ? 'Go to ' : v.t.boat ? 'Take the boat to ' : 'Drive to ') + what + ' · ' + metres(wayTo(m));
}
const noSeats = v => !v || v.t.bike || v.t.boat;   // nothing a passenger can get into
const tagCar = v => ['car', carWord(v).toUpperCase()];
const STOP = ['stop', 'STOP HERE'], THRU = ['thru', 'DRIVE THROUGH'], COPS = 'Lose the police';
const flee = () => ({ obj: COPS, hud: fleeHud(), tag: null });
// Picking somebody up at the kerb: in something with seats, close by, and nearly standing (the fare and the cab).
function meetFare(q, who) {
  const m = q.markers[0], v = P.veh, near = dist(P.x, P.y, q.vip.x, q.vip.y) < 95 + (v ? clamp(Math.abs(v.speed), 60, 320) : 0);
  if (noSeats(v)) return { obj: 'Bring a car for your passenger', hud: who + ' is waiting ' + metres(wayTo(m)) + ' away' + (v ? '. There is no seat for them on this' : ''), tag: ['person', near ? 'BRING A CAR' : 'PICK UP'] };
  return { obj: near ? 'Slow down and stop in the circle' : 'Drive to the pickup · ' + metres(wayTo(m)), hud: who + ' is waiting', tag: ['person', 'STOP HERE'] };
}
const NOW = {
  courier(q) {
    const D = q.data, hot = D.variant === 'hot', m = q.markers[0], o = { steps: ['Collect the parcel'].concat(hot ? COPS : [], 'Deliver it to ' + dn(D.b.d)), done: ['Parcel collected', hot ? 'Police lost' : ''],
      keep: q.calm ? 'No clock. Go on foot or in anything.' : hot ? 'The clock runs only while the police are off you.' : D.variant === 'fragile' ? 'Beat the clock. Every knock costs you, and broken cargo ends the job.' : 'Beat the clock.' };
    if (!q.stage) return Object.assign(o, { at: 0, obj: headTo(m, 'the pickup', 110), hud: 'In ' + dn(D.a.d) + ': ' + D.item, tag: ['parcel', 'PICK UP'] });
    if (hot && q.hunted) return Object.assign(o, { at: 1 }, flee());
    return Object.assign(o, { at: hot ? 2 : 1, obj: headTo(m, 'the drop-off', 110), hud: (D.variant === 'fragile' ? 'Cargo ' + Math.ceil(q.cargo) + '% · ' : '') + 'In ' + dn(D.b.d), tag: ['parcel', 'DROP OFF'] });
  },
  sprint(q) {
    const n = q.data.pts.length - 1, o = { steps: ['Drive through the start flag', 'Clear all ' + n + ' checkpoints'], at: q.cp ? 1 : 0, done: [''], keep: 'Beat the clock.', tag: THRU };
    if (q.cp) Object.assign(o, { n, done2: q.cp - 1 });
    if (!P.veh) return Object.assign(o, { obj: 'Get in a car', hud: q.cp ? 'The clock is running' : 'Any car will do', warn: !!q.cp });
    return Object.assign(o, { obj: q.cp ? 'Drive through checkpoint ' + q.cp + ' of ' + n : 'Drive through the start flag', hud: metres(wayTo(q.markers[0])) + (q.cp ? '' : ' · the clock starts there') });
  },
  fare(q) {
    const D = q.data, o = { steps: ['Pick up ' + D.who, 'Drive to ' + dn(D.b.d)], at: q.stage < 2 ? 0 : 1, done: ['Passenger aboard'], keep: (q.calm ? 'No clock. ' : 'Beat the clock. ') + 'Keep ' + D.who + ' and the car in one piece. A smooth drive earns a tip.' };
    if (!q.stage) return Object.assign(o, meetFare(q, D.who));
    if (q.stage === 1) return Object.assign(o, { obj: 'Wait for your passenger', hud: P.veh === q.car ? 'Stay in the car' : 'Get back in the ' + carWord(q.car) });
    return Object.assign(o, { obj: headTo(q.markers[0], dn(D.b.d), 40), hud: q.dmg > 0 ? 'Tip at risk. Drive smoothly' : '', tag: STOP });
  },
  rounds(q) {
    const n = q.data.stops.length, left = q.markers.length, m = q.markers.find(m => !m.dim) || q.markers[0];
    return { steps: ['Collect ' + n + ' envelopes'], at: 0, n, done2: n - left, obj: 'Collect the envelopes · ' + left + ' left', hud: (m ? 'Next: ' + metres(wayTo(m)) + '. ' : '') + 'Any order will do', tag: ['parcel', 'COLLECT'], keep: 'Beat the clock.' };
  },
  haul(q) {
    const D = q.data, o = { steps: ['Get in the ' + carWord(q.car), 'Deliver it to ' + dn(D.d)], at: q.stage ? 1 : 0, done: ['On the road'], keep: q.calm ? 'No clock. Every dent comes off the price.' : 'Beat the clock and keep the load in one piece.' };
    if (!q.stage) return Object.assign(o, { obj: 'Get in the ' + carWord(q.car), hud: metres(wayTo(q.markers[0])) + ' away. The keys are in it', tag: tagCar(q.car) });
    return Object.assign(o, { obj: headTo(q.markers[0], dn(D.d), 40), hud: (q.calm ? 'Car ' : 'Load ') + Math.ceil(q.cargo) + '%', tag: STOP });
  },
  race(q) {
    const n = q.data.cps.length - 1, o = { steps: ['Line up at the start', 'Finish in the top three'], at: q.stage ? 1 : 0, done: [''], keep: 'Last place pays nothing.' };
    if (!q.stage) return Object.assign(o, P.veh ? { obj: headTo(q.markers[0], 'the start line', 40), hud: 'Three rivals are waiting', tag: STOP } : { obj: 'Bring a car to the start line', hud: metres(wayTo(q.markers[0])) + ' away', tag: ['stop', 'BRING A CAR'] });
    if (q.stage === 1) return Object.assign(o, { obj: q.obj, hud: q.hud });
    return Object.assign(o, { n, done2: q.cp - 1, obj: 'Drive through checkpoint ' + q.cp + ' of ' + n, hud: q.hud, tag: THRU });
  },
  circuit(q) {
    const L = q.data.laps, o = { steps: ['Line up on the grid', L + ' laps, top three'], at: q.stage ? 1 : 0, done: [''], obj: q.obj, hud: q.hud, keep: 'Only the top three get paid.', tag: q.stage ? null : STOP };
    if (!q.stage) o.hud = P.veh ? 'Stop inside the yellow circle' : 'You need a car';
    if (q.stage === 2) { o.n = L; o.done2 = Math.floor(q.pp / q.pts.length); }
    return o;
  },
  boost(q) {
    const D = q.data, name = 'the ' + carWord(q.car), o = { steps: ['Steal ' + name, 'Deliver it to ' + D.chop.name], at: q.stage ? 1 : 0, done: ['The car is yours'], keep: 'Scratches cost you, and a wreck pays nothing.' };
    if (!q.stage) return Object.assign(o, { obj: 'Steal ' + name, hud: metres(wayTo(q.markers[0])) + ' away, in ' + dn(D.d), tag: tagCar(q.car) });
    if (P.veh !== q.car) return Object.assign(o, { warn: true, obj: 'Get back in ' + name, hud: metres(wayTo({ x: 0, y: 0, e: q.car })) + ' away', tag: tagCar(q.car) });
    return Object.assign(o, { obj: headTo(q.markers[0], D.chop.name, 40), hud: q.hud, tag: STOP });
  },
  smuggle(q) {
    const D = q.data, n = D.crates.length, boat = P.veh && P.veh.t.boat, o = { steps: ['Take a boat', 'Fish out ' + n + ' crates', 'Land them at the pier'], at: q.stage, done: ['', 'All the crates aboard'], keep: 'Beat the clock, and bring the boat in one piece.' };
    if (!q.stage) return Object.assign(o, { obj: 'Take a boat from the pier', hud: metres(wayTo(q.markers[0])) + ' away. Any boat will do', tag: ['boat', 'TAKE A BOAT'] });
    if (!boat) return Object.assign(o, { warn: true, obj: 'Get back in a boat', hud: q.stage === 1 ? q.left + ' crates left' : 'The crates are aboard', tag: ['boat', 'YOUR BOAT'] });
    const m = q.markers.find(m => !m.dim) || q.markers[0];
    if (q.stage === 1) return Object.assign(o, { n, done2: n - q.left, obj: 'Fish out the crates · ' + q.left + ' left', hud: m ? 'Next: ' + metres(wayTo(m)) + '. Steer over it' : '', tag: ['parcel', 'STEER OVER IT'] });
    return Object.assign(o, { obj: headTo(q.markers[0], 'the pier', 120, 90), hud: 'Land the crates there', tag: STOP });
  },
  wreck(q) {
    const n = q.cars.length, left = q.markers.length;
    return { steps: ['Wreck ' + n + ' of their cars'], at: 0, n, done2: n - left, fight: true, obj: 'Wreck their cars · ' + left + ' left', hud: 'Ram them or shoot them, in ' + dn(q.data.d), tag: ['hit', 'WRECK IT'], keep: 'Beat the clock.' };
  },
  turf(q) {
    const D = q.data, o = { steps: ['Go to the block in ' + dn(D.d), 'Clear out all ' + D.n], at: q.close ? 1 : 0, done: [''], tag: ['hit', 'ATTACK'], keep: 'Stay alive.' };
    if (!q.close) return Object.assign(o, { obj: (P.veh ? 'Drive to' : 'Go to') + ' the block · ' + metres(wayTo(q.markers[0])), hud: 'In ' + dn(D.d) + '. Go in armed' });
    return Object.assign(o, { fight: true, n: D.n, done2: D.n - q.left, obj: 'Clear them out · ' + q.left + ' left', hud: 'Everyone marked has to go' });
  },
  hit(q) {
    const D = q.data, m = q.markers[0];
    if (q.car && !q.target) return { steps: ['Stop ' + D.name + '’s car for good'], at: 0, fight: true, obj: 'Stop ' + D.name + '’s car', hud: metres(wayTo(m)) + ' away, on the move', tag: ['hit', 'STOP THIS CAR'], keep: 'Stay alive.' };
    return { steps: ['Take down ' + D.name], at: 0, fight: true, obj: q.car ? q.obj : 'Take down ' + D.name, hud: metres(wayTo(m)) + ' away' + (q.car ? '' : ', in ' + dn(D.d)), tag: ['hit', D.name.toUpperCase()], keep: 'Stay alive.' };
  },
  convoy(q) {
    const o = { steps: ['Stop the armoured van', 'Grab the bag'], at: q.stage, done: ['Van stopped'], fight: true, keep: 'Stop the van before it arrives.' };
    if (q.stage) return Object.assign(o, { obj: 'Grab the bag · ' + metres(wayTo(q.markers[0])), hud: 'Quick, before the police get to it', tag: ['parcel', 'GRAB IT'] });
    return Object.assign(o, { obj: 'Stop the armoured van', hud: metres(wayTo(q.markers[0])) + ' away · ' + (q.hud || 'Van 100%'), tag: ['hit', 'STOP THIS VAN'] });
  },
  getaway(q) {
    const D = q.data, v = P.veh, o = { steps: ['Bring a car', 'Pick up the crew', COPS, 'Reach the hideout'], done: ['', 'Crew aboard', 'Police lost'], keep: 'Keep the getaway car intact, and the crew alive.' };
    if (!q.stage) {
      if (noSeats(v)) return Object.assign(o, { at: 0, obj: 'Bring a car to the pickup', hud: v ? 'Three people will not fit on that' : metres(wayTo(q.markers[0])) + ' away. The crew comes out when you pull up', tag: ['stop', 'BRING A CAR'] });
      return Object.assign(o, { at: 1, obj: headTo(q.markers[0], 'the pickup', 40), hud: 'Outside ' + D.place + ' in ' + dn(D.a.d), tag: STOP });
    }
    if (q.stage === 1) return Object.assign(o, { at: 1, obj: 'Wait for the crew', hud: 'Stay in the car · ' + q.crew.filter(c => c.boarded).length + ' of ' + q.crew.length + ' aboard' });
    if (q.stage === 2) return Object.assign(o, { at: 2 }, flee());
    return Object.assign(o, { at: 3, obj: headTo(q.markers[0], 'the hideout', 40), hud: 'In ' + dn(D.b.d), tag: STOP });
  },
  heist(q) {
    const D = q.data, m = q.markers[0], pct = Math.floor(q.prog * 100) + '%', o = { steps: ['Walk into ' + D.place, 'Hold the room', COPS, 'Bring the money to the drop'], at: q.stage, done: ['', 'Vault open', 'Police lost'], keep: 'Stay alive and out of handcuffs.' };
    if (!q.stage) {
      const by = P.veh && dist(P.x, P.y, D.a.x, D.a.y) < 180;
      return Object.assign(o, { obj: by ? 'Get out and walk in' : (P.veh ? 'Drive to ' : 'Walk into ') + D.place + ' · ' + metres(wayTo(m)), hud: 'In ' + dn(D.a.d) + '. Go in armed', tag: ['foot', P.veh ? 'GET OUT' : 'WALK IN'] });
    }
    if (q.stage === 1) {
      const inside = !P.veh && dist(P.x, P.y, D.a.x, D.a.y) < 90;
      return Object.assign(o, { fight: true, part: q.prog, warn: !inside, obj: inside ? 'Hold the room' : 'Get back inside the circle', hud: inside ? 'Vault ' + pct + '. Stay inside the circle' : 'The vault has stopped at ' + pct + (P.veh ? '. Get out of the car' : ''), tag: ['hold', 'HOLD THIS AREA'] });
    }
    if (q.stage === 2) return Object.assign(o, flee());
    return Object.assign(o, { obj: headTo(m, 'the drop', 110), hud: 'In ' + dn(D.b.d), tag: ['parcel', 'DROP OFF'] });
  },
  cab(q) {
    const money = q.fares + ' fare' + (q.fares === 1 ? '' : 's') + ' · ' + fmtCash(q.earned), o = { keep: 'Beat each clock, and stay with the cab. End the shift when you like.' };
    if (!q.stage) { const a = meetFare(q, 'Your fare'); return Object.assign(o, a, { hud: 'In ' + dn(q.a.d) + ' · ' + money }); }
    if (q.stage === 1) return Object.assign(o, { obj: 'Wait for your passenger', hud: 'Stay in the cab' });
    return Object.assign(o, { obj: headTo(q.markers[0], dn(q.b.d), 40), hud: 'This one pays ' + fmtCash(q.pay) + ' · ' + money, tag: STOP });
  },
  takeover(q) {
    const w = q.waves - 1, waves = Array.from({ length: w }, (_, i) => 'Break wave ' + (i + 1)), o = { steps: ['Storm the HQ'].concat(waves, 'Finish the boss'), at: q.boss ? w + 1 : Math.min(q.wave, w), done: [''].concat(waves.map((_, i) => 'Wave ' + (i + 1) + ' broken')), keep: 'Stay alive.' };
    if (!q.wave) return Object.assign(o, { obj: 'Storm the HQ · ' + metres(wayTo(q.markers[0])), hud: 'The base of ' + W.districts[q.d].gang.name + ' · ' + q.waves + ' waves', tag: ['hit', 'ATTACK'] });
    o.fight = true; o.tag = ['hit', 'ATTACK'];
    if (q.bossUp) return Object.assign(o, { obj: 'Finish the boss', hud: q.left > 2 ? q.left - 1 + ' guards are still standing' : q.left > 1 ? 'One guard is still standing' : 'Nobody left to hide behind' });
    if (q.boss) return Object.assign(o, { obj: 'Clear the last guards · ' + q.left + ' left', hud: 'The boss is down' });
    return Object.assign(o, { obj: 'Break wave ' + q.wave + ' of ' + q.waves + ' · ' + (q.left ?? q.gang.length) + ' left', hud: 'The boss comes with the last one' });
  },
  trial(q) {
    const n = q.ev.pts.length - 1, o = { steps: [q.boat ? 'Take a boat to the start buoy' : 'Bring a car to the start line', 'Finish the course'], at: q.stage ? 1 : 0, done: [''], obj: q.obj, hud: q.hud, keep: 'Stay in your ' + (q.boat ? 'boat' : 'car') + '. The faster, the better the medal.', tag: q.stage ? THRU : STOP };
    if (!q.stage) { const m = q.markers[0], fit = P.veh && !!P.veh.t.boat === q.boat; o.hud = q.hud || (fit ? headTo(m, q.boat ? 'the start buoy' : 'the start line', q.boat ? 120 : 40) : metres(wayTo(m)) + ' away'); }
    else { o.n = n; o.done2 = q.cp - 1; }
    return o;
  },
  derby(q) {
    const n = q.ev.cars, o = { steps: ['Bring a car into the pit', 'Wreck all ' + n + ' junkers'], at: q.stage ? 1 : 0, done: [''], obj: q.obj, hud: q.hud, keep: 'Stay in the car and in the yard.', tag: q.stage ? ['hit', 'WRECK IT'] : STOP };
    if (!q.stage && !o.hud) o.hud = metres(wayTo(q.markers[0])) + ' away';
    if (q.stage === 2) { o.n = n; o.done2 = q.junk.filter(j => j.dead || j.gone || j.wreck).length; o.fight = true; o.warn = !!q.out; if (q.out) o.obj = 'Get back in the yard'; }
    return o;
  },
  rehearsal(q) {
    const demo = q.type === 'demo', o = { steps: ['Get in the demo taxi', demo ? 'Pull up beside the press' : 'Practise the press stop'].concat(demo ? 'Drive to dispatch, or step out at the cameras' : []), at: q.stage, done: ['', 'The cameras are on you'], keep: 'Keep the taxi in one piece.' };
    if (!q.stage) return Object.assign(o, { obj: q.obj, hud: q.hud, tag: ['car', 'NO DRIVER'] });
    if (q.stage === 1) return Object.assign(o, { obj: headTo(q.markers[0], 'the press', 40), hud: q.hud, tag: STOP });
    const press = W.districts[q.d].pois.hq[0], there = P.veh && dist(P.x, P.y, press.rx, press.ry) < 110;   // the taxi has to be this near for stepping out to count
    return Object.assign(o, there ? { obj: q.obj, hud: q.hud } : { obj: headTo(q.markers[0], 'dispatch', 40), hud: 'Or go back and step out at the cameras' }, { tag: STOP });
  },
  qualifier(q) {
    const crown = q.type === 'switchback', o = { steps: ['Bring a car to the start', 'Leg 1, in your car', 'Leg 2, in the champion’s car'], at: q.stage, done: ['', 'Keys swapped'], obj: q.obj, hud: q.hud, tag: q.stage ? THRU : STOP, keep: crown ? 'The fastest time over both legs wins. Keep both cars out of the water.' : 'Any finishing time counts.' };
    if (!q.stage) o.obj = P.veh ? headTo(q.markers[0], 'the start', 40) : q.obj;
    else if (q.myTime == null) { o.n = q.leg.length - 1; o.done2 = q.cp - 1; o.cap = 'Leg ' + q.stage + ' of 2'; }
    return o;
  },
  reserve(q) {
    const v = P.veh, van = 'Van ' + Math.ceil(q.car.hp / q.car.maxHp * 100) + '%', gap = dist(P.x, P.y, q.car.x, q.car.y), o = { steps: [q.stage ? 'Set off with the van' : 'Take the van, or the red car to escort it', 'Bring the reserve to the Exchange'], at: q.stage, done: ['The reserve is moving'], fight: !!q.stage, keep: 'Do not lose the van.' };
    if (!q.stage) return Object.assign(o, { obj: q.obj, hud: metres(wayTo(q.markers[0])) + ' away. ' + q.hud, tag: ['car', 'THE VAN'] });
    if (v === q.car) return Object.assign(o, { obj: headTo(q.markers[0], 'the Exchange', 40), hud: van + '. The chairman’s cars are after it', tag: STOP });
    if (q.loaded) return Object.assign(o, { obj: 'Meet the van at the Exchange', hud: metres(wayTo(q.markers[0])) + ' away', tag: STOP });
    if (q.adrift) return Object.assign(o, { warn: true, obj: q.still > 4 ? 'The van is stuck. Take the wheel' : 'Get back to the van', hud: van + ' · ' + metres(gap) + ' away', tag: ['guard', 'THE VAN'] });
    return Object.assign(o, { obj: 'Stay with the van', hud: van + ' · ' + metres(gap) + ' away. It knows the way', tag: STOP });
  },
  // the first day has its own card and its own words (introText); the strip and the signs are the same
  intro: q => ({ obj: q.obj, hud: q.hud, n: INTRO_STEPS, done2: q.stage, tag: [['car', 'YOUR CAR'], ['car', 'GET IN'], null, ['person', 'DRIVE HERE'], ['person', P.veh ? 'GET OUT' : 'TALK'], null, ['parcel', 'DROP OFF'], ['foot', P.veh ? 'STOP HERE' : 'HOME']][q.stage] }),
};
NOW.demo = NOW.rehearsal; NOW.switchback = NOW.qualifier;

function missionNow(q) {
  const f = NOW[q.type], o = f && q.markers ? f(q) : { obj: q.obj, hud: q.hud };
  // the car of a job that you got out of comes before anything else (backToCar, calmAway)
  if (q.car && P.veh !== q.car && q.type !== 'reserve' && (q.back || (q.calm && q.out))) {
    const left = q.awayT != null && q.away > 0 ? Math.ceil(q.awayT) + ' s left' : 'It is waiting, ' + metres(dist(P.x, P.y, q.car.x, q.car.y)) + ' away';
    Object.assign(o, { warn: true, obj: 'Get back in ' + (q.type === 'race' || q.type === 'circuit' ? 'a car' : 'the ' + carWord(q.car)), hud: left, tag: q.car.t.boat ? ['boat', 'YOUR BOAT'] : tagCar(q.car) });
  }
  else if ((q.type === 'race' || q.type === 'circuit') && q.stage === 2 && !P.veh) Object.assign(o, { warn: true, obj: 'Get in another car', hud: Math.ceil(q.awayT ?? 10) + ' s left', tag: null });   // yours is a wreck
  return o;
}
// Demanding: a clock, the police, a fight, or something to put right. The savings line folds away, and messages that have
// nothing to do with it wait (toastCalm).
function missionBusy() {
  const q = G.quest;
  if (G.heat.level > 0) return true;
  if (!q || q.type === 'intro') return false;
  const o = missionNow(q);
  return !!(q.timed || o.warn || o.fight);
}
const LATER = [];
function toastCalm(text, long) {
  if (G.state !== 'play') return;
  if (!missionBusy()) { toast(text, long); return; }
  if (!LATER.some(l => l.text === text)) LATER.push({ text, long }); if (LATER.length > 4) LATER.shift();
}
// A step done: a tick on the card where the title is, a small bounce, a sound and a light tap in a controller. Once for
// each step, never for a figure that moves. A job whose step makes its own sound is quiet here.
const TICK_T = 2.2, OWN_SOUND = ['Police lost', 'Vault open', 'Van stopped', 'Keys swapped'];
function stepMission(dt) {
  if (UI.tick && (UI.tick.t -= dt) <= 0) UI.tick = null;
  G.laterT = (G.laterT || 0) - dt;
  if (LATER.length && G.laterT <= 0 && !G.retry && !P.dead && !missionBusy()) { const l = LATER.shift(); toast(l.text, l.long); G.laterT = 6; }
  const q = G.quest;
  if (!q || q.type === 'intro') return;
  const o = missionNow(q);
  if (!o.steps) return;
  if (q.doneTo == null) { q.doneTo = o.at; return; }
  if (o.at <= q.doneTo) return;
  const text = o.done && o.done[o.at - 1]; q.doneTo = o.at;
  if (!text) return;
  UI.tick = { text, t: TICK_T };
  if (!OWN_SOUND.includes(text)) sfx('pick');
  rumble(0.25, 0.3, 120);
}
// The strip on the card: what is done and what is left.
function missionStrip(o) {
  const n = o.n || (o.steps && o.steps.length > 1 ? o.steps.length : 0);
  return n ? { n, done: o.n ? o.done2 : o.at, part: o.n ? 0 : o.part || 0 } : null;
}

// ---- on the maps and the street -------------------------------------------------
// During a job the radar keeps what the job may need and fades the rest. The big map stays as it is.
function mapRelevant(p) {
  const v = P.veh, heat = G.heat.level > 0;
  switch (p.type) {
    case 'garage': return heat || (!!v && v.hp < v.maxHp * 0.5);
    case 'clinic': return P.hp < P.maxHp * 0.6;
    case 'hardware': return missionNow(G.quest).fight === true;
    case 'contact': return W.districts[p.d].campaign === 'capital' && !S.districts[p.d].owned && S.cash >= DEED_PRICE;   // the deed can be signed during a job
    default: return false;
  }
}
const FADED = 0.26;
const jobFocus = () => !!G.quest && G.quest.type !== 'intro' && !!G.quest.markers;
const mapFade = p => (jobFocus() && !(p && mapRelevant(p)) ? FADED : 1);

// The silhouettes over the job markers, so that the colour is never alone in saying what to do. s is half the size.
function markIcon(c, kind, x, y, s, ink) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = ink; c.lineWidth = 0.24; c.lineCap = 'round'; c.lineJoin = 'round';
  const line = (...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) (i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1])); c.stroke(); };
  const fill = (...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) (i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1])); c.closePath(); c.fill(); };
  const disc = (px, py, r) => { c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); };
  switch (kind) {
    case 'stop': c.fillRect(-0.13, -0.68, 0.26, 0.7); fill(-0.44, -0.12, 0.44, -0.12, 0, 0.36); line(-0.6, 0.3, -0.6, 0.62, 0.6, 0.62, 0.6, 0.3); break;   // an arrow down into a bay
    case 'thru': for (const y0 of [-0.42, 0.04, 0.5]) line(-0.46, y0 + 0.16, 0, y0 - 0.2, 0.46, y0 + 0.16); break;
    case 'foot': for (const [sx, dy] of [[-1, 0.16], [1, -0.16]]) { c.beginPath(); c.ellipse(sx * 0.29, dy - 0.16, 0.2, 0.32, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sx * 0.29, dy + 0.38, 0.15, 0.17, 0, 0, TAU); c.fill(); } break;
    case 'parcel': c.lineWidth = 0.18; c.strokeRect(-0.52, -0.46, 1.04, 0.98); c.fillRect(-0.13, -0.46, 0.26, 0.5); line(-0.52, -0.12, 0.52, -0.12); break;
    case 'person': disc(0, -0.36, 0.27); c.beginPath(); c.arc(0, 0.6, 0.52, Math.PI, 0); c.closePath(); c.fill(); break;
    case 'hold': case 'guard': c.beginPath(); c.moveTo(0, -0.7); c.lineTo(0.56, -0.48); c.quadraticCurveTo(0.56, 0.4, 0, 0.72); c.quadraticCurveTo(-0.56, 0.4, -0.56, -0.48); c.closePath(); c.fill(); break;
    case 'boss': fill(-0.6, 0.42, -0.66, -0.4, -0.3, -0.04, 0, -0.6, 0.3, -0.04, 0.66, -0.4, 0.6, 0.42); break;
    case 'car': fill(-0.4, -0.08, -0.26, -0.48, 0.26, -0.48, 0.4, -0.08); c.fillRect(-0.62, -0.1, 1.24, 0.42); c.fillRect(-0.54, 0.3, 0.26, 0.26); c.fillRect(0.28, 0.3, 0.26, 0.26); break;
    case 'boat': fill(-0.7, 0.14, 0.7, 0.14, 0.42, 0.56, -0.44, 0.56); fill(-0.04, -0.68, -0.04, 0, 0.5, 0); break;
    default: c.lineWidth = 0.18; c.beginPath(); c.arc(0, 0, 0.42, 0, TAU); c.stroke(); line(0, -0.7, 0, -0.26); line(0, 0.7, 0, 0.26); line(-0.7, 0, -0.26, 0); line(0.7, 0, 0.26, 0);   // a crosshair
  }
  c.restore();
}
// Over each marker of the job: a paper sign with its silhouette, and words over the one you are going to when you are
// close. One guard among many gets a small one.
function drawJobSigns(c, vis) {
  const q = G.quest;
  if (!q || !q.markers || !q.markers.length) return;
  const tag = missionNow(q).tag, live = q.markers.filter(m => !m.dim).sort((a, b) => !!(a.e && a.e.boss) - !!(b.e && b.e.boss));   // the boss last, over the others
  let near = null, bd = 420;
  for (const m of live) { const e = at2(m), d = dist(P.x, P.y, e.x, e.y); if (d < bd) { bd = d; near = m; } }
  for (const m of live) {
    const e = at2(m);
    if (!vis(e.x, e.y, 50)) continue;
    const ped = !!m.e && !!m.e.kind, boss = ped && m.e.boss, col = jobMarkerColor(m.k), s = ped && !boss && live.length > 1 ? 7 : 11, icon = boss ? 'boss' : tag ? tag[0] : m.k === 'target' ? 'hit' : m.k === 'pickup' ? 'parcel' : 'stop';
    const x = e.x, y = e.y - (m.e ? 38 : 20) - s - (m.e && m.e.tag ? 14 : 0) + Math.sin(G.time * 3) * 2;
    paperPoly(c, INK, x - 6, y + s, x + 6, y + s, x, y + s + 9);
    c.fillStyle = INK; c.fillRect(x - s - 2, y - s - 2, s * 2 + 4, s * 2 + 4);
    c.fillStyle = col; c.fillRect(x - s, y - s, s * 2, s * 2);
    markIcon(c, icon, x, y, s * 0.92, INK);
    const words = boss ? 'BOSS' : m === near && tag && !(m.e && m.e.tag) && !(ped && live.length > 1) ? tag[1] : '';
    if (!words) continue;
    c.font = '700 12px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(words).width + 14, ty = y - s - 22;
    c.fillStyle = INK; c.fillRect(x - tw / 2 - 1.5, ty - 1.5, tw + 3, 20); c.fillStyle = COL.white; c.fillRect(x - tw / 2, ty, tw, 17); c.fillStyle = INK; c.fillText(words, x, ty + 9);
  }
}

// The briefing in the pause menu: the same action as on the card, with what is behind you and what you have been told of.
function briefingHtml(q) {
  const o = missionNow(q), src = W.pois.find(p => p.id === q.src), D = W.districts[q.d];
  const from = q.ev ? W.sites[q.ev.site].name : q.type === 'cab' ? 'Your own boss' : (src && src.type === 'phone' ? 'Payphone' : src && src.type === 'race' ? src.name : D.contact.name) + ', ' + D.name;
  const li = (cls, mark, word, text, sub) => '<li class="' + cls + '"><i aria-hidden="true">' + mark + '</i><span class="sr">' + word + ': </span><span>' + esc(text) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></li>';
  const steps = o.steps || [], rows = steps.slice(0, o.at).map(s => li('done', '✓', 'Done', s)).concat(li('now' + (o.warn ? ' warn' : ''), '●', 'Now', o.obj, o.hud), steps.slice(o.at + 1).map(s => li('next', '○', 'Later', s)));
  const pay = [q.cash ? fmtCash(q.cash) : '', q.xp ? q.xp + ' rep' : '', q.inf && !S.districts[q.d].owned ? 'up to ' + Math.min(q.inf, 100 - S.districts[q.d].inf) + '% pull' : ''].filter(Boolean).join(' · ');
  return '<section class="briefing"><h3>' + esc(q.title) + ' <em>' + esc(from) + '</em></h3><ol>' + rows.join('') + '</ol>' + (o.keep || pay ? '<p>' + esc(o.keep || '') + (pay ? ' <b>' + esc(pay) + '</b>' : '') + '</p>' : '') + '</section>';
}
