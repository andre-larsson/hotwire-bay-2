'use strict';
// ---------------------------------------------------------------------------
// Jobs. Contacts and payphones offer randomly generated work; each job type
// has a generator (where, what, how much) and a small state machine. A contact
// also has a storyline: trust grows with pull and ends in one big job. The
// landmark events run as jobs too (trial and derby, at the end of QRUN).
// ---------------------------------------------------------------------------
const QT = {
  courier: { label: 'Courier',           rank: 1, base: 150, xp: 45 },
  sprint:  { label: 'Street sprint',     rank: 1, base: 140, xp: 40 },
  fare:    { label: 'Chauffeur',         rank: 1, base: 170, xp: 45 },
  rounds:  { label: 'Collection rounds', rank: 2, base: 230, xp: 55 },
  haul:    { label: 'Long haul',         rank: 2, base: 300, xp: 70 },
  race:    { label: 'Street race',       rank: 2, base: 320, xp: 75 },
  boost:   { label: 'Boost',             rank: 3, base: 330, xp: 70 },
  smuggle: { label: 'Smuggling run',     rank: 3, base: 460, xp: 90 },
  wreck:   { label: 'Wrecking crew',     rank: 4, base: 430, xp: 85 },
  turf:    { label: 'Clear-out',         rank: 4, base: 480, xp: 95 },
  hit:     { label: 'Takedown',          rank: 5, base: 580, xp: 110 },
  convoy:  { label: 'Convoy ambush',     rank: 6, base: 900, xp: 150 },
  getaway: { label: 'Getaway',           rank: 6, base: 820, xp: 150 },
  heist:   { label: 'Heist',             rank: 7, base: 1900, xp: 260 },
  circuit: { label: 'Circuit race',      rank: 99, base: 500, xp: 90 },   // only at the speedway
};
const COLOR_NAME = { '#e2574c': 'red', '#3f8fc4': 'blue', '#fff3dc': 'cream', '#3b3a5c': 'navy', '#4fae8a': 'green', '#f0a03c': 'orange', '#9a6fc0': 'purple', '#b9bcc4': 'silver', '#2fb6b0': 'teal', '#e36a9a': 'pink', '#8c8f94': 'grey' };   // every colour in CAR_COLORS, and the first car's grey
const dn = id => (id >= 0 ? W.districts[id].name : 'the county');
const fromTo = (a, b) => (a.d === b.d ? 'across ' + dn(a.d) : 'from ' + dn(a.d) + ' to ' + dn(b.d));
const mk = (x, y, k, r, e) => ({ x, y, k, r: r || 40, e: e || null });
const reach = (m, needCar) => {
  if (dist(P.x, P.y, m.x, m.y) > m.r) return false;
  if (needCar && !P.veh) return false;
  return !P.veh || Math.abs(P.veh.speed) < (needCar ? 40 : 110);
};
const otherDistrict = d => { const o = W.districts.filter(x => x.id !== d.id && Math.abs(x.tier - d.tier) <= 2); return o.length ? rnd.pick(o) : d; };
const farDistrict = d => { const o = W.districts.filter(x => x.town !== d.town && Math.abs(x.tier - d.tier) <= 4); return o.length ? rnd.pick(o) : otherDistrict(d); };
const poiDistrict = poi => { if (poi.d >= 0) return W.districts[poi.d]; let best = W.districts[0], bd = Infinity; for (const d of W.districts) { const dd = dist(d.cx, d.cy, poi.x, poi.y); if (dd < bd) { bd = dd; best = d; } } return best; };
const RIVAL_CARS = [['compact', 'sedan', 'pickup'], ['sedan', 'muscle', 'compact'], ['muscle', 'sports', 'sedan'], ['sports', 'muscle', 'bike'], ['sports', 'super', 'muscle']];
// A chain of road points from (x, y): pts for the rival drivers, cps for the checkpoints.
function raceRoute(x, y, legs, legLen) {
  let cur = nearestNode(x, y), prev = null, total = 0;
  const cps = [{ x: cur.x, y: cur.y }], pts = [{ x: cur.x, y: cur.y }];
  for (let i = 0; i < legs; i++) {
    let len = 0, hop = 0;
    while (len < legLen && hop++ < 10) {
      const opts = cur.adj.filter(a => (!prev || a.to !== prev.id) && !a.e.spur), a = rnd.pick(opts.length ? opts : cur.adj);
      spanPts(a.e, a.fwd ? 0 : a.e.len, a.fwd ? a.e.len : 0, pts);
      prev = cur; cur = W.nodes[a.to]; len += a.len;
    }
    cps.push({ x: cur.x, y: cur.y }); total += len;
  }
  return { pts, cps, total };
}
function waterSpot(x, y, rMin, rMax) {
  for (let i = 0; i < 200; i++) { const a = rnd() * TAU, r = rnd.range(rMin, rMax), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (waterAt(px, py) && waterAt(px + 90, py) && waterAt(px - 90, py) && waterAt(px, py + 90) && waterAt(px, py - 90) && W.tileAt(px, py) === T.WATER) return { x: px, y: py }; }
  return null;
}

// ---- generators -------------------------------------------------------------
// Every road job's clock is its distance at a fair pace plus a fixed allowance, times CLOCK. It makes up for
// ENGINE in 08-vehicles.js: cars that take longer to get back to speed after each corner need a little more time.
const CLOCK = 1.12;
// Jobs with no clock (2026-12-09: the user found the district system stressful, and every job open at rank 1
// ran a clock). A courier run, a fare and a long haul each have a version with no clock and nothing else that
// counts down or comes after you: genOffer(type, poi, { calm: true }). It pays CALM_PAY of the cash and the
// same rep and pull, and every contact's board has one (boardOffers). Nothing can fail one but a wreck or a
// passenger hurt; you can always walk away from it (the pause menu, a job board).
const CALM_JOBS = ['courier', 'fare', 'haul'], CALM_PAY = 0.7;
const QGEN = {
  courier(o, poi, d, lv, who) {
    const far = !o.calm && S.rank >= 2 && rnd.chance(0.35), a = pickFront({ near: poi, min: 300, max: 1500 }), b = far ? pickFront({ d: farDistrict(d).id }) : pickFront({ near: a, min: 1500 + lv * 400, max: 2800 + lv * 800 });
    const variant = !o.calm && S.rank >= 2 ? rnd.weighted([['plain', 5], ['hot', 2.5], ['fragile', 2.5]]) : 'plain', item = rnd.pick(NM.cargo), rd = roadDist(a.x, a.y, b.x, b.y);
    o.data = { a, b, variant, item, time: Math.round((rd / (variant === 'fragile' ? 190 : 225) + 24) * CLOCK) };
    o.travel = rd + dist(poi.x, poi.y, a.x, a.y); o.mult = variant === 'plain' ? 1 : 1.35;
    o.title = variant === 'hot' ? 'Hot parcel' : variant === 'fragile' ? 'Handle with care' : far ? 'Out-of-town delivery' : 'Courier run';
    o.text = who + ' needs ' + item + ' moved from ' + dn(a.d) + ' to ' + dn(b.d) + '.' + (variant === 'hot' ? ' The police are watching the pickup, so lose them first. The clock starts once you have.' : variant === 'fragile' ? ' Every dent comes out of your cut.' : ' The clock starts at pickup.');
    if (o.calm) { o.label = 'Errand'; o.title = 'No rush'; o.text = who + ' needs ' + item + ' taken ' + fromTo(a, b) + '. No clock: drive it, walk it, stop on the way.'; }
  },
  sprint(o, poi, d, lv) {
    const r = raceRoute(poi.rx, poi.ry, 4 + Math.min(4, lv), 700);
    o.data = { pts: r.cps, time: Math.round((r.total / (232 + lv * 12) + 7) * CLOCK) };
    o.travel = r.total; o.title = 'Street sprint';
    o.text = (r.cps.length - 1) + ' checkpoints starting in ' + d.name + '. The clock starts at the first flag. Any car will do. A fast one will do better.';
  },
  fare(o, poi, d, lv) {
    const a = pickFront({ near: poi, min: 300, max: 1400 }), b = pickFront({ near: a, min: 1600 + lv * 400, max: 3000 + lv * 700 }), who = rnd.pick(NM.first) + ' ' + rnd.pick(NM.last), rd = roadDist(a.rx, a.ry, b.rx, b.ry);
    o.data = { a, b, who, time: Math.round((rd / 185 + 28) * CLOCK) };
    o.travel = rd + dist(poi.x, poi.y, a.x, a.y); o.title = 'A quiet ride';
    o.text = who + ' needs a lift from ' + dn(a.d) + ' to ' + dn(b.d) + ' and does not want to be seen walking. Bring a car. Smooth driving earns a tip.';
    if (o.calm) { o.label = 'Easy ride'; o.title = 'Sunday driver'; o.text = who + ' wants a ride ' + fromTo(a, b) + ' and is in no hurry at all. No clock. Bring a car. Smooth driving earns a tip.'; }
  },
  rounds(o, poi, d, lv, who) {
    const n = 3 + Math.min(2, lv), stops = [];
    for (let g = 0; stops.length < n && g < 60; g++) { const f = pickFront({ d: d.id }); if (stops.every(s => dist(s.x, s.y, f.x, f.y) > 240)) stops.push(f); }
    let len = 0, cx = poi.x, cy = poi.y; const left = stops.slice();
    while (left.length) { left.sort((p, q) => dist(cx, cy, p.x, p.y) - dist(cx, cy, q.x, q.y)); const s = left.shift(); len += dist(cx, cy, s.x, s.y) * 1.35; cx = s.x; cy = s.y; }
    o.data = { stops, time: Math.round((len / 150 + 13 * stops.length) * CLOCK), resist: lv >= 2 };
    o.travel = len; o.title = 'Collection rounds';
    o.text = stops.length + ' businesses in ' + d.name + ' owe ' + who + ' an envelope each. Any order, before the banks close.' + (lv >= 2 ? ' Some of them have hired help.' : '');
  },
  haul(o, poi, d, lv, who) {
    if (o.calm) {   // a car delivery: somebody's car to its buyer, not far, and the buyer pays for the state it arrives in
      const a = pickFront({ near: poi, min: 300, max: 1200 }), b = pickFront({ near: a, min: 1800 + lv * 300, max: 3200 + lv * 600 }), vtype = rnd.pick(['compact', 'sedan', 'pickup', 'suv', 'van', 'muscle']), color = rnd.pick(CAR_COLORS);
      o.data = { a, b, d: b.d, vtype, color, time: 0, chase: 0 };
      o.travel = roadDist(a.rx, a.ry, b.rx, b.ry) + dist(poi.x, poi.y, a.x, a.y); o.label = 'Car delivery'; o.title = 'Deliver a ' + VTYPES[vtype].name;
      o.text = 'A ' + COLOR_NAME[color] + ' ' + VTYPES[vtype].name + ' in ' + dn(a.d) + ' has a buyer ' + (a.d === b.d ? 'across town' : 'in ' + dn(b.d)) + '. ' + who + ' left the keys in it. No clock. Every dent comes off the price.';
      return;
    }
    const td = farDistrict(d), a = pickFront({ near: poi, min: 100, max: 700 }), b = pickFront({ d: td.id }), rd = roadDist(a.rx, a.ry, b.rx, b.ry), bus = !o.big && rnd.chance(0.25);
    o.data = { a, b, d: td.id, vtype: bus ? 'bus' : 'truck', time: Math.round((rd / 205 + 40) * CLOCK), chase: lv >= 2 ? Math.min(3, 1 + (lv >> 1)) : 0 };
    o.travel = rd; o.title = bus ? 'The night bus' : 'Long haul';
    o.text = (bus ? 'A Bayliner full of people who paid cash has to be in ' : 'An Oxcart loaded with something heavy has to be in ') + td.name + ' on time. ' + who + ' left the keys in it. Keep it in one piece.' + (lv >= 2 ? ' Somebody else wants the load.' : '');
  },
  race(o, poi, d, lv) {
    const r = raceRoute(poi.rx, poi.ry, 6 + Math.min(4, lv >> 1), 1600);
    o.data = { pts: r.pts, cps: r.cps, cars: RIVAL_CARS[Math.min(4, lv >> 1)], skill: 0.8 + Math.min(lv, 8) * 0.014 };
    o.travel = r.total; o.title = 'Street race';
    o.text = 'Three locals think they are fast. ' + (r.total / 10000).toFixed(1) + ' km through ' + d.name + ' and out the other side. First place pays 1.6×, third pays scraps, last pays nothing. Bring your own car.';
  },
  boost(o, poi, d, lv, who) {
    const td = otherDistrict(d), spot = td.spots.length ? rnd.pick(td.spots) : null, f = spot ? null : pickFront({ d: td.id });
    const vtype = o.big ? 'super' : rnd.weighted([['sedan', 3], ['pickup', 2], ['van', 2], ['suv', 2], ['muscle', 1 + lv * 0.5], ['sports', 1 + lv * 1.1], ['super', lv >= 4 ? lv * 0.5 : 0]]), color = rnd.pick(CAR_COLORS);
    const x = spot ? spot.x : f.rx, y = spot ? spot.y : f.ry;
    let chop = null, bd = Infinity; for (const p of W.pois) if (p.type === 'chop') { const dd = dist(p.x, p.y, x, y); if (dd < bd) { bd = dd; chop = p; } }
    o.data = { x, y, a: spot ? spot.a : (f.nx ? Math.PI / 2 : 0), vtype, color, d: td.id, guards: o.big ? 3 : lv >= 2 ? rnd.int(1, Math.min(3, lv)) : 0, chop };
    o.travel = dist(poi.x, poi.y, x, y) * 1.3 + roadDist(x, y, chop.rx, chop.ry); o.mult = vtype === 'super' ? 2 : vtype === 'sports' ? 1.5 : 1;
    o.title = 'Boost a ' + VTYPES[vtype].name;
    o.text = 'A ' + COLOR_NAME[color] + ' ' + VTYPES[vtype].name + ' is parked in ' + td.name + '. ' + who + ' has a buyer. Deliver it to ' + chop.name + '. Scratches cost you.';
  },
  smuggle(o, poi, d, lv, who) {
    const ms = W.moor.slice().sort((p, q) => dist(p.x, p.y, poi.x, poi.y) - dist(q.x, q.y, poi.x, poi.y)), a = ms[0], want = o.big ? 5 : 3;
    if (!a || dist(a.x, a.y, poi.x, poi.y) > 9000) return false;
    const crates = [];
    for (let i = 0; i < want * 2 && crates.length < want; i++) { const w = waterSpot(a.x, a.y, 900, 2600 + lv * 300); if (w && crates.every(c => dist(c.x, c.y, w.x, w.y) > 400)) crates.push(w); }
    const drops = ms.filter(m => dist(m.x, m.y, a.x, a.y) > 1500), b = drops.length ? rnd.pick(drops.slice(0, 12)) : a;
    if (crates.length < 2) return false;
    let len = 0, cx = a.x, cy = a.y; for (const c of crates) { len += dist(cx, cy, c.x, c.y); cx = c.x; cy = c.y; } len += dist(cx, cy, b.x, b.y);
    o.data = { a, b, crates, time: Math.round(len / 150 + 70), hot: lv >= 2 };
    o.travel = len + dist(poi.x, poi.y, a.x, a.y); o.title = 'Smuggling run';
    o.text = crates.length + ' crates went over the side of a freighter last night. ' + who + ' wants them fished out and landed at another pier. Take any boat.' + (lv >= 2 ? ' The harbour patrol is also looking.' : '');
  },
  wreck(o, poi, d, lv) {
    const td = otherDistrict(d), n = 3 + Math.min(3, lv), cars = [];
    const sp = rnd.shuffle(td.spots.slice());
    for (let i = 0; i < n; i++) {
      if (sp[i]) cars.push({ x: sp[i].x, y: sp[i].y, a: sp[i].a, type: rnd.pick(['van', 'pickup', 'sedan', 'suv']) });
      else { const f = pickFront({ d: td.id }); cars.push({ x: f.rx, y: f.ry, a: f.nx ? Math.PI / 2 : 0, type: rnd.pick(['van', 'pickup', 'sedan']) }); }
    }
    o.data = { cars, d: td.id, guards: Math.ceil(lv / 1.5), time: Math.round((85 + n * 32 + roadDist(poi.x, poi.y, cars[0].x, cars[0].y) / 190) * CLOCK) };
    o.travel = dist(poi.x, poi.y, cars[0].x, cars[0].y) * 1.4; o.title = 'Wrecking crew';
    o.text = td.gang.name[0].toUpperCase() + td.gang.name.slice(1) + ' park like they own ' + td.name + '. Wreck ' + n + ' of their rides. Ram them, shoot them, your call.';
  },
  turf(o, poi, d, lv) {
    const td = o.big || rnd.chance(0.5) ? d : otherDistrict(d), f = pickFront({ d: td.id, near: poi, min: 500, max: 4000 }), n = 4 + Math.round(Math.min(lv, 5) * 1.5);
    o.data = { x: f.x, y: f.y, n, d: td.id };
    o.travel = dist(poi.x, poi.y, f.x, f.y) * 1.4; o.title = 'Clear-out';
    o.text = n + ' of ' + td.gang.name + ' are leaning on a block in ' + td.name + '. Persuade them to stop. Permanently.';
  },
  hit(o, poi, d, lv) {
    const td = otherDistrict(d), f = pickFront({ d: td.id }), name = rnd.pick(NM.first) + ' ' + rnd.pick(NM.last), mobile = !o.big && S.rank >= 6 && rnd.chance(0.35), guards = o.big ? 5 : Math.min(4, 1 + lv);
    o.data = { x: f.x, y: f.y, rx: f.rx, ry: f.ry, d: td.id, name, mobile, guards };
    o.travel = dist(poi.x, poi.y, f.x, f.y) * 1.4; o.title = mobile ? 'Rolling takedown' : 'Takedown';
    o.text = mobile ? name + ' is driving around ' + td.name + ' like nothing happened. Stop the car for good.' : name + ' talked to the wrong people. Find them in ' + td.name + '. Expect ' + guards + ' bodyguard' + (guards > 1 ? 's' : '') + '.';
  },
  convoy(o, poi, d, lv) {
    const td = farDistrict(d), a = pickFront({ d: td.id }), b = pickFront({ d: farDistrict(td).id }), r = routePts(a.rx, a.ry, b.rx, b.ry);
    if (!r || r.len < 4000) return false;
    o.data = { pts: r.pts, a, b, escorts: Math.min(3, 1 + (lv >> 2)) + 1 };
    o.travel = dist(poi.x, poi.y, a.x, a.y) + r.len * 0.4; o.title = 'Convoy ambush';
    o.text = 'An armoured Haulier leaves ' + dn(a.d) + ' for ' + dn(b.d) + ' with the week’s take and ' + o.data.escorts + ' cars of muscle. Stop it before it arrives, and bring back the bag.';
  },
  getaway(o, poi, d) {
    const a = pickFront({ near: poi, min: 600, max: 2600, bld: true }), b = pickFront({ near: a, min: 2600, max: 5200 }), place = rnd.pick(NM.place);
    o.data = { a, b, place };
    o.travel = dist(poi.x, poi.y, a.x, a.y) * 1.3 + roadDist(a.rx, a.ry, b.rx, b.ry); o.title = 'Getaway driver';
    o.text = 'A crew is hitting ' + place + ' in ' + dn(a.d) + '. Pull up, wait for them, shake the police, then drop them at the hideout in ' + dn(b.d) + '.';
  },
  heist(o, poi, d) {
    const td = otherDistrict(d), a = pickFront({ d: td.id, bld: true }), b = pickFront({ near: a, min: 3000, max: 7000 }), place = rnd.pick(NM.place);
    o.data = { a, b, place };
    o.travel = dist(poi.x, poi.y, a.x, a.y) + roadDist(a.rx, a.ry, b.rx, b.ry); o.title = 'The ' + place.replace(/^the /, '') + ' job';
    o.text = 'Walk into ' + place + ' in ' + td.name + ', hold the room while the vault timer runs, lose the police, and bring the money to the drop in ' + dn(b.d) + '. Go in alone.';
  },
  circuit(o, poi, d, lv) {
    const cls = o.cls || 0, tr = W.tracks[W.sites[poi.site].track];
    o.data = { track: tr.id, laps: 5, cars: [['sedan', 'compact', 'pickup', 'muscle'], ['muscle', 'sports', 'sports', 'bike'], ['super', 'sports', 'super', 'muscle']][cls], skill: [0.74, 0.84, 0.92][cls] };
    o.travel = tr.len * 5; o.mult = [1, 2.4, 5][cls]; o.title = ['Club night', 'Pro series', 'Masters'][cls];
    o.text = 'Five laps of the oval against four ' + ['weekend drivers.', 'people who do this for a living.', 'of the fastest cars on the coast.'][cls] + ' Bring your own car. Top three get paid.';
  },
};
// ---- contact storylines -------------------------------------------------------
// Trust follows pull: stranger, regular, trusted. The contact's big job (DKIND[..].big) makes you a
// partner, and only a partner is handed the takeover. A contact pays 10% extra for their own trade,
// and 10% more again for each level of trust.
const TRUST = ['Stranger', 'Regular', 'Trusted', 'Partner'];
const trust = d => { const s = S.districts[d.id]; return s.owned || s.big ? 3 : Math.min(2, Math.floor(s.inf / 34)); };
const firstName = d => d.contact.name.split(' ')[0];
function storyLine(d) {
  const s = S.districts[d.id], K = DKIND[d.key], who = firstName(d), t = trust(d);
  if (s.owned) return who + ' works for you now. ' + K.perk + ': ' + K.perkText;
  if (s.big) return who + ' is in. ' + d.name + ' is there to be taken.';
  return who + ' ' + K.story[t];   // the next step and the pull are on the bar above it (takeoverNext in 14-ui.js)
}

// How hard a district is (d.diff, set in 05-world.js with d.lv, the level its jobs are made for). A harder one has tougher
// jobs that pay more, a dearer safehouse, less pull for each job and more of the gang at the end. An easy one is short.
const DIFF = ['', 'Easy', 'Medium', 'Hard', 'Very hard'], PULL = [[18, 25], [28, 36], [22, 29], [19, 26], [18, 24]];
const SAFE_PRICE = [0, 2500, 6000, 11000, 18000];
const safePrice = d => (d.id === W.starter ? 0 : SAFE_PRICE[d.diff]);
function genOffer(type, poi, extra) {
  const d = poiDistrict(poi), big = !!(extra && extra.big), lv = d.lv + (big ? 2 : 0), who = poi.type === 'contact' ? firstName(d) : poi.type === 'race' ? 'The steward' : 'The voice on the line';
  const o = Object.assign({ id: _id++, type, src: poi.id, d: d.id, tier: lv, phone: poi.type === 'phone', label: QT[type].label, mult: 1, travel: 0 }, extra);
  if (QGEN[type](o, poi, d, lv, who) === false) return null;
  o.own = poi.type === 'contact' && !big && DKIND[d.key].jobs.includes(type) ? 0.1 * (1 + trust(d)) : 0;
  o.cash = Math.round((QT[type].base * (1 + d.lv * 0.3) * o.mult + o.travel * 0.045) * (1 + 0.08 * S.perks.deep) * (o.phone ? 1.15 : 1) * (1 + o.own) * (big ? 2.5 : 1) * (o.calm ? CALM_PAY : 1) / 10) * 10;
  o.xp = Math.round(QT[type].xp * (1 + d.lv * 0.12) * (big ? 2 : 1));
  o.inf = poi.type === 'race' || big ? 0 : o.phone ? 8 : rnd.int(PULL[d.diff][0], PULL[d.diff][1]);
  if (type === 'circuit') { o.cash = Math.round(QT.circuit.base * o.mult / 10) * 10; o.xp = Math.round(QT.circuit.xp * (1 + o.cls)); }
  if (big) { const K = DKIND[d.key]; o.label = 'Big job'; o.title = K.bigTitle; o.text = K.bigText + ' ' + o.text; }
  if (jobRounds(o)) o.text += ' We’ll lend you a pistol, ammo and body armour.';
  return o;
}
function boardOffers(poi) {
  const stamp = S.day * 4 + Math.floor((G.clock % 1440) / 360);
  let b = G.boards[poi.id];
  if (!b || b.stamp !== stamp) {
    const open = Object.keys(QT).filter(t => QT[t].rank <= S.rank);
    let offers;
    if (poi.type === 'race') offers = [0, 1, 2].map(cls => genOffer('circuit', poi, { cls }));
    else if (poi.type === 'contact') {   // up to two from the contact's own trade, then whatever else is going
      const own = rnd.shuffle(DKIND[poiDistrict(poi).key].jobs.filter(t => open.includes(t))).slice(0, 2);
      offers = own.concat(rnd.shuffle(open.filter(t => !own.includes(t)))).slice(0, 5).map(t => genOffer(t, poi)).filter(Boolean).slice(0, 3);
      const trade = DKIND[poiDistrict(poi).key].jobs, calm = rnd.shuffle(CALM_JOBS.slice()).sort((x, y) => trade.includes(y) - trade.includes(x));   // and a fourth with no clock, of the contact's trade if it can be
      for (const t of calm) { const c = genOffer(t, poi, { calm: true }); if (c) { offers.push(c); break; } }
    } else offers = rnd.shuffle(open).slice(0, 2).map(t => genOffer(t, poi)).filter(Boolean).slice(0, 1);
    b = G.boards[poi.id] = { stamp, offers, big: null };
  }
  return b.offers;
}
// The two side jobs a contact's board shows first: the one with no clock, and one that is as unlike it as can be (another
// activity, then one that fills the pull, then the better pay). Kept with the board, so it holds while you browse.
const ACTIVITY = { courier: 'carry', haul: 'carry', fare: 'ride', getaway: 'ride', sprint: 'race', race: 'race', rounds: 'collect', boost: 'steal', smuggle: 'boat', wreck: 'fight', turf: 'fight', hit: 'fight', convoy: 'fight', heist: 'heist' };
function boardPair(poi) {
  const offers = boardOffers(poi), b = G.boards[poi.id];
  if (b.pair && b.pair.every(o => offers.includes(o))) return b.pair;
  const left = 100 - S.districts[poiDistrict(poi).id].inf, calm = offers.find(o => o.calm), act = calm && ACTIVITY[calm.type];
  const rest = offers.filter(o => o !== calm).sort((x, y) => (ACTIVITY[y.type] !== act) - (ACTIVITY[x.type] !== act) || (left > 0 && (y.inf >= left) - (x.inf >= left)) || y.cash - x.cash);
  return (b.pair = (calm ? [calm] : []).concat(rest).slice(0, 2));
}
// The big job of a contact, once pull is at 100%. It stays on offer until it is done.
function bigOffer(poi) {
  const d = poiDistrict(poi), s = S.districts[d.id];
  if (poi.type !== 'contact' || s.owned || s.big || s.inf < 100) return null;
  boardOffers(poi);
  const b = G.boards[poi.id];
  if (!b.big) for (const t of DKIND[d.key].big.concat('courier')) if ((b.big = genOffer(t, poi, { big: true }))) break;
  return b.big;
}
function takeoverOffer(d) {
  if (d.campaign) return storyOffer(d);
  return { id: _id++, type: 'takeover', src: -1, d: d.id, tier: d.lv, waves: takeoverWaves(d), label: 'Takeover', title: 'Take ' + d.name, mult: 1,
    text: 'Storm the HQ of ' + d.gang.name + ', break their crew and put down whoever is in charge. ' + d.name + ' pays you every morning after that.',
    cash: takeoverPay(d), xp: 300, inf: 0, data: { hq: d.pois.hq[0] } };
}
const takeoverPay = d => 2000 + 1500 * d.lv, takeoverWaves = d => (d.diff === 1 ? 2 : 3);
// Three parts, and no rank to reach: a rank for each district, by how far it was from home, set the order they could be
// taken in, and the user wants any order.
function takeoverState(d) {
  const s = S.districts[d.id];
  return { owned: s.owned, inf: s.inf >= 100, big: !!s.big, safe: !!S.safe[d.id], ready: !s.owned && s.inf >= 100 && !!s.big && !!S.safe[d.id] };
}
// A gang's HQ is where its takeover is fought, and nothing else. No map and no sign shows it once the district is
// yours, nor in the four story districts, where no gang is fought and the place only serves the story.
const hqHidden = p => p.type === 'hq' && (S.districts[p.d].owned || !!W.districts[p.d].campaign);

// ---- running a job ----------------------------------------------------------
// Packs set a minimum, including what you already have. A convoy van takes 44 clean pistol hits,
// and a third wave at HQ can more than double the fight. Incidental guards and chases don't count.
function jobRounds(o) {
  const pack = WEAPONS.pistol.pack;
  switch (o.type) {
    case 'hit': return pack;
    case 'heist': case 'convoy': return 2 * pack;
    case 'wreck': return (o.data.cars.length > 4 ? 4 : 3) * pack;
    case 'turf': return (o.data.n > 8 ? 3 : 2) * pack;
    case 'takeover': return (o.waves === 3 ? 4 : 2) * pack;
    default: return 0;
  }
}
// Only the job owns the loan. The checkpoint and the save keep the player's own supplies.
function lendKit(q) {
  const rounds = jobRounds(q);
  if (!rounds) return;
  q.kit = { weapon: P.weapon, ammo: Math.max(0, rounds - S.ammo.pistol), armor: 100 - P.armor };
  if (WEAPONS[P.weapon].melee || !S.ammo[P.weapon]) P.weapon = 'pistol';
}
const ownWeapon = () => P.weapon === 'pistol' && !S.weapons.pistol && !S.perks.backup && G.quest?.kit ? G.quest.kit.weapon : P.weapon;

// `card` shows the job's opening card (the panels pass it). Without it a line of text says the job is on.
function startQuest(o, card) {
  if (!o || G.quest || (o.story && !storyAvailable(o)) || (o.type === 'takeover' && W.districts[o.d].campaign)) return;
  const q = Object.assign({}, o, { stage: 0, timer: 0, timed: false, markers: [], ents: [], obj: '', hud: '', t: 0, over: false });
  G.quest = q;
  const b = G.boards[o.src];
  if (b) { b.offers = b.offers.filter(x => x.id !== o.id); if (b.big === o) b.big = null; }
  QRUN[o.type].start(q);
  q.offer = o; G.retry = null; checkpoint(q); lendKit(q);
  G.gpsT = 0; sfx('accept');
  if (card) openBrief(q); else if (q.type !== 'intro') toast((q.ev ? 'Event: ' : 'Job started: ') + q.title);   // the first day opens on its own card
}
function cleanupQuest(q) {
  P.weapon = ownWeapon();
  if (q.story) releaseStoryCars(q);
  for (const e of q.ents) {
    if (e.q === q) e.q = null;
    if (e.kind === 'vip' || e.kind === 'crew') { e.state = 'leave'; e.t = 0; pickWander(e); }
    if (e.ai && (e.ai.kind === 'racer' || e.ai.kind === 'chaser')) { e.tag = ''; if (!e.wreck && !e.gone) toTraffic(e); }
  }
  for (let i = G.pickups.length - 1; i >= 0; i--) if (G.pickups[i].q === q) G.pickups.splice(i, 1);
  q.markers = [];
}
function finishQuest(mult) {
  const q = G.quest;
  if (!q || q.over) return;
  q.over = true;
  const cash = Math.round(q.cash * (mult || 1) / 5) * 5, ds = S.districts[q.d], d = W.districts[q.d], before = ds.inf, t0 = trust(d), K = DKIND[d.key];
  cleanupQuest(q); G.quest = null; G.gps = null; if (q.type !== 'circuit') delete G.boards[q.src];
  addCash(cash); S.stats.jobs++;
  if (q.type === 'intro') introDone();
  let extra = '';
  if (q.story) storyCompleted(q);
  if (q.type === 'takeover' || q.captures) {
    claimDistrict(d);
    extra = d.name + ' is yours. +1 perk point';
    setTimeout(() => toastCalm(K.perk + ': ' + K.perkText, true), 3500);
  } else if (q.big) {
    if (!ds.big && S.perks.master) { S.bonuses++; G.bonusAt = G.time + 2; }
    ds.big = true; extra = d.campaign ? 'The contact’s big job is done' : firstName(d) + ' is in. ' + d.name + ' is there to be taken';
  } else if (!ds.owned && q.inf) {
    ds.inf = Math.min(100, ds.inf + q.inf);
    if (trust(d) > t0 && ds.inf < 100) setTimeout(() => toastCalm(firstName(d) + ' ' + K.story[trust(d)], true), 6000);
  }
  banner(q.type === 'takeover' || q.captures ? 'DISTRICT TAKEN' : q.win || (q.big ? 'BIG JOB DONE' : 'JOB DONE'), q.type === 'intro' && !cash ? 'You know your way around' : fmtCash(cash) + ' · +' + q.xp + ' rep' + (extra ? ' · ' + extra : ''), q.type === 'takeover' || q.captures ? 'sign' : 'caution');
  payout(d, before, ds.inf, q.type === 'intro' ? '' : payNext(d));
  sfx('win'); addXp(q.xp);
  checkCountyWin();
  saveGame();
}
// `final` is for a job the player walked away from: no retry is offered.
function failQuest(why, final) {
  const q = G.quest;
  if (!q || q.over) return;
  q.over = true; cleanupQuest(q); G.quest = null; G.gps = null; if (q.type !== 'circuit') delete G.boards[q.src];
  if (q.type === 'intro') { S.intro = 1; askLead(1.5); toast('First day skipped. The full guide is in the pause menu, under How to play.', true); saveGame(); return; }
  if (q.type === 'cab') { if (!P.dead) banner('SHIFT OVER', q.fares + ' fare' + (q.fares === 1 ? '' : 's') + ' · ' + fmtCash(q.earned), q.fares ? 'caution' : 'stop'); return; }
  if (!q.ev) S.stats.failed++;
  if (!final && q.offer && q.ckpt) G.retry = { o: q.offer, cp: q.ckpt, title: q.title, why: why || '', ev: !!q.ev, t: 1.5 };
  if (!P.dead) { banner(q.ev ? 'NO TIME' : 'JOB FAILED', why, 'stop'); sfx('fail'); }
}
// ---- retry: a failed job can be run again from its checkpoint -----------------------
// The checkpoint is the player (place, health, armour, ammo, car) when the job started. It is taken again
// when the job's clock starts, so a timed job restarts where the timer began. The job itself is rebuilt
// from its offer, and the streets are cleared, as they are after a night in the clinic.
function checkpoint(q) {
  const v = P.veh, own = v && v.q !== q;   // a car that belongs to the job comes back with the job, not with the player
  q.ckpt = { x: P.x, y: P.y, a: v ? v.a : P.a, hp: P.hp, armor: P.armor, weapon: ownWeapon(), ammo: Object.assign({}, S.ammo), timed: q.timed, car: own ? carRecord(v) : null, jobCar: !!v && !own };
}
function stepRetry(dt) {
  const r = G.retry;
  if (!r || P.dead || G.quest) return;
  r.t -= dt;
  if (r.t <= 0 && !UI.panel) openRetry();
}
function retryQuest() {
  const r = G.retry, cp = r && r.cp;
  if (!r) return;
  G.retry = null; clearStreets(); stopRadio(); styleBreak();
  Object.assign(P, { x: cp.x, y: cp.y, a: cp.a, hp: Math.max(cp.hp, P.maxHp * 0.5), armor: cp.armor, weapon: cp.weapon, veh: null, dead: false, flash: 0, swim: false, breath: 1, stamina: 1 });
  Object.assign(S.ammo, cp.ammo);
  G.heat.v = 0; G.heat.level = 0; G.arrest = 0;
  if (cp.car) { const v = makeVehicle(cp.car.type, cp.x, cp.y, cp.a, { color: cp.car.color, up: cp.car.up, hp: cp.car.hp, owned: true }); v.hp = Math.max(v.hp, v.maxHp * 0.5); enterVehicle(v); }
  else if (cp.jobCar) { P.x += Math.cos(cp.a + Math.PI / 2) * 46; P.y += Math.sin(cp.a + Math.PI / 2) * 46; }
  G.cam.x = P.x; G.cam.y = P.y;
  startQuest(r.o);
  prewarm();
}
function questEvent(ev, a) { const q = G.quest; if (q && !q.over && QRUN[q.type].event) QRUN[q.type].event(q, ev, a); }
function stepQuest(dt) {
  const q = G.quest;
  if (!q) return;
  q.t += dt;
  if (q.timed && !q.ckpt.timed) checkpoint(q);
  if (q.timed) { q.timer -= dt; if (q.timer <= 0) { failQuest('Out of time.'); return; } }
  QRUN[q.type].update(q, dt);
}
// With no clock, a job you step out of waits for you: the marker goes back to the car, and back to the goal
// (`goal`, `obj`, or whatever the caller sets) when you are in it again. True while you are out.
function calmAway(q, back, goal, obj) {
  const out = P.veh !== q.car;
  if (out !== !!q.out) { q.out = out; G.gpsT = 0; if (!out && goal) { q.markers = [goal]; q.obj = obj; } }
  if (out) { q.markers = [mk(0, 0, 'pickup', 40, q.car)]; q.obj = back; q.hud = ''; return true; }
  return false;
}
// Out of the car a job needs, the marker (and with it the route) goes back to that car, and what it was comes back when you
// are in again. Called every frame, before the job goes on.
function backToCar(q, out) {
  if (out && q.car && !q.car.wreck && !q.car.gone) { if (!q.back) { q.back = q.markers; G.gpsT = 0; } q.markers = [mk(0, 0, 'pickup', 40, q.car)]; }
  else if (!out && q.back) { q.markers = q.back; q.back = null; G.gpsT = 0; }
}
// The same with a limit: `awayT` is how long you still have, for the card (12-mission.js).
const awayCheck = (q, dt, limit, why) => {
  const out = P.veh !== q.car;
  backToCar(q, out);
  if (out) { q.away = (q.away || 0) + dt; q.awayT = Math.max(0, limit - q.away); q.hud = 'Get back in: ' + Math.ceil(limit - q.away) + ' s'; if (q.away > limit) failQuest(why); return true; }
  q.away = 0; q.hud = ''; return false;
};
// Several things to collect in any order: one is suggested, and the rest are drawn faintly. It stays the one until it is
// taken or another is a good deal nearer, so the route does not flip between two.
function suggest(q) {
  let best = null, bd = Infinity;
  for (const m of q.markers) { const d = dist(P.x, P.y, m.x, m.y); if (d < bd) { bd = d; best = m; } }
  const was = q.pickAt && q.markers.find(m => m.x === q.pickAt.x && m.y === q.pickAt.y);
  if (was && dist(P.x, P.y, was.x, was.y) * 0.6 < bd) best = was;
  if (best !== was) G.gpsT = 0;
  q.pickAt = best && { x: best.x, y: best.y };
  for (const m of q.markers) m.dim = m !== best;
}
// A knock to a load: said over the car at once, not only in the figure on the card.
function loadHit(q, what) {
  if (G.time - (q.hitT ?? -9) > 0.5) { floater(P.x, P.y - 34, what + ' ' + Math.max(0, Math.ceil(q.cargo)) + '%', '#ff9d8a', 17); rumble(0.3, 0.25, 140); }
  q.hitT = G.time;
}
function spawnChasers(q, n, tier) {
  const cands = nodesInRing(P.x, P.y, G.viewR + 150, G.viewR + 800);
  for (let i = 0; i < n && cands.length; i++) {
    const nd = rnd.pick(cands), v = makeVehicle(rnd.pick(tier >= 5 ? ['muscle', 'sports', 'suv'] : ['sedan', 'suv', 'muscle']), nd.x + rnd.range(-20, 20), nd.y + rnd.range(-20, 20), Math.atan2(P.y - nd.y, P.x - nd.x), { color: '#26262b' });
    startChaser(v, q); q.ents.push(v);
  }
}
// Shared by the street race and the circuit: grid, countdown, places.
function raceGrid(q, pts, loop, cars, skill, n) {
  const dx = pts[1].x - pts[0].x, dy = pts[1].y - pts[0].y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, names = rnd.shuffle(NM.first.slice());
  q.rivals = [];
  for (let i = 0; i < n; i++) {
    const v = makeVehicle(cars[i % cars.length], pts[0].x + ux * (70 + i * 62) - uy * (i % 2 ? 22 : -22), pts[0].y + uy * (70 + i * 62) + ux * (i % 2 ? 22 : -22), Math.atan2(uy, ux), { q, tag: names[i], vip: true });
    startRacer(v, pts, loop, skill + rnd.range(-0.03, 0.04)); q.rivals.push(v); q.ents.push(v);
  }
  q.pp = 0; q.place = 1; q.count = 0;
}
function racePlace(q, mine, total) {
  let place = 1;
  for (const v of q.rivals) { if (!v.ai || v.ai.kind !== 'racer') continue; const pr = v.ai.prog / total; if (pr > mine) place++; v.ai.band = clamp(1 + (mine - pr) * 2.2, 0.9, 1.1); }
  q.place = place;
  return place;
}

// What to do about the police, for the line under a job's goal while they are after you (a hot parcel, the first day).
function fleeHud() {
  const h = G.heat, v = P.veh;
  return h.seen ? 'They can see you. ' + (v ? 'Speed up and turn a corner' : 'Get in a car and get away')
    : h.out ? 'You are out of the ring. Stay out of sight until your heat ' + (h.level > 1 ? 'lights go out' : 'light goes out')
    : v ? 'Drive out of the dashed ring, clear of the wedges' : 'They are on their way. Get in your car and drive out of the dashed ring';
}
// A hot parcel is not delivered with the police behind it: while they are after you there is no marker, no route and
// no clock. The clock starts when you have lost them, with the time it takes from there, and waits if they come back.
// True while they are after you.
function hotParcel(q) {
  const b = q.data.b, on = G.heat.level > 0;
  if (on !== q.hunted) {
    if (on && q.hunted === false) toast('The police are after you again. Lose them first: the clock waits.');
    q.hunted = on; q.timed = !on; G.gpsT = 0;
    if (on) { q.markers = []; q.obj = 'Lose the police'; }
    else { q.timer = Math.max(q.timer, Math.round((roadDist(P.x, P.y, b.x, b.y) / 225 + 24) * CLOCK)); q.markers = [mk(b.x, b.y, 'goal')]; q.obj = 'Now deliver to ' + dn(b.d); }
  }
  q.hud = on ? fleeHud() : '';
  return on;
}

const QRUN = {
  courier: {
    start(q) { const D = q.data; q.markers = [mk(D.a.x, D.a.y, 'pickup')]; q.obj = 'Pick up the goods in ' + dn(D.a.d); },
    update(q) {
      const D = q.data;
      if (q.stage === 0) {
        if (!reach(q.markers[0])) return;
        q.stage = 1;
        if (D.variant === 'hot') { checkpoint(q); q.ckpt.timed = q.ckpt.hot = true; addHeat(2, 2); toast('That parcel is hot. Lose the police first.'); hotParcel(q); return; }   // a retry starts here, not where you lost them
        if (!q.calm) { q.timer = D.time; q.timed = true; } q.markers = [mk(D.b.x, D.b.y, 'goal')]; q.obj = 'Deliver to ' + dn(D.b.d); G.gpsT = 0;
        if (D.variant === 'fragile') q.cargo = 100;
      } else {
        if (D.variant === 'fragile') q.hud = 'Cargo ' + Math.ceil(q.cargo) + '%';
        if (D.variant === 'hot' && hotParcel(q)) return;
        if (reach(q.markers[0])) finishQuest(D.variant === 'fragile' ? 0.5 + q.cargo / 200 : 1);
      }
    },
    event(q, ev, a) { if (q.stage === 1 && q.data.variant === 'fragile' && (ev === 'impact' || ev === 'hurt')) { q.cargo -= a * (ev === 'impact' ? 1.7 : 1); loadHit(q, 'Cargo'); if (q.cargo <= 0) failQuest('The cargo is in pieces.'); } },
  },
  sprint: {
    start(q) { q.cp = 0; const p = q.data.pts[0]; q.markers = [mk(p.x, p.y, 'goal', 78)]; q.obj = 'Drive through the start flag'; },
    update(q) {
      const pts = q.data.pts, m = q.markers[0];
      if (!P.veh) { q.hud = 'You need a car'; return; }
      q.hud = '';
      if (dist(P.x, P.y, m.x, m.y) > m.r) return;
      q.cp++; sfx('pick'); G.gpsT = 0;
      if (q.cp === 1) { q.timer = q.data.time; q.timed = true; }
      if (q.cp >= pts.length) { finishQuest(1 + clamp(q.timer / q.data.time, 0, 0.4)); return; }
      q.markers = [mk(pts[q.cp].x, pts[q.cp].y, 'goal', 78)]; q.obj = 'Checkpoint ' + q.cp + ' of ' + (pts.length - 1);
    },
  },
  fare: {
    start(q) { const D = q.data; q.vip = makePed('vip', D.a.x, D.a.y, { state: 'wait', q }); q.ents.push(q.vip); q.markers = [mk(D.a.rx, D.a.ry, 'pickup', 64)]; q.obj = 'Pick up ' + D.who + ' in ' + dn(D.a.d) + ' (bring a car)'; },
    update(q, dt) {
      const D = q.data;
      if (q.stage === 0) {
        if (P.veh && !P.veh.t.bike && !P.veh.t.boat && dist(P.x, P.y, q.vip.x, q.vip.y) < 95 && Math.abs(P.veh.speed) < 30) { q.vip.state = 'toCar'; q.vip.car = q.car = P.veh; q.stage = 1; q.obj = 'Wait for ' + D.who + ' to get in'; q.markers = []; }
        else if (P.veh && P.veh.t.bike && dist(P.x, P.y, q.vip.x, q.vip.y) < 95) q.hud = 'Not on a bike'; else q.hud = '';
      } else if (q.stage === 1) {
        if (q.vip.boarded) { q.stage = 2; if (!q.calm) { q.timer = D.time; q.timed = true; } q.dmg = 0; q.markers = [mk(D.b.rx, D.b.ry, 'goal', 64)]; q.obj = 'Drive ' + D.who + ' to ' + dn(D.b.d); G.gpsT = 0; }
      } else {
        if (q.calm ? calmAway(q, 'Get back in. ' + D.who + ' is waiting', mk(D.b.rx, D.b.ry, 'goal', 64), 'Drive ' + D.who + ' to ' + dn(D.b.d)) : awayCheck(q, dt, 9, D.who + ' found another ride.')) return;
        if (q.dmg > 0) q.hud = 'Tip at risk';
        if (reach(q.markers[0], true)) { const s = sidePos(q.car, 1), p = makePed('vip', s.x, s.y, { state: 'leave' }); pickWander(p); finishQuest(1 + 0.4 * clamp(1 - q.dmg / 45, 0, 1)); }
      }
    },
    event(q, ev, a) {
      if (ev === 'impact' && q.stage === 2) q.dmg += a;
      if (ev === 'kill' && a === q.vip) failQuest(q.data.who + ' is dead.');
      if (ev === 'vdead' && a === q.car) failQuest('Your ride is scrap.');
    },
  },
  rounds: {
    start(q) { q.markers = q.data.stops.map(f => mk(f.x, f.y, 'pickup')); q.timer = q.data.time; q.timed = true; this.label(q); },
    label(q) { q.obj = 'Collect the envelopes: ' + q.markers.length + ' left'; },
    update(q) {
      for (let i = q.markers.length - 1; i >= 0; i--) {
        const m = q.markers[i];
        if (!reach(m)) continue;
        q.markers.splice(i, 1); sfx('cash'); floater(m.x, m.y - 20, 'Envelope', '#ffe08a', 17); G.gpsT = 0;
        if (q.data.resist && rnd.chance(0.4)) { const g = spawnGang(2, m.x, m.y, q.d, q, q.tier, { hostile: true }); q.ents.push(...g); toast('They are not paying quietly.'); }
      }
      if (!q.markers.length) finishQuest(1); else { this.label(q); suggest(q); }
    },
  },
  haul: {
    start(q) { const D = q.data; q.car = makeVehicle(D.vtype, D.a.rx, D.a.ry, D.a.nx ? Math.PI / 2 : 0, Object.assign({ q, parked: true, owned: true }, D.color ? { color: D.color } : null)); q.ents.push(q.car); q.markers = [mk(0, 0, 'pickup', 40, q.car)]; q.obj = 'Get in the ' + q.car.t.name; q.cargo = 100; },
    update(q, dt) {
      const D = q.data, inCar = P.veh === q.car;
      if (q.stage === 0) { if (!inCar) return; q.stage = 1; if (!q.calm) { q.timer = D.time; q.timed = true; } q.len0 = dist(P.x, P.y, D.b.rx, D.b.ry); G.gpsT = 0; }
      if (q.calm ? calmAway(q, 'Get back in the ' + q.car.t.name) : awayCheck(q, dt, 14, 'You left the load by the road.')) { q.markers = [mk(0, 0, 'pickup', 40, q.car)]; return; }
      q.markers = [mk(D.b.rx, D.b.ry, 'goal', 70)]; q.obj = 'Deliver the ' + q.car.t.name + ' to ' + dn(D.d); q.hud = (q.calm ? 'Car ' : 'Load ') + Math.ceil(q.cargo) + '%';
      if (D.chase && !q.jumped && dist(P.x, P.y, D.b.rx, D.b.ry) < q.len0 * 0.6) { q.jumped = true; spawnChasers(q, D.chase, q.tier); toast('Company. They want the load.'); }
      if (reach(q.markers[0], true)) { const v = q.car; exitVehicle(); v.q = null; finishQuest(0.5 + q.cargo / 200); }
    },
    event(q, ev, a) {
      if (ev === 'vdead' && a === q.car) failQuest('The load is burning by the road.');
      if (ev === 'impact' && q.stage === 1) { q.cargo -= a * 0.9; loadHit(q, q.calm ? 'Car' : 'Load'); if (q.cargo <= 0) { if (q.calm) q.cargo = 0; else failQuest('There is nothing left to deliver.'); } }   // a car delivered in pieces still pays half
    },
  },
  race: {
    start(q) { const D = q.data; raceGrid(q, D.pts, false, D.cars, D.skill, 3); q.cp = 1; q.markers = [mk(D.pts[0].x, D.pts[0].y, 'goal', 80)]; q.obj = 'Bring a car to the start line'; },
    update(q, dt) {
      const D = q.data, pts = D.pts, cps = D.cps;
      if (q.stage === 0) { if (!reach(q.markers[0], true) || P.veh.t.boat) return; q.stage = 1; q.count = 3.2; q.car = P.veh; q.markers = [mk(cps[1].x, cps[1].y, 'goal', 85)]; G.gpsT = 0; sfx('heat'); }
      if (q.stage === 1) { q.count -= dt; q.obj = 'Ready'; q.hud = q.count > 0.2 ? String(Math.ceil(q.count - 0.2)) : 'GO'; if (q.count <= 0) { q.stage = 2; for (const v of q.rivals) if (v.ai) v.ai.go = true; banner('GO', '', 'sign'); sfx('accept'); } return; }
      if (P.veh) q.car = P.veh;
      backToCar(q, !P.veh);
      if (!P.veh) { q.away = (q.away || 0) + dt; q.awayT = Math.max(0, 12 - q.away); q.hud = 'Get back in a car: ' + Math.ceil(12 - q.away) + ' s'; if (q.away > 12) failQuest('You walked off the race.'); return; }
      q.away = 0;
      while (q.pp < pts.length - 1 && dist(P.x, P.y, pts[q.pp + 1].x, pts[q.pp + 1].y) < Math.max(140, dist(P.x, P.y, pts[q.pp].x, pts[q.pp].y))) q.pp++;
      const place = racePlace(q, q.pp / pts.length, pts.length), m = q.markers[0];
      q.obj = 'Checkpoint ' + q.cp + ' of ' + (cps.length - 1); q.hud = ordinal(place) + ' of 4';
      if (dist(P.x, P.y, m.x, m.y) < m.r) {
        q.cp++; sfx('pick'); G.gpsT = 0;
        if (q.cp >= cps.length) { const done = q.rivals.filter(v => v.ai && v.ai.done).length + 1; talkRace(q, done < 4 ? done : 0); if (done >= 4) failQuest('Last place pays nothing.'); else { q.win = ordinal(done).toUpperCase() + ' PLACE'; if (done === 1) S.stats.wins++; finishQuest([1.6, 1, 0.5][done - 1]); } return; }
        q.markers = [mk(cps[q.cp].x, cps[q.cp].y, 'goal', 85)];
      }
      if (q.rivals.every(v => !v.ai || v.ai.done || v.wreck || v.gone) && q.rivals.filter(v => v.ai && v.ai.done).length >= 3) failQuest('They are already at the bar.');
    },
  },
  circuit: {
    start(q) { const tr = W.tracks[q.data.track]; q.pts = tr.pts.slice(0, -1); raceGrid(q, q.pts, true, q.data.cars, q.data.skill, 4); q.markers = [mk(q.pts[0].x, q.pts[0].y, 'goal', 90)]; q.obj = 'Line up on the grid'; q.done = 0; },
    update(q, dt) {
      const pts = q.pts, n = pts.length, L = q.data.laps, total = n * L;
      if (q.stage === 0) { if (!reach(q.markers[0], true)) return; q.stage = 1; q.count = 3.2; q.car = P.veh; q.markers = []; sfx('heat'); }
      if (q.stage === 1) { q.count -= dt; q.obj = 'Ready'; q.hud = q.count > 0.2 ? String(Math.ceil(q.count - 0.2)) : 'GO'; if (q.count <= 0) { q.stage = 2; q.pp = 0; for (const v of q.rivals) if (v.ai) v.ai.go = true; banner('GO', '', 'sign'); sfx('accept'); } return; }
      if (P.veh) q.car = P.veh;
      backToCar(q, !P.veh);
      if (!P.veh) { q.away = (q.away || 0) + dt; q.awayT = Math.max(0, 10 - q.away); q.hud = 'Get back in a car: ' + Math.ceil(10 - q.away) + ' s'; if (q.away > 10) failQuest('You walked off the track.'); return; }
      q.away = 0;
      if (dist(P.x, P.y, pts[(q.pp + 1) % n].x, pts[(q.pp + 1) % n].y) < 135) { q.pp++; if (q.pp % n === 0 && q.pp < total) { sfx('pick'); floater(P.x, P.y - 40, 'Lap ' + (q.pp / n + 1), '#ffe08a', 18); } }
      for (const v of q.rivals) if (v.ai && v.ai.kind === 'racer' && !v.ai.done && v.ai.prog >= total) { v.ai.done = true; q.done++; }
      const place = racePlace(q, q.pp / total, total), nx = pts[(q.pp + 1) % n];
      q.markers = [mk(nx.x, nx.y, 'goal', 60)]; q.markers[0].dim = true;
      q.obj = 'Lap ' + Math.min(L, Math.floor(q.pp / n) + 1) + ' of ' + L; q.hud = ordinal(place) + ' of 5';
      if (q.pp >= total) { const pl = q.done + 1; talkRace(q, pl > 3 ? 0 : pl); if (pl > 3) failQuest(ordinal(pl) + '. Only the top three get paid.'); else { q.win = ordinal(pl).toUpperCase() + ' PLACE'; if (pl === 1) S.stats.wins++; finishQuest([1, 0.5, 0.25][pl - 1]); } return; }
      if (q.done >= 4) failQuest('They have all gone home.');
    },
  },
  boost: {
    start(q) {
      const D = q.data;
      q.car = makeVehicle(D.vtype, D.x, D.y, D.a, { q, parked: true, color: D.color }); q.ents.push(q.car);
      if (D.guards) q.ents.push(...spawnGang(D.guards, D.x, D.y, D.d, q, q.tier));
      q.markers = [mk(D.x, D.y, 'pickup', 40, q.car)]; q.obj = 'Steal the ' + COLOR_NAME[D.color] + ' ' + q.car.t.name + ' in ' + dn(D.d);
    },
    update(q) {
      const D = q.data, inCar = P.veh === q.car;
      if (q.stage === 0) { if (inCar) { q.stage = 1; G.gpsT = 0; if (rnd.chance(0.6)) { addHeat(1.2); toast('Car alarm. Somebody called it in.'); } } return; }
      if (inCar) { q.markers = [mk(D.chop.rx, D.chop.ry, 'goal', 58)]; q.obj = 'Deliver it to ' + D.chop.name; q.hud = 'Condition ' + Math.ceil(q.car.hp / q.car.maxHp * 100) + '%'; }
      else { q.markers = [mk(0, 0, 'pickup', 40, q.car)]; q.obj = 'Get back in the ' + q.car.t.name; }
      if (inCar && reach(q.markers[0], true)) { const k = 0.45 + 0.55 * q.car.hp / q.car.maxHp, v = q.car; exitVehicle(); v.gone = true; finishQuest(k); }
    },
    event(q, ev, a) { if (ev === 'vdead' && a === q.car) failQuest('The car is scrap.'); },
  },
  smuggle: {
    start(q) {
      const D = q.data;
      if (!D.a.v) { D.a.v = makeVehicle('speedboat', D.a.x, D.a.y, D.a.a, { parked: true, moor: D.a.id }); }
      q.markers = [mk(D.a.x, D.a.y, 'pickup', 60)]; q.obj = 'Take a boat from the pier'; q.left = D.crates.length;
    },
    update(q) {
      const D = q.data, boat = P.veh && P.veh.t.boat ? P.veh : null, lost = q.stage > 0 && !boat && q.car && !q.car.wreck && !q.car.gone;
      if (boat && q.stage) q.car = boat;
      if (q.stage === 0) {
        if (!boat) return;
        q.stage = 1; q.car = boat; q.timer = D.time; q.timed = true;
        for (const c of D.crates) G.pickups.push({ k: 'crate', x: c.x, y: c.y, life: 1e9, q, boat: true });
        G.gpsT = 0;
      }
      if (q.stage === 1) { q.markers = lost ? [mk(0, 0, 'pickup', 40, q.car)] : G.pickups.filter(p => p.q === q).map(p => mk(p.x, p.y, 'pickup', 46)); if (!lost) suggest(q); q.obj = 'Fish out the crates: ' + q.left + ' left'; q.hud = boat ? '' : 'You need a boat'; return; }
      q.markers = [lost ? mk(0, 0, 'pickup', 40, q.car) : mk(D.b.x, D.b.y, 'goal', 90)]; q.obj = 'Land the crates at the pier'; q.hud = boat ? '' : 'You need a boat';
      if (boat && dist(P.x, P.y, D.b.x, D.b.y) < 90 && Math.abs(boat.speed) < 120) finishQuest(1);
    },
    event(q, ev, a) {
      if (ev === 'pickup' && a.q === q) { q.left--; if (q.data.hot && q.left === q.data.crates.length - 1) { addHeat(2, 2); toast('Harbour patrol saw that.'); } if (q.left <= 0) { q.stage = 2; G.gpsT = 0; } }
      if (ev === 'vdead' && q.stage >= 1 && a === P.veh) failQuest('The crates went down with the boat.');
    },
  },
  wreck: {
    start(q) {
      const D = q.data, col = W.districts[D.d].gang.color;
      q.cars = D.cars.map(c => makeVehicle(c.type, c.x, c.y, c.a, { q, parked: true, color: col }));
      q.ents.push(...q.cars);
      if (D.guards) q.ents.push(...spawnGang(D.guards, D.cars[0].x, D.cars[0].y, D.d, q, q.tier));
      q.markers = q.cars.map(v => mk(v.x, v.y, 'target', 40, v)); q.timer = D.time; q.timed = true; q.obj = 'Wreck their rides in ' + dn(D.d) + ': ' + q.cars.length + ' left';
    },
    update() {},
    event(q, ev, a) {
      if (ev !== 'vdead') return;
      const i = q.markers.findIndex(m => m.e === a);
      if (i < 0) return;
      q.markers.splice(i, 1); G.gpsT = 0;
      if (!q.markers.length) finishQuest(1); else q.obj = 'Wreck their rides in ' + dn(q.data.d) + ': ' + q.markers.length + ' left';
    },
  },
  turf: {
    start(q) { const D = q.data; q.gang = spawnGang(D.n, D.x, D.y, D.d, q, q.tier); q.ents.push(...q.gang); q.markers = [mk(D.x, D.y, 'target', 70)]; q.obj = 'Clear out ' + W.districts[D.d].gang.name + ' in ' + dn(D.d); },
    update(q) {
      const alive = q.gang.filter(p => !p.dead && !p.gone), D = q.data;
      if (!alive.length) { finishQuest(1); return; }
      q.left = alive.length; q.close = dist(P.x, P.y, D.x, D.y) < 560;
      if (q.close) { q.markers = alive.map(p => mk(p.x, p.y, 'target', 20, p)); q.obj = 'Clear them out: ' + alive.length + ' left'; }
      else q.markers = [mk(D.x, D.y, 'target', 70)];
    },
  },
  hit: {
    start(q) {
      const D = q.data;
      if (D.mobile) {
        const ne = nearestEdge(D.rx, D.ry, 600, true), fwd = rnd.chance(0.5), pt = edgeAt(ne.e, ne.s);
        q.car = makeVehicle(rnd.pick(['sedan', 'sports', 'suv']), pt.x, pt.y, Math.atan2(pt.ty, pt.tx) + (fwd ? 0 : Math.PI), { q, vip: true, color: '#2f3640' });
        startTraffic(q.car, ne.e, fwd, 0, ne.s); q.car.ai.cruise = 1.25; q.ents.push(q.car);
        q.markers = [mk(pt.x, pt.y, 'target', 40, q.car)];
      } else {
        q.target = makePed('target', D.x, D.y, { q, state: 'guard', aggro: 150, hp: 110 + Math.min(q.tier, 6) * 22 }); q.ents.push(q.target);
        q.ents.push(...spawnGang(D.guards, D.x, D.y, D.d, q, q.tier));
        q.markers = [mk(D.x, D.y, 'target', 30, q.target)];
      }
      q.obj = 'Take down ' + D.name + ' in ' + dn(D.d);
    },
    update(q) { if (q.car && !q.target && q.car.ai && q.car.hp < q.car.maxHp) q.car.ai.panic = 5; },
    event(q, ev, a) {
      if (ev === 'kill' && a === q.target) finishQuest(1);
      else if (ev === 'vdead' && a === q.car && !q.target) finishQuest(1);
      else if (ev === 'enter' && a === q.car && !q.target) {
        const s = sidePos(a, -1); q.target = makePed('target', s.x, s.y, { q, hostile: true, state: 'flee', fleeT: 2, fx: P.x, fy: P.y, hp: 90 });
        q.ents.push(q.target); q.markers = [mk(s.x, s.y, 'target', 30, q.target)]; q.obj = q.data.name + ' is running. Finish it.';
      }
    },
  },
  convoy: {
    start(q) {
      const D = q.data, p0 = D.pts[0], p1 = D.pts[1], a = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      q.van = makeVehicle('van', p0.x, p0.y, a, { q, vip: true, color: '#2a2d38', hp: 520, tag: 'The take', tagCol: '#ffd84a' }); q.van.maxHp = 520;
      startRacer(q.van, D.pts, false, 0.78); q.ents.push(q.van); q.escorts = [];
      for (let i = 0; i < D.escorts; i++) { const v = makeVehicle(rnd.pick(['suv', 'sedan', 'muscle']), p0.x - Math.cos(a) * (70 + i * 64), p0.y - Math.sin(a) * (70 + i * 64), a, { color: '#26262b' }); startChaser(v, q); v.ai.guard = q.van; q.escorts.push(v); q.ents.push(v); }
      q.markers = [mk(p0.x, p0.y, 'target', 40, q.van)]; q.obj = 'Stop the armoured van';
    },
    update(q) {
      const van = q.van, d = dist(P.x, P.y, van.x, van.y);
      if (q.stage === 0) {
        if (!van.ai.go && (d < 1500 || q.t > 70)) van.ai.go = true;
        if (d < 300 && !q.hot) { q.hot = true; for (const v of q.escorts) if (v.ai) v.ai.angry = true; toast('The escort has seen you.'); }
        if (van.ai.done) failQuest('The convoy got through.');
        q.hud = 'Van ' + Math.max(0, Math.ceil(van.hp / van.maxHp * 100)) + '%';
      } else { q.hud = ''; if (!G.pickups.some(p => p.q === q)) failQuest('The bag is gone.'); }
    },
    event(q, ev, a) {
      if (ev === 'vdead' && a === q.van && q.stage === 0) { q.stage = 1; const p = { k: 'bag', x: a.x + rnd.range(-30, 30), y: a.y + rnd.range(-30, 30), life: 150, q }; G.pickups.push(p); q.markers = [mk(p.x, p.y, 'pickup', 40)]; q.obj = 'Grab the bag'; addHeat(2, 2); for (const v of q.escorts) if (v.ai) v.ai.angry = true; }
      if (ev === 'impact' && !q.hot && dist(P.x, P.y, q.van.x, q.van.y) < 200) q.hot = true;
      if (ev === 'pickup' && a.q === q) finishQuest(1);
    },
  },
  getaway: {
    start(q) { const D = q.data; q.markers = [mk(D.a.rx, D.a.ry, 'goal', 64)]; q.obj = 'Bring a car to ' + D.place + ' in ' + dn(D.a.d); },
    update(q, dt) {
      const D = q.data;
      if (q.stage === 0) {
        if (!reach(q.markers[0], true)) return;
        if (P.veh.t.bike || P.veh.t.boat) { q.hud = 'Three people will not fit on that'; return; }
        q.car = P.veh; q.stage = 1; q.markers = []; q.obj = 'Keep the engine running'; sfx('heat');
        q.crew = [0, 1].map(i => makePed('crew', D.a.x - D.a.nx * 6 + i * 12 * D.a.ny, D.a.y - D.a.ny * 6 + i * 12 * D.a.nx, { state: 'toCar', car: q.car, q }));
        q.ents.push(...q.crew);
        return;
      }
      if (awayCheck(q, dt, 10, 'The crew scattered without you.')) return;
      if (q.stage === 1) { if (q.crew.every(c => c.boarded)) { q.stage = 2; addHeat(3, 3); q.obj = 'Lose the police'; } }
      else if (q.stage === 2) { if (G.heat.v <= 0) { q.stage = 3; q.markers = [mk(D.b.rx, D.b.ry, 'goal', 64)]; q.obj = 'Drop the crew at the hideout in ' + dn(D.b.d); G.gpsT = 0; } }
      else if (reach(q.markers[0], true)) finishQuest(1);
    },
    event(q, ev, a) {
      if (ev === 'vdead' && a === q.car) failQuest('The getaway car is scrap.');
      if (ev === 'kill' && q.crew && q.crew.includes(a)) failQuest('You lost one of the crew.');
    },
  },
  heist: {
    start(q) { const D = q.data; q.markers = [mk(D.a.x, D.a.y, 'goal', 46)]; q.obj = 'Walk into ' + D.place; q.prog = 0; },
    update(q, dt) {
      const D = q.data, d = dist(P.x, P.y, D.a.x, D.a.y);
      if (q.stage === 0) { if (P.veh || d > 46) { q.hud = P.veh && d < 120 ? 'On foot' : ''; return; } q.stage = 1; addHeat(3, 3); sfx('heat'); toast('Alarm. Hold the room until the vault opens.'); q.markers = [mk(D.a.x, D.a.y, 'goal', 90)]; }
      if (q.stage === 1) {
        if (d < 90 && !P.veh) q.prog += dt / 26;
        if (G.heat.v < 2.6) addHeat(0.4, 3);
        q.obj = 'Hold the room'; q.hud = 'Vault ' + Math.floor(q.prog * 100) + '%' + (d < 90 && !P.veh ? '' : ' · get back inside');
        if (q.prog >= 1) { q.stage = 2; q.markers = []; sfx('cash'); floater(P.x, P.y - 24, 'Vault open', '#ffe08a', 18); addHeat(1, 4); q.hud = ''; }
        return;
      }
      if (q.stage === 2) { q.obj = 'Lose the police'; if (G.heat.v <= 0) { q.stage = 3; q.markers = [mk(D.b.x, D.b.y, 'goal', 50)]; G.gpsT = 0; } return; }
      q.obj = 'Bring the money to the drop in ' + dn(D.b.d);
      if (reach(q.markers[0])) { S.stats.heists++; finishQuest(1); }
    },
  },
  cab: {
    start(q) { q.car = P.veh; q.fares = 0; q.earned = 0; this.next(q); },
    next(q) {
      const a = pickFront({ near: P, min: 350, max: 1300 });
      q.a = a; q.vip = makePed('vip', a.x, a.y, { state: 'wait', q, shirt: rnd.pick(SHIRT), hat: null }); q.ents.push(q.vip);
      q.stage = 0; q.timed = true; q.timer = (40 + dist(P.x, P.y, a.x, a.y) / 120) * CLOCK; q.markers = [mk(a.rx, a.ry, 'pickup', 64)]; q.obj = 'Fare waiting in ' + dn(a.d); G.gpsT = 0;
    },
    update(q, dt) {
      if (awayCheck(q, dt, 8, '')) return;
      q.hud = 'Fares ' + q.fares + ' · ' + fmtCash(q.earned);
      if (q.stage === 0) { if (dist(P.x, P.y, q.vip.x, q.vip.y) < 95 && Math.abs(q.car.speed) < 30) { q.vip.state = 'toCar'; q.vip.car = q.car; q.stage = 1; q.markers = []; q.obj = 'Wait for the fare'; q.timed = false; } }
      else if (q.stage === 1) {
        if (!q.vip.boarded) return;
        const b = pickFront({ near: q.a, min: 1400, max: 3600 }), rd = roadDist(q.a.rx, q.a.ry, b.rx, b.ry);
        q.b = b; q.pay = Math.round((60 + rd * 0.045) * (1 + Math.min(q.fares, 8) * 0.1) / 5) * 5; q.stage = 2; q.timed = true; q.timer = (rd / 190 + 20) * CLOCK; q.markers = [mk(b.rx, b.ry, 'goal', 64)]; q.obj = 'Fare to ' + dn(b.d) + ' · ' + fmtCash(q.pay); G.gpsT = 0;
      } else if (reach(q.markers[0], true)) {
        const s = sidePos(q.car, 1), p = makePed('vip', s.x, s.y, { state: 'leave' }); pickWander(p);
        q.fares++; q.earned += q.pay; addCash(q.pay); addXp(8); S.stats.fares++; sfx('cash'); floater(P.x, P.y - 30, '+' + fmtCash(q.pay), '#8ff0a8', 18);
        this.next(q);
      }
    },
    event(q, ev, a) { if (ev === 'vdead' && a === q.car) failQuest(''); if (ev === 'kill' && a === q.vip) failQuest(''); },
  },
  takeover: {
    start(q) { const h = q.data.hq; q.markers = [mk(h.x, h.y, 'target', 70)]; q.obj = 'Storm the HQ of ' + W.districts[q.d].gang.name; q.wave = 0; q.gang = []; },
    update(q) {
      const h = q.data.hq, lv = Math.min(5, Math.ceil(q.tier / 2));
      if (q.wave === 0) { if (dist(P.x, P.y, h.x, h.y) > 300) return; q.wave = 1; q.gang = spawnGang(5 + lv, h.x, h.y, q.d, q, lv, { hostile: true }); q.ents.push(...q.gang); toast('They know you are here.'); }
      const alive = q.gang.filter(p => !p.dead && !p.gone);
      if (!alive.length) {
        q.wave++;
        if (q.wave === 2 && q.waves > 2) { const a = rnd() * TAU, s = freeSpotNear(h.x + Math.cos(a) * 320, h.y + Math.sin(a) * 320, 80); q.gang = spawnGang(4 + lv, s.x, s.y, q.d, q, lv + 1, { hostile: true }); q.ents.push(...q.gang); toast('Reinforcements.'); if (q.tier >= 4) spawnChasers(q, 1 + (q.tier >= 7 ? 1 : 0), q.tier); }
        else if (!q.boss) {
          const s = freeSpotNear(h.x, h.y, 60);
          q.boss = makePed('target', s.x, s.y, { q, hostile: true, state: 'guard', boss: true, hp: 260 + 70 * lv, weapon: lv >= 2 ? 'smg' : 'shotgun', shirt: W.districts[q.d].gang.color, hat: '#e8c860', pref: 130, rateK: 1.5 });
          q.gang = [q.boss, ...spawnGang(2, s.x, s.y, q.d, q, lv + 1, { hostile: true })]; q.ents.push(...q.gang); toast('The boss came out to settle it.');
        } else { finishQuest(1); return; }
        return;
      }
      q.markers = alive.map(p => mk(p.x, p.y, 'target', 20, p));
      q.left = alive.length; q.bossUp = !!q.boss && !q.boss.dead && !q.boss.gone;
      q.obj = (q.bossUp ? 'Finish the boss' : q.boss ? 'Clear the last guards' : 'Wave ' + q.wave + ' of ' + q.waves) + ': ' + alive.length + ' left';
    },
  },
};
// ---- landmark events ------------------------------------------------------------
// The courses and medal times are built with the world (genEvents). A run ends in recordEvent().
function startEvent(ev, card) {
  if (G.quest) return;
  startQuest({ id: _id++, type: ev.kind === 'derby' ? 'derby' : 'trial', src: -1, d: W.starter, tier: 0, label: 'Landmark event', title: ev.title, mult: 1, cash: 0, xp: 0, inf: 0, ev, noGps: true, data: {} }, card);
}
function finishEvent(q) {
  if (q.over) return;
  q.over = true; cleanupQuest(q); G.quest = null; G.gps = null;
  recordEvent(q.ev, q.clock);
}
// The medal a run can still reach, for the HUD.
const medalAim = (ev, secs) => { const m = medalFor(ev, secs); return m ? MEDALS[m].name.toLowerCase() + ' ' + fmtLap(ev.par[m - 1]) : 'no medal'; };
// Holds the player on the line while the lights count down. True until GO.
function eventCount(q, dt, aim) {
  const v = P.veh;
  if (!v) { q.stage = 0; return true; }
  q.count -= dt; q.obj = 'Ready'; q.hud = q.count > 0.2 ? String(Math.ceil(q.count - 0.2)) : 'GO';
  v.vx = v.vy = 0; v.speed = 0; v.x = q.sx; v.y = q.sy;
  if (aim != null) v.a += clamp(angDiff(v.a, aim), -3.5 * dt, 3.5 * dt);
  if (q.count > 0) return true;
  q.stage = 2; q.clock = 0; q.car = v; banner('GO', '', 'sign'); sfx('accept');
  return false;
}
Object.assign(QRUN, {
  // a run against the clock through a list of points: the runway dash, the rim rally, the regatta
  trial: {
    start(q) {
      const E = q.ev, p = E.pts[0];
      q.boat = E.need === 'boat'; q.cp = 1;
      // the regatta lends a jetski, moored off the lighthouse, if you did not come by boat
      if (q.boat && !(P.veh && P.veh.t.boat) && !G.vehicles.some(v => v.t.boat && !v.npc && !v.wreck && dist(v.x, v.y, E.dock.x, E.dock.y) < 260)) makeVehicle('jetski', E.dock.x, E.dock.y, Math.atan2(p.y - E.dock.y, p.x - E.dock.x), { parked: true, owned: true });
      q.markers = [mk(p.x, p.y, 'goal', q.boat ? 90 : 64)]; q.obj = q.boat ? 'Take a boat to the start buoy' : 'Bring a car to the start line';
    },
    next(q) {
      const E = q.ev, p = E.pts[q.cp], n = E.pts[q.cp + 1], last = q.cp === E.pts.length - 1;
      q.markers = [mk(p.x, p.y, 'goal', E.r)];
      if (n) { const m = mk(n.x, n.y, 'goal', E.r * 0.6); m.dim = true; q.markers.push(m); }
      q.obj = last ? 'The finish line' : (q.boat ? 'Buoy ' : 'Gate ') + q.cp + ' of ' + (E.pts.length - 2);
    },
    update(q, dt) {
      const E = q.ev, pts = E.pts, v = P.veh, fit = !!v && !!v.t.boat === q.boat;
      if (q.stage === 0) {
        q.hud = v && !fit ? (q.boat ? 'This one needs a boat' : 'This one needs wheels') : '';
        if (!fit || dist(P.x, P.y, pts[0].x, pts[0].y) > q.markers[0].r || Math.abs(v.speed) > (q.boat ? 120 : 40)) return;
        q.stage = 1; q.count = 3.2; q.sx = v.x; q.sy = v.y; sfx('heat'); this.next(q);
      }
      if (q.stage === 1) { if (eventCount(q, dt, Math.atan2(pts[1].y - q.sy, pts[1].x - q.sx))) { if (q.stage === 0) this.start(q); return; } this.next(q); }
      q.clock += dt;
      if (q.clock > E.par[0] * 2.5) { failQuest('The marshal packed up the clock.'); return; }
      if (awayCheck(q, dt, 10, 'You left your ride.')) return;
      q.hud = fmtLap(q.clock) + ' · ' + medalAim(E, q.clock);
      const m = q.markers[0];
      if (dist(P.x, P.y, m.x, m.y) > m.r) return;
      q.cp++; sfx('pick');
      if (q.cp >= pts.length) finishEvent(q); else this.next(q);
    },
    event(q, ev, a) { if (ev === 'vdead' && q.stage === 2 && a === q.car) failQuest(q.boat ? 'The boat is gone.' : 'Your ride is scrap.'); },
  },
  // The scrapyard: wreck every junker, by ramming, against the clock. They are let go two at a time, and
  // the cage welded onto your car (q.cage, see damageVehicle) takes most of each hit.
  derby: {
    start(q) { const E = q.ev; q.markers = [mk(E.x, E.y, 'goal', 70)]; q.obj = 'Bring a car into the pit'; q.junk = []; },
    grid(q) {
      const E = q.ev, types = ['compact', 'sedan', 'pickup', 'compact', 'van', 'sedan'];
      for (let tries = 0; q.junk.length < E.cars && tries < 80; tries++) {
        const k = q.junk.length, a = k / E.cars * TAU + 0.6 + tries * 0.41, r = 300 + (tries % 4) * 45, x = E.x + Math.cos(a) * r, y = E.y + Math.sin(a) * r, tl = W.tileAt(x, y);
        if (M_WHEELS[tl] || surfaceAt(x, y) === 3 || pushOut(x, y, 30, M_WHEELS).hit || dist(x, y, P.x, P.y) < 160 || q.junk.some(j => dist(j.x, j.y, x, y) < 90)) continue;
        const type = types[k % types.length], v = makeVehicle(type, x, y, Math.atan2(E.y - y, E.x - x), { q, parked: true, color: rnd.pick(['#8a5a3a', '#6b6e5a', '#7a4a3a', '#5c5f52']), tag: 'Junker', hp: VTYPES[type].hp * 0.4 });
        v.maxHp = v.hp; q.junk.push(v); q.ents.push(v);
      }
    },
    update(q, dt) {
      const E = q.ev, v = P.veh;
      if (q.stage === 0) {
        q.hud = v && v.t.boat ? 'This one needs wheels' : '';
        if (!reach(q.markers[0], true) || v.t.boat) return;
        q.stage = 1; q.count = 3.2; q.sx = v.x; q.sy = v.y; q.markers = []; sfx('heat');
        if (!q.junk.length) this.grid(q);
      }
      if (q.stage === 1) {
        if (eventCount(q, dt)) { if (q.stage === 0) q.markers = [mk(E.x, E.y, 'goal', 70)]; return; }
        q.noGuns = true; q.cage = 0.4; q.loose = 0;
      }
      q.clock += dt;
      const alive = q.junk.filter(j => !j.dead && !j.gone && !j.wreck);
      if (!alive.length) { finishEvent(q); return; }
      // two more every nine seconds, or at once when nothing is left moving. They ram; nobody shoots.
      while (q.loose < q.junk.length && (q.loose < 2 + 2 * Math.floor(q.clock / 9) || !alive.some(j => j.ai))) { const j = q.junk[q.loose++]; if (j.dead || j.wreck) continue; startChaser(j, q); j.ai.cd = 1e9; j.ai.direct = true; j.parked = false; }
      if (q.clock > E.par[0] * 2) { failQuest('The crowd went home.'); return; }
      q.markers = alive.map(j => mk(j.x, j.y, 'target', 30, j)); q.obj = 'Wreck the junkers: ' + alive.length + ' left';
      if (awayCheck(q, dt, 10, 'You climbed out of the pit.')) return;
      q.out = dist(P.x, P.y, E.x, E.y) > E.r ? (q.out || 0) + dt : 0;
      if (q.out > 8) { failQuest('You left the yard.'); return; }
      q.hud = q.out ? 'Back to the yard: ' + Math.ceil(8 - q.out) + ' s' : fmtLap(q.clock) + ' · ' + medalAim(E, q.clock);
    },
    event(q, ev, a) { if (ev === 'vdead' && q.stage === 2 && a === q.car) failQuest('Your ride is scrap.'); },
  },
});

function startCab() {
  if (G.quest || !P.veh || P.veh.type !== 'taxi') return;
  const d = poiDistrict({ d: W.districtAt(P.x, P.y), x: P.x, y: P.y });
  startQuest({ id: _id++, type: 'cab', src: -1, d: d.id, tier: d.lv, label: 'Cab shift', title: 'Cab shift', mult: 1, cash: 0, xp: 0, inf: 0, data: {} });
}

// ---- the first day --------------------------------------------------------------
// A guided first job, offered on a card when a new game starts (panel kind 'intro'). Each step waits for
// the player to do the thing it names: walk, get in, drive, meet the contact, take an illegal parcel and lose the
// police who come for it, deliver it, go home and rest. It cannot be failed. A knock-out or an arrest leaves it running,
// and only walking away from it ends it early. S.intro is 0 until it is finished or skipped.
const INTRO_STEPS = 8;
function startIntro(car) {
  if (G.quest) return;
  const d = W.districts[W.starter], who = d.pois.contact[0];
  for (const k of ['move', 'jobs', 'drive', 'heat', 'key']) S.tips[k] = 1;   // the steps say all of this, so the one-time tips stay quiet
  const again = S.intro === 1;   // replayed from the pause menu: it pays once only
  startQuest({ id: _id++, type: 'intro', src: who.id, d: d.id, tier: 0, label: 'First day', title: 'First day in ' + d.name, mult: 1, cash: again ? 0 : 150, xp: again ? 0 : 45, inf: again ? 0 : 20, win: 'FIRST DAY DONE',
    car: car || null, data: { who, name: firstName(d), drop: pickFront({ d: d.id, near: who, min: 600, max: 1400 }) } });
}
const introCar = q => (q.car && !q.car.wreck && !q.car.gone && G.vehicles.includes(q.car) ? q.car : null);
// The contact shows the parcel, not the usual board, until the player has taken it.
const introMeet = poi => { const q = G.quest; return !!(q && q.type === 'intro' && q.stage < 5 && poi === q.data.who); };
const introRest = () => !!(G.quest && G.quest.type === 'intro' && G.quest.stage === 7);
function introStage(q, s) {
  const D = q.data, car = introCar(q), up = s > q.stage;
  q.stage = s; G.gpsT = 0;
  q.markers = s < 2 ? (car ? [mk(car.x, car.y, 'pickup', 40, car)] : []) : s === 2 ? [] : s === 3 ? [mk(D.who.x, D.who.y, 'goal', 130)] : s === 4 ? [mk(D.who.x, D.who.y, 'pickup', 40)] : s === 5 ? [] : s === 6 ? [mk(D.drop.x, D.drop.y, 'goal', 60)] : [mk(W.home.x, W.home.y, 'goal', 40)];
  if (up && s) sfx('pick');
  introText(q);
  // Each step opens its card once, the first time the player reaches it. Stepping back and forward again does not.
  if (up && s > (D.carded == null ? -1 : D.carded)) { D.carded = s; openStep(introCard(q, s)); }
}
// The card of one step (panel kind 'step'): what to do, how, why, and the controls it needs.
// The HUD card says the same in short while the step runs (QRUN.intro.update).
function introCard(q, s) {
  const D = q.data, tc = IN.touch, pad = IN.pad, E = sayFor('USE', 'E', pb('N')), press = sayFor('tap USE', 'press E', 'press ' + pb('N')), F = t => sayFor(t, 'F', pb('W')), pressF = t => sayFor('tap ', 'press ', 'press ') + F(t), car = introCar(q), v = P.veh, name = D.name;
  const c = { cap: 'First day · step ' + (s + 1) + ' of ' + INTRO_STEPS, s, n: INTRO_STEPS };
  if (s === 0) Object.assign(c, { obj: 'Walk to the grey Pip by your door', how: 'The yellow ring on the street marks it. The radar, top left, shows it too.',
    why: 'The Pip is yours. Slow, but it runs.', keys: pad ? [[[pb('ls')], 'Walk'], [[pb('S')], 'Hold it: run']] : tc ? [[['Drag the left side'], 'Walk the way you drag']] : [[['W', 'A', 'S', 'D'], 'Walk'], [['Shift'], 'Run']] });
  else if (s === 1) Object.assign(c, { obj: car ? 'Get in the Pip' : 'Take a car', how: car ? 'Stand next to it and ' + press + '.' : 'Walk up to any car and ' + press + '.',
    why: 'Any car on the coast can be taken this way. A parked one is quiet. Pulling a driver out is not.', keys: [[[E], 'Get in or out']] });
  else if (s === 2) Object.assign(c, { obj: 'Start the engine', how: sayFor('Push the stick. The key turns and the radio comes on, then the starter runs.', 'Press X: the key turns, and the radio comes on. Press X again: the starter runs.', 'Press ' + pb('W') + ': the key turns, and the radio comes on. Press ' + pb('W') + ' again: the starter runs.'),
    why: 'A car you get into stands with its engine off. ' + sayFor('Left standing for half a minute, it goes off again by itself.', 'Holding W does both, one after the other. X switches it off again when you stand still.', 'Holding ' + pb('R2') + ' does both, one after the other. ' + pb('W') + ' switches it off again when you stand still.'),
    keys: pad ? [[[pb('W')], 'The key, then the starter'], [[pb('R2')], 'Hold it: both']] : tc ? [[['Stick'], 'The key, then the starter']] : [[['X'], 'The key, then the starter'], [['W'], 'Hold it: both']] });
  else if (s === 3) Object.assign(c, { obj: 'Drive to ' + name + ', the yellow diamond', how: 'Follow the yellow line on the road. It is the way the GPS takes.',
    why: name + ' is a contact. Contacts and payphones hand out the jobs, and jobs pay for everything.',
    keys: pad ? [[[pb('R2')], 'Throttle'], [[pb('L2')], 'Brake, then reverse'], [[pb('ls')], 'Steer'], [[pb('R1')], 'Handbrake']] : tc ? [[['Stick'], 'Point it where you want to go'], [['BRAKE'], 'Handbrake']] : [[['W'], 'Throttle'], [['S'], 'Brake, then reverse'], [['A', 'D'], 'Steer'], [['Space'], 'Handbrake']] });
  else if (s === 4) Object.assign(c, { obj: 'Talk to ' + name, how: v ? 'Stop, ' + press + ' to get out, and walk to the yellow diamond. Then ' + pressF('TALK') + '.' : 'Walk to the yellow diamond and ' + pressF('TALK') + '.',
    why: 'Contacts talk face to face, never through a car window. One button is for cars and the other for people and places, so a car parked beside them is never in the way.', keys: (v ? [[[E], 'Get out']] : []).concat([[[F('TALK')], 'Talk']]) });
  else if (s === 5) Object.assign(c, { obj: 'Lose the police', how: 'The parcel is illegal, so the police are already after you. ' + (v ? 'Get away from them.' : 'Get in your car and get away.'),
    why: 'They search the dashed ring. Drive out of it, and keep clear of the wedges on the street, which are what they see. When your heat light goes out you have lost them, and then you deliver the parcel.', heat: 1 });
  else if (s === 6) Object.assign(c, { obj: 'Now deliver the parcel', how: 'The police are off you. Follow the yellow line and stop on the yellow marker.',
    why: 'If they come after you again on the way, lose them first. Nobody takes a parcel with the police behind it.' });
  else Object.assign(c, { obj: 'Go home and rest', how: v ? 'Home is the yellow marker. Stop there and get out, then ' + pressF('ENTER') + ' at the door and choose Rest.' : 'Home is the yellow marker. At the door, ' + pressF('ENTER') + ' and choose Rest.',
    why: 'Rest heals you, clears your heat, saves the game and sleeps until morning.', keys: [[[F('ENTER')], 'At the door: Rest']] });
  return c;
}
// The last card, after the payout: the loop the first day was a small copy of.
// It asks whether to keep the sat-nav voice, which the player has just heard all day (S.satnav, on in a new save).
const introEnd = () => ({ cap: 'First day · done', obj: 'That is the loop', end: true, ask: true, s: INTRO_STEPS, n: INTRO_STEPS,
  rows: [['Jobs', 'Yellow diamonds on the radar are contacts and payphones. Every job pays cash and reputation, and builds pull in its district.'],
    ['Districts', 'Next you choose which one to go for: there are leads for a few, the easiest first. You can take them in any order, and change your mind on the Districts page.'],
    ['The map', sayFor('The Map button', 'M', pb('map')) + ' opens it. Places you have not been yet are faded. The full guide is in the pause menu.']] });
function introTake() {
  const q = G.quest;
  if (!q || q.type !== 'intro' || q.stage >= 5) return;
  addHeat(1, 1); introStage(q, 5);   // the police come at once
}
function introDone() {
  S.intro = 1;
  // after the banner has had its moment; if another panel is open by then, it waits for that to close
  const end = () => { if (G.state !== 'play') return; if (UI.panel) setTimeout(end, 700); else openStep(introEnd()); };
  setTimeout(end, 2600);
}
const introDead = v => v.eng === 0 && !v.t.pedal;   // you sit in it and its engine is off
QRUN.intro = {
  start(q) { q.stage = -1; introStage(q, P.veh ? (introDead(P.veh) ? 2 : 3) : introCar(q) ? 0 : 1); },
  update(q) {
    const D = q.data, car = introCar(q), far = dist(P.x, P.y, D.who.x, D.who.y);
    const v = P.veh;
    if (q.stage < 3 && v && (v.eng === 1 || v.t.pedal)) introStage(q, 3);                             // it runs (a picked lock is hotwired, a driver pulled out left it running): drive
    else if (q.stage < 2 && v && introDead(v)) introStage(q, 2);                                      // in, and the engine is off
    else if (q.stage === 2 && !v) introStage(q, 1);                                                   // out again
    else if (q.stage < 2 && !car && q.markers.length) introStage(q, 1);                               // the Pip is gone: any car will do
    else if (q.stage === 0 && (!car || dist(P.x, P.y, car.x, car.y) < 46)) introStage(q, 1);
    else if (q.stage === 1 && car && dist(P.x, P.y, car.x, car.y) > 240) introStage(q, 0);
    else if (q.stage === 3 && far < 130) introStage(q, 4);
    else if (q.stage === 4 && far > 420) introStage(q, 3);
    else if (q.stage === 5 && !G.heat.level && !P.dead) introStage(q, 6);                             // lost them: only now the marker and the route
    else if (q.stage === 6 && G.heat.level) introStage(q, 5);                                         // and they are back
    else if (q.stage === 6 && reach(q.markers[0])) introStage(q, 7);
    introText(q);
  },
};
// The HUD card's lines for the current step. Also set when a step begins, so the card behind its step card is not blank.
function introText(q) {
  const D = q.data, press = sayFor('tap USE', 'press E', 'press ' + pb('N')), pressF = t => sayFor('tap ' + t, 'press F', 'press ' + pb('W')), car = introCar(q), s = q.stage, v = P.veh;
  q.cap = 'First day · step ' + (s + 1) + ' of ' + INTRO_STEPS;
  if (s === 0) { q.obj = 'Walk to the grey Pip by your door'; q.hud = sayFor('Drag on the left side of the screen to walk', 'W A S D to walk', 'The left stick walks'); }
  else if (s === 1) { q.obj = car ? 'Get in the Pip' : 'Take a car'; q.hud = car ? press[0].toUpperCase() + press.slice(1) : 'Walk up to any car and ' + press; }
  else if (s === 2) { q.obj = 'Start the engine'; const on = v && keyOn(v), W1 = pb('W'); q.hud = sayFor('Push the stick', on ? 'The key is on. Press X again, or W' : 'Press X to turn the key, then X again', on ? 'The key is on. Press ' + W1 + ' again, or ' + pb('R2') : 'Press ' + W1 + ' to turn the key, then ' + W1 + ' again'); }
  else if (s === 3) { q.obj = 'Drive to ' + D.name + ', the yellow diamond'; q.hud = !v ? 'Walk up to a car and ' + press + ' to get in' : sayFor('Point the stick where you want to go', 'W throttle · S brake · A D steer', pb('R2') + ' throttle · ' + pb('L2') + ' brake · left stick to steer') + '. The yellow line is the way'; }
  else if (s === 4) { q.obj = 'Talk to ' + D.name; q.hud = v ? sayFor('EXIT', 'E', pb('N')) + ' gets you out. Then ' + pressF('TALK') + ' at the yellow diamond' : 'Walk to the yellow diamond and ' + pressF('TALK'); }
  else if (s === 5) { q.obj = 'Lose the police'; q.hud = fleeHud(); }
  else if (s === 6) { q.obj = 'Now deliver the parcel'; q.hud = 'The police are off you. ' + (v ? 'Follow the yellow line and stop on the marker' : 'Follow the yellow line to the marker'); }
  else { q.obj = 'Go home and rest'; q.hud = v ? 'Stop at the yellow marker and get out with ' + sayFor('EXIT', 'E', pb('N')) : 'At the door, ' + pressF('ENTER') + ' and choose Rest. It heals you, clears heat and saves'; }
}
