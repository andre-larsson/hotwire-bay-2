'use strict';
// ---- the sat-nav ----------------------------------------------------------------------------
// A voice in the car that reads the route of G.gps (stepGps in 16-main.js): "In two hundred metres, turn left",
// "Turn left", "Recalculating", "You have arrived". The voice "nav" of talk/script.txt, the one that opens the song
// Recalculating on Curbside: whole sentences, rendered by tools/talk.py into a pack of their own (radio/talk/nav.js),
// loaded by a script tag the first time it is needed, so it works from file://. It plays on its own small speaker,
// and the radio ducks under it (radioDuck in 15-audio.js). Only in something with a radio (not a boat or a bicycle),
// only while a job marker or a waypoint is set (not for a district lead), and only with S.satnav on (the pause menu).
// NAV_GAIN: its level. NAV_DUCK: the radio under it. A turn is a change of heading of more than NAV_TURN at a
// junction (three roads or more: where two roads meet, the road only bends, and there is nothing to choose); a
// junction bent by more than NAV_KEEP is "keep left" or "keep right".
const NAV_GAIN = 0.32, NAV_DUCK = 0.3, NAV_TURN = 0.7, NAV_KEEP = 0.26;
const NAV_LINES = ['far.500.left', 'far.500.right', 'far.500.keepleft', 'far.500.keepright', 'far.200.left', 'far.200.right', 'far.200.keepleft', 'far.200.keepright',
  'far.100.left', 'far.100.right', 'far.100.keepleft', 'far.100.keepright', 'now.left', 'now.right', 'now.keepleft', 'now.keepright',
  'uturn', 'recalc', 'help', 'sea', 'offroad', 'dest.left', 'dest.right', 'arrived', 'arrived.odd'];
// `said`: what has been said of each turn (by node id). `next`: the line waiting for the one playing to end, and when
// it was asked for. `recalcN`: "Recalculating" in a row. `rough`: how much of the last half minute was off the road.
const NAV = { asked: false, out: null, endT: 0, ducked: false, next: null, nextT: 0, route: null, turns: [], said: {}, goal: null, way: null,
  recalcT: -1e9, recalcN: 0, lastRecalc: -1e9, backT: 0, uturnT: -1e9, offT: 0, offroadT: -1e9, rough: 0, dest: null, log: [] };

function navLoad() { if (NAV.asked) return; NAV.asked = true; const s = document.createElement('script'); s.src = 'radio/talk/nav.js'; document.head.appendChild(s); }
// The lines the game asks for that the pack lacks (empty once it has loaded and is whole). The smoke test checks it.
function navMissing() { const p = TALK.packs.nav; return p ? NAV_LINES.filter(k => !(p[k] && p[k][0] && p[k][0][1])) : ['the pack']; }
const navOn = () => S.satnav && P.veh && !P.veh.t.boat && !P.veh.t.pedal && keyOn(P.veh) && G.state === 'play';

// Asks for a line. One waits at most: a newer line takes its place, and one kept waiting more than 2 s is dropped.
function navSay(key) {
  if (!S.satnav || !AU.ctx) return;
  navLoad();
  NAV.next = key; NAV.nextT = G.time; NAV.log.push(key); if (NAV.log.length > 40) NAV.log.shift();
}
function navOut() {
  if (NAV.out) return NAV.out;
  const a = AU.ctx, hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), g = NAV.out = a.createGain();
  hp.type = 'highpass'; hp.frequency.value = 320; lp.type = 'lowpass'; lp.frequency.value = 5000; g.gain.value = NAV_GAIN;   // a small speaker on the dashboard
  g.connect(hp); hp.connect(lp); lp.connect(AU.out);
  return g;
}
// The radio comes back up when a line has ended. stepAudio calls it every frame, so it does behind the pause menu too.
function navUnduck() { if (NAV.ducked && AU.ctx && AU.ctx.currentTime >= NAV.endT) { NAV.ducked = false; radioDuck(1); } }
function navPlay(dt) {
  const a = AU.ctx;
  if (!a) return;
  navUnduck();
  if (!NAV.next || a.currentTime < NAV.endT) return;
  if (G.time - NAV.nextT > 2 || G.paused || !S.sound) { NAV.next = null; return; }
  const c = clipOf('nav', NAV.next, 0);
  if (c === null) return;   // still decoding
  const key = NAV.next; NAV.next = null;
  if (!c) return;   // not in the pack
  if (!dsVoicePlay(c)) { const s = a.createBufferSource(); s.buffer = c.buf; s.connect(navOut()); s.start(a.currentTime + 0.12, c.off, c.dur); }   // from a PS5 controller's speaker, or the dashboard's
  NAV.endT = a.currentTime + 0.12 + c.dur + 0.15; NAV.ducked = true; radioDuck(NAV_DUCK);
  return key;
}

// The turns of a route: at each junction on it, the change of heading from 35 px before it to 35 px after.
function navTurns(g) {
  const pts = g.pts, cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y));
  const at = s => {
    s = clamp(s, 0, cum[cum.length - 1]);
    let i = 1; while (i < pts.length - 1 && cum[i] < s) i++;
    const k = cum[i] > cum[i - 1] ? (s - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0;
    return { x: lerp(pts[i - 1].x, pts[i].x, k), y: lerp(pts[i - 1].y, pts[i].y, k) };
  };
  const turns = [], ns = [];
  let j = 0;
  for (const id of g.nodes || []) {
    const n = W.nodes[id];
    let bi = -1, bd = 60 * 60;
    for (let i = j; i < pts.length; i++) { const dx = pts[i].x - n.x, dy = pts[i].y - n.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
    if (bi < 0) continue;
    j = bi;
    ns.push({ id, s: cum[bi] });
    if ((n.adj || []).length < 3) continue;   // a bend: the road goes on, round the corner, and nowhere else
    const s = cum[bi], a0 = at(s - 35), a1 = at(s - 4), b0 = at(s + 4), b1 = at(s + 35);
    const d = angDiff(Math.atan2(a1.y - a0.y, a1.x - a0.x), Math.atan2(b1.y - b0.y, b1.x - b0.x));
    const kind = Math.abs(d) > NAV_TURN ? (d > 0 ? 'right' : 'left') : Math.abs(d) > NAV_KEEP ? (d > 0 ? 'keepright' : 'keepleft') : '';
    if (kind) turns.push({ id, s, kind });
  }
  return { turns, ns, cum, at, len: cum[cum.length - 1] };
}
// How far along the route the car is: its nearest point on the first stretch of it.
function navAlong(r, x, y) {
  const pts = r.pts;
  let best = 0, bd = Infinity;
  for (let i = 1; i < Math.min(pts.length, 14); i++) {
    const a = pts[i - 1], b = pts[i], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1, t = clamp(((x - a.x) * vx + (y - a.y) * vy) / l2, 0, 1);
    const px = a.x + vx * t, py = a.y + vy * t, d = (x - px) * (x - px) + (y - py) * (y - py);
    if (d < bd) { bd = d; best = r.cum[i - 1] + Math.sqrt(l2) * t; }
  }
  return best;
}

function stepSatnav(dt) {
  navPlay(dt);
  const v = P.veh, on = navOn() && G.nav && !G.nav.lead, g = G.gps;   // a district lead waits quietly (campaignLead)
  if (!on) { NAV.route = null; NAV.goal = null; NAV.backT = 0; NAV.offT = 0; if (!P.veh) NAV.way = null; return; }
  navLoad();
  const goal = G.nav, way = G.waypoint, sp = Math.abs(v.speed), mps = sp / 10, off = surfaceAt(v.x, v.y) !== 0;
  NAV.rough += ((off ? 1 : 0) - NAV.rough) * Math.min(1, dt / 30);
  // a waypoint reached: stepGps clears it within 90 px
  if (NAV.way && !way && dist(v.x, v.y, NAV.way.x, NAV.way.y) < 200) navSay(NAV.rough > 0.35 ? 'arrived.odd' : 'arrived');
  NAV.way = way ? { x: way.x, y: way.y } : null;
  const fresh = !NAV.goal || dist(goal.x, goal.y, NAV.goal.x, NAV.goal.y) > 120;
  if (fresh) { NAV.goal = { x: goal.x, y: goal.y }; NAV.said = {}; NAV.recalcN = 0; NAV.dest = null; NAV.route = null; }
  // off the road for a while
  NAV.offT = off && sp > 60 ? NAV.offT + dt : 0;
  if (NAV.offT > 8 && G.time - NAV.offroadT > 60) { NAV.offroadT = G.time; navSay('offroad'); }
  if (!g) return;
  if (!NAV.route || NAV.route.g !== g) {   // a new route, every 0.7 s
    const old = NAV.route, r = Object.assign({ g, pts: g.pts, nodes: g.nodes || [] }, navTurns(g));
    NAV.route = r;
    // Recalculating: the junction the old route went to next is not on the new one
    if (old && !fresh && sp > 40) {
      const s1 = navAlong(old, v.x, v.y), next = old.ns.find(n => n.s - s1 > 12), gone = next && !r.nodes.includes(next.id);
      if (gone && G.time - NAV.recalcT > 8) {
        NAV.recalcT = G.time; NAV.recalcN = G.time - NAV.lastRecalc > 45 ? 1 : NAV.recalcN + 1; NAV.lastRecalc = G.time;
        if (NAV.recalcN >= 5) { NAV.recalcN = 0; navSay('help'); } else navSay('recalc');
        for (const t of r.turns) delete NAV.said[t.id];
      }
    }
  }
  const r = NAV.route, s0 = navAlong(r, v.x, v.y), kmh = sp * 0.36;
  // facing away from the route: a U-turn, after a few seconds of driving the wrong way
  const ahead = r.at(s0 + 40), wrong = sp > 60 && Math.abs(angDiff(Math.atan2(ahead.y - v.y, ahead.x - v.x), v.a + (v.speed < 0 ? Math.PI : 0))) > 2.2 && dist(v.x, v.y, ahead.x, ahead.y) > 25;
  NAV.backT = wrong ? NAV.backT + dt : 0;
  if (NAV.backT > 2.5 && G.time - NAV.uturnT > 20) { NAV.uturnT = G.time; navSay('uturn'); }
  // the next turn: far, then at the corner
  const t = r.turns.find(t => t.s - s0 > -8);
  if (t) {
    const m = (t.s - s0) / 10, said = NAV.said[t.id] || (NAV.said[t.id] = {}), band = kmh > 80 ? 500 : kmh > 40 ? 200 : 100;
    if (!said.now && m <= Math.max(16, mps * 2.2)) { said.now = said.far = true; navSay('now.' + t.kind); }
    else if (!said.far && m <= band && m > band * 0.55 && sp > 30) { said.far = true; navSay('far.' + band + '.' + t.kind); }
  } else if (!NAV.dest) {   // no turn left: the side of the road the goal is on
    const pts = r.pts, n = pts.length, end = pts[n - 1], road = pts[n - 2];
    if (n >= 3 && dist(end.x, end.y, road.x, road.y) > 24 && (r.len - s0) / 10 < Math.max(60, mps * 3)) {
      const p = pts[n - 3], side = (road.x - p.x) * (end.y - road.y) - (road.y - p.y) * (end.x - road.x);
      NAV.dest = true; navSay(side > 0 ? 'dest.right' : 'dest.left');
    }
  }
}
// The car went into the water with the sat-nav on (sinkVehicle in 08-vehicles.js).
function navSea(v) { if (S.satnav && G.nav && !G.nav.lead && !v.t.boat && !v.t.pedal) navSay('sea'); }
