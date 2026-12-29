'use strict';
// ---------------------------------------------------------------------------
// Interface: HUD, radar, toasts, banners, and the panels (jobs, shops,
// garage, safehouse, landmark events, map and status, pause, tutorial),
// the faces of the contacts and the card a job opens with.
// ---------------------------------------------------------------------------
const $ = id => document.getElementById(id);
const UI = { last: {}, panel: null, lastD: -2, signT: 0, bannerT: 0, radar: null, mapMode: 'region' };
function setTxt(id, v) { if (UI.last[id] !== v) { UI.last[id] = v; pbText($(id), v); } }   // a controller's buttons are drawn (11-pad.js)
function setVis(id, on) { if (UI.last['v_' + id] !== on) { UI.last['v_' + id] = on; $(id).hidden = !on; } }
function setW(id, pct) { const v = Math.round(pct); if (UI.last['w_' + id] !== v) { UI.last['w_' + id] = v; $(id).firstElementChild.style.width = v + '%'; } }

// On an upright phone a message is as wide as the screen, so it starts below Map and Pause. How low those are depends on
// the bars, the length of the rank and the word beside the heat, so it is measured, as a message comes and as that word changes.
function toastsClear() {
  const box = $('toasts'); box.style.marginTop = '';
  if (innerWidth > 570 || innerHeight < 521) return;
  const low = $('hudBtns').getBoundingClientRect().bottom + 8 - box.getBoundingClientRect().top;
  if (low > 0) box.style.marginTop = Math.round(low + 2) + 'px';
}
function toast(text, long) {
  const box = $('toasts'), el = document.createElement('div');
  el.className = 'toast'; pbText(el, text); box.appendChild(el); toastsClear();
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, long ? 7500 : 4600);
}
// These have nothing to do with the job at hand, so in a demanding stage they wait for the next time they apply.
const CALM_TIPS = ['photo', 'ev', 'rain', 'toll'];
function tip(id, text) { if (S.tips[id] || (CALM_TIPS.includes(id) && G.quest && missionBusy())) return; S.tips[id] = 1; toast(text, true); }
function banner(title, sub, kind) {
  const b = $('banner'); b.className = kind || 'caution';
  b.querySelector('h2').textContent = title; b.querySelector('p').textContent = sub || '';
  b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  UI.bannerT = title === 'GO' ? 1.2 : 4; UI.signT = 0; $('sign').hidden = true;
  UI.paying = false; UI.afterPay = null; $('payPull').hidden = $('payNext').hidden = true;
}
// Under a payout: the district's pull as it grows, and what to do next. A rank that comes with it waits its turn.
function payout(d, from, to, next) {
  const el = $('payPull'), bar = el.querySelector('b'), up = to > from && !S.districts[d.id].owned;
  el.hidden = !up; $('payNext').hidden = !next; $('payNext').textContent = next;
  if (up) {
    el.querySelector('span').textContent = d.name + ' · pull ' + from + '% → ' + to + '%';
    bar.style.transition = 'none'; bar.style.width = from + '%'; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = to + '%';
  }
  if (up || next) { UI.bannerT = 5.5; UI.paying = true; }
}
function bannerNext(title, sub, kind) { if (UI.paying && UI.bannerT > 0) UI.afterPay = [title, sub, kind]; else banner(title, sub, kind); }
function setTouchUI(on) { $('touch').hidden = !on || G.state !== 'play'; document.body.classList.toggle('touching', on); }

function updateHud(dt) {
  const h = G.heat, v = P.veh;
  setTxt('cash', fmtCash(S.cash));
  setW('hpBar', P.hp / P.maxHp * 100); setW('arBar', armorNow()); setVis('arBar', armorNow() > 0);
  setVis('brBar', P.breath < 0.995); setW('brBar', P.breath * 100);
  const wd = WEAPONS[P.weapon]; setTxt('weapon', backupReady(P.weapon) ? 'Backup pistol · ∞' : wd.name + (wd.melee ? '' : ' · ' + ammoFor(P.weapon)));
  const nx = S.rank < RANKS.length ? RANKS[S.rank][0] : null, pv = RANKS[S.rank - 1][0];
  setTxt('rankTxt', 'Rank ' + S.rank + ' · ' + rankName() + (S.perkPts ? ' · ' + S.perkPts + ' perk point' + (S.perkPts > 1 ? 's' : '') : ''));
  setW('xpBar', nx ? (S.xp - pv) / (nx - pv) * 100 : 100);
  const eyes = !h.seen && h.eye > 0.05, hk = h.level + (h.seen ? 's' : eyes ? 'e' : h.out ? 'o' : 'u') + Math.round(h.evade * 20);
  if (UI.last.heat !== hk) {
    UI.last.heat = hk; const el = $('heat');
    el.className = h.level ? (h.seen ? 'hot' : 'cool') : ''; $('heatTxt').className = h.seen ? '' : eyes ? 'eyes' : h.out ? 'out' : 'search';
    [...el.querySelectorAll('i')].forEach((l, i) => l.classList.toggle('on', i < h.level));
    el.style.setProperty('--ev', (h.level && !h.seen ? h.evade * 100 : 0) + '%');
    const word = !h.level ? '' : h.seen ? 'Wanted' : eyes ? 'Eyes on you' : h.out ? 'Losing them' : 'Searching';
    if (UI.last.heatTxt !== word) { setTxt('heatTxt', word); toastsClear(); }
  }
  // what they are looking for, once they have lost sight of you: struck out when it is not what you are in any more
  const D = h.level && !h.seen ? h.desc : null, dk = D ? descName(D) + (fitsDesc() ? '' : ' x') : '';
  if (UI.last.desc !== dk) {
    UI.last.desc = dk; const el = $('wantedFor'); el.hidden = !D;
    if (D) { el.className = fitsDesc() ? '' : 'other'; el.querySelector('i').style.background = D.foot ? 'transparent' : D.color; el.querySelector('i').hidden = !!D.foot; el.querySelector('b').textContent = descName(D); }
    toastsClear();
  }
  const d = W.districtAt(P.x, P.y), mins = Math.floor(G.clock) % 1440;
  UI.placeT = (UI.placeT || 0) - dt;
  if (UI.placeT <= 0) { UI.placeT = 0.4; setTxt('district', placeName(P.x, P.y)); }
  setTxt('clock', 'Day ' + S.day + ' · ' + String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'));
  if (d !== UI.lastD) {
    UI.lastD = d;
    if (d >= 0) { const D = W.districts[d], own = S.districts[d].owned; $('sign').innerHTML = '<small>Now entering</small><b>' + esc(D.name) + '</b><span>' + (own ? 'Your turf' : esc(D.campaign ? DISTRICT_STORY[D.campaign] : D.kind + ' · run by ' + D.gang.name)) + '</span>'; $('sign').hidden = false; UI.signT = 3.6; }
  }
  if (UI.signT > 0) { UI.signT -= dt; if (UI.signT <= 0) $('sign').hidden = true; }
  if (UI.bannerT > 0) { UI.bannerT -= dt; if (UI.bannerT <= 0) { const a = UI.afterPay; $('banner').hidden = true; UI.paying = false; if (a) banner(...a); } }
  setVis('carBox', !!v);
  if (v) {
    const hp = clamp(v.hp / v.maxHp, 0, 1), lvl = hp < 0.25 ? 'pill bad' : hp < 0.45 ? 'pill worn' : 'pill';   // the same marks as smoke and lost power
    setTxt('carName', v.t.name); drawDash(v, dt);
    setTxt('carPct', Math.ceil(hp * 100) + '%'); setW('carHp', hp * 100);
    if (UI.last.carLvl !== lvl) { UI.last.carLvl = lvl; $('carBox').className = lvl; }
    const tank = !!hasBoost(v); setVis('carNos', tank); setVis('nosLbl', tank); if (tank) { setTxt('nosTxt', v.t.pedal ? 'Legs' : 'Nitro'); setW('carNos', tankLevel(v) * 100); }
    const radio = !v.t.pedal; setVis('radioBtn', radio); if (radio) { const st = S.music && keyOn(v) ? carStation(v) : null; setTxt('radioTxt', st ? '♪ ' + st.name : '♪ Radio off'); setTxt('radioSong', st ? onNow(st) : ''); setTxt('radioKey', !S.music || !keyOn(v) ? 'On' : sayFor('Next', 'R', '▶')); }   // the key out: no radio, and R (or a tap) turns the key
  }
  const chain = ST.pts >= 20 && !!v;
  setVis('style', chain);
  if (chain) { setTxt('styleLbl', ST.label); setTxt('stylePts', String(Math.round(ST.pts))); setTxt('styleMul', '×' + ST.mult); }
  const q = G.quest;
  const lead = visibleLead();
  const savings = !missionBusy() && S.intro && S.campaign.listed && q?.type !== 'intro' && !S.districts[W.story.capital.id].owned;   // once you have met the owner
  setTxt('jobSavings', savings ? 'Capital deed · ' + deedBalance() : '');
  const choose = !q && !lead && noLead() && !G.waypoint && !G.retry && !P.dead && !G.heat.level;   // no path chosen
  setVis('job', !!(q || lead || savings || choose));
  if (!q) {
    setTxt('jobCap', lead ? 'Your path · ' + lead.d.name : choose ? 'Your path' : '');
    setTxt('jobObj', lead ? lead.text : choose ? 'Choose your next district' : ''); setTxt('jobSub', lead ? (lead.poi.type === 'contact' ? 'Meet ' + lead.d.contact.name : lead.poi.name) : choose ? sayFor('Map, then Districts', 'Press M, then Districts', pb('map') + ', then Districts') : '');
    setTxt('jobTime', ''); setTxt('jobStep', ''); setVis('jobBar', false); $('job').classList.remove('low', 'guide', 'tick', 'warn', 'hit'); UI.last.jobAt = -1; UI.last.low = false; UI.tick = null;
  }
  if (q) {
    // the title, the strip of steps, the action and one line under it (missionNow). A step just done takes the title's place for a moment.
    const o = missionNow(q), tk = UI.tick, st = missionStrip(o), j = $('job'), key = q.cap ? q.stage : q.id + ':' + (o.steps ? o.at : 0);
    setTxt('jobCap', tk ? '✓ ' + tk.text : q.cap || q.title || '');
    setTxt('jobStep', !q.cap && o.steps && o.steps.length > 1 ? o.at + 1 + ' of ' + o.steps.length : '');
    setVis('jobBar', !!st);
    const sk = st ? st.n + '/' + st.done + '/' + Math.round(st.part * 40) : '';
    if (UI.last.jobBar !== sk) { UI.last.jobBar = sk; $('jobBar').innerHTML = !st ? '' : st.n > 14 ? '<i style="--k:' + clamp(st.done / st.n, 0, 1) + '"></i>' : Array.from({ length: st.n }, (_, i) => '<i class="' + (i === st.done ? 'on' : '') + '" style="--k:' + (i < st.done ? 1 : i === st.done ? st.part : 0) + '"></i>').join(''); }
    if (UI.last.jobAt !== key) { UI.last.jobAt = key; j.classList.toggle('guide', !!q.cap); j.style.animation = 'none'; void j.offsetWidth; j.style.animation = ''; }
    for (const [c, on] of [['tick', !!tk], ['warn', !!o.warn], ['hit', G.time - (q.hitT ?? -9) < 0.45]]) if (j.classList.contains(c) !== on) j.classList.toggle(c, on);
    setTxt('jobObj', o.obj || ''); setTxt('jobSub', o.hud || ''); setTxt('jobTime', q.timed ? fmtTime(q.timer) : '');
    const low = q.timed && q.timer < 10; if (UI.last.low !== low) { UI.last.low = low; j.classList.toggle('low', low); }
  }
  const at = placeHere(), pr = promptText(at), shot = at ? null : photoSpot();   // F: the place you are at, else a photo spot. E: the car.
  const does = at ? at.text : shot ? 'Take a photo of ' + shot.c.name : '', fkey = does && sayFor('F — ', 'F — ', pb('W') + ' ') + does;
  const hq = hqText(), says = IN.touch ? '' : [fkey, pr].filter(Boolean).join('\n') || hq;   // a line for each button; a touch screen has buttons for what the keys do
  setVis('prompt', !!says);
  if (says) setTxt('prompt', says);
  if (IN.touch && hq) {   // and no room for a line there, over the job card: a message as you come up to the HQ
    if (UI.hqSaid !== hq || Math.abs(G.time - UI.hqT) > 30) { UI.hqSaid = hq; toast(hq.replace('\n', ': '), true); }
    UI.hqT = G.time;
  }
  if (IN.touch) {
    const drive = pr.startsWith('Jack the ') || pr.startsWith('Take the ') || pr.startsWith('Hotwire the '), pick = pr.startsWith('Pick') || pr.startsWith('Picking');
    setTxt('tbAct', v ? 'EXIT' : drive ? 'DRIVE' : pick ? 'PICK' : 'USE');
    if (does && UI.last.fbtn !== does) { UI.last.fbtn = does; const b = $('tbPhone'); b.textContent = at ? at.tb : 'PHOTO'; b.setAttribute('aria-label', does); }
    $('tbPhone').classList.toggle('up', !!v);   // in a car the handbrake has its place
    setVis('tbPhone', !!does); setVis('tbHb', !!v); setVis('tbNos', !!v && !!hasBoost(v));
    $('tbAct').classList.toggle('ready', !!pr || !!v);
  }
  drawRadar();
}

// ---- the instrument in the car box -------------------------------------------
// One dial, drawn like the one behind a steering wheel: a needle over a speed scale that fits the vehicle,
// a rev band round the rim with a red zone, the gear on the centre cap, and the speed in figures below it.
// An electric motor has a blue band and no red zone. A boat or a bicycle has a needle and figures only.
const DASH = { c: null, face: null, key: '', px: 0, v: 0 };
const DASH_A0 = Math.PI * 5 / 6, DASH_SW = Math.PI * 4 / 3;   // the scale runs 240 degrees, from lower left over the top
function dashScale(v) {
  const top = v.t.max * (v.t.kmh || 0.36) * (1 + 0.07 * v.up.eng) * 1.2;
  for (const st of [5, 10, 20, 40, 50]) if (Math.ceil(top / st) <= 8) return { step: st, max: Math.ceil(top / st) * st };
  return { step: 100, max: Math.ceil(top / 100) * 100 };
}
function dashFace(px, dpr, R, sm, sc, eng, ev, unit) {
  const f = document.createElement('canvas'), c = f.getContext('2d'), t = Math.asin(0.7), cream = '#fff8ea';
  f.width = px; f.height = Math.round(px * 0.85); c.scale(dpr, dpr); c.translate(R, R);
  c.fillStyle = c.strokeStyle = INK; c.lineJoin = 'round'; c.lineWidth = 8;
  c.beginPath(); c.arc(0, 0, R - 4, Math.PI - t, TAU + t); c.closePath(); c.fill(); c.stroke();   // a round face with a flat foot
  if (eng) {
    c.lineWidth = sm ? 4 : 5; c.strokeStyle = 'rgba(255,248,234,.16)'; c.beginPath(); c.arc(0, 0, R - 7, DASH_A0, DASH_A0 + DASH_SW); c.stroke();
    if (!ev) { c.strokeStyle = 'rgba(226,87,63,.8)'; c.beginPath(); c.arc(0, 0, R - 7, DASH_A0 + DASH_SW * 0.9, DASH_A0 + DASH_SW); c.stroke(); }
  }
  const n = sc.max / sc.step, r0 = R - (sm ? 12 : 14);   // a small dial has ticks and no numbers: the figures below carry the reading
  c.strokeStyle = c.fillStyle = cream; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'round';
  for (let i = 0; i <= n * 2; i++) {
    const a = DASH_A0 + DASH_SW * i / (n * 2), major = i % 2 === 0, r1 = r0 - (major ? (sm ? 6 : 8) : 3), ca = Math.cos(a), sa = Math.sin(a);
    c.globalAlpha = major ? 1 : 0.5; c.lineWidth = major ? (sm ? 1.6 : 2) : 1.2;
    c.beginPath(); c.moveTo(ca * r0, sa * r0); c.lineTo(ca * r1, sa * r1); c.stroke();
    if (!major || sm) continue;
    c.globalAlpha = 0.92; c.font = '600 12px ' + FONT; c.fillText(String(i / 2 * sc.step), ca * (r0 - 18), sa * (r0 - 18) + 0.5);
  }
  c.globalAlpha = 0.65; c.font = '600 ' + (sm ? 10 : 10.5) + 'px ' + FONT; c.fillText(unit, 0, -R * (sm ? 0.46 : eng ? 0.4 : 0.34));
  return f;
}
function drawDash(v, dt) {
  const el = $('dash'), cw = el.clientWidth;
  if (!cw) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1), px = Math.round(cw * dpr), R = cw / 2, sm = R < 64;
  if (DASH.px !== px) { DASH.px = px; el.width = px; el.height = Math.round(px * 0.85); DASH.key = ''; DASH.c = el.getContext('2d'); }
  const c = DASH.c, sc = dashScale(v), eng = !v.t.boat && !v.t.pedal, ev = !!v.t.ev, kmh = Math.abs(v.speed) * (v.t.kmh || 0.36);
  const key = [px, sc.max, sc.step, eng, ev, v.t.boat ? 1 : 0].join();
  if (key !== DASH.key) { DASH.key = key; DASH.face = dashFace(px, dpr, R, sm, sc, eng, ev, v.t.boat ? 'kn' : 'km/h'); DASH.v = kmh; }
  DASH.v += (kmh - DASH.v) * Math.min(1, dt * 9);   // the needle has a little weight
  const lit = keyOn(v);   // the key out: the dial is dark
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.globalAlpha = lit ? 1 : 0.5; c.drawImage(DASH.face, 0, 0); c.globalAlpha = 1;
  c.setTransform(dpr, 0, 0, dpr, R * dpr, R * dpr);
  if (eng) {   // off: no band; turning over: it flickers low
    const rpm = v.eng === 0 ? 0 : v.eng === 2 ? 0.06 + 0.06 * Math.abs(Math.sin(G.time * 27)) : clamp(v.rpm, 0, 1);
    c.lineCap = 'butt'; c.lineWidth = sm ? 4 : 5; c.strokeStyle = ev ? '#7fd4ff' : rpm > 0.9 ? '#ff5a4d' : ROUTE;
    c.beginPath(); c.arc(0, 0, R - 7, DASH_A0, DASH_A0 + DASH_SW * rpm); c.stroke();
  }
  const sweep = v.keyT > 0 ? 0.5 * Math.sin(Math.PI * (1 - v.keyT / KEY_T)) : 0;   // the key turns: the needle swings up and back
  const a = DASH_A0 + DASH_SW * clamp(Math.max(DASH.v / sc.max, sweep), 0, 1), ca = Math.cos(a), sa = Math.sin(a), tip = R - (sm ? 17 : 21);
  c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = sm ? 4.6 : 5.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(ca * tip, sa * tip); c.stroke();
  c.strokeStyle = '#ff6a4d'; c.lineWidth = sm ? 2.6 : 3.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(ca * tip, sa * tip); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (eng) {   // the gear, on the cap the needle turns on. Without gears it is D, as on an automatic.
    const g = v.eng !== 1 ? (lit ? 'ACC' : 'OFF') : v.gear < 0 ? 'R' : Math.abs(v.speed) < 3 && !v.in.thr ? 'N' : v.t.gears ? String(v.gear) : 'D', hr = R * 0.215;   // OFF: the key is out; ACC: the key is in its first position, the engine off (a click on the dial is the key)
    c.fillStyle = g === 'R' ? '#ff6a4d' : '#fff8ea'; c.beginPath(); c.arc(0, 0, hr, 0, TAU); c.fill();
    c.globalAlpha = v.shiftT > 0 || v.eng === 2 && G.time * 6 % 1 < 0.5 ? 0.4 : 1; c.fillStyle = g === 'R' ? '#fff' : INK; c.font = '700 ' + Math.round(R * (g === 'OFF' || g === 'ACC' ? 0.14 : 0.29)) + 'px ' + FONT; c.fillText(g, 0, R * 0.012); c.globalAlpha = 1;
  } else { c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(0, 0, sm ? 4 : 5, 0, TAU); c.fill(); }
  c.fillStyle = '#fff8ea'; c.font = '700 ' + Math.round(R * (sm ? 0.42 : 0.38)) + 'px ' + FONT; c.fillText(String(Math.round(kmh)), 0, R * 0.47);
}

// A district's outline on a map, clockwise from the top left, with a notch at each corner the town left open
// (cuts, see genTown). X and Y turn world px into the map's px.
function districtPath(c, d, X, Y) {
  const cut = k => d.cuts.find(q => q.k === k), P = [], at = (x, y) => P.push([X(x * TILE), Y(y * TILE)]);
  let q;
  if ((q = cut('tl'))) { at(d.x0, q.y1); at(q.x1, q.y1); at(q.x1, d.y0); } else at(d.x0, d.y0);
  if ((q = cut('tr'))) { at(q.x0, d.y0); at(q.x0, q.y1); at(d.x1, q.y1); } else at(d.x1, d.y0);
  if ((q = cut('br'))) { at(d.x1, q.y0); at(q.x0, q.y0); at(q.x0, d.y1); } else at(d.x1, d.y1);
  if ((q = cut('bl'))) { at(q.x1, d.y1); at(q.x1, q.y0); at(d.x0, q.y0); } else at(d.x0, d.y1);
  c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
}
function drawMapRoute(c, X, Y, width) {
  const pts = G.gps && routeAhead(G.gps.pts);
  if (!pts || pts.length < 2) return;
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))));
  c.strokeStyle = INK; c.lineWidth = width + 2.5; c.stroke();
  c.strokeStyle = ROUTE; c.lineWidth = width; c.stroke();
  c.restore();
}
// A payphone is on the radar and the map only in a district in play (openDistricts in 12-story.js), so the ones far
// from what you are doing stay off it. Every payphone still answers when you walk up to it.
const phoneOpen = p => p.type !== 'phone' || !G.open || G.open.has(poiDistrict(p).id);
function drawRadar() {
  const c = UI.radar, s = 300, R = s / 2, v = P.veh, mk2 = MAPS / TILE;
  // once they have searched for you it stays wide enough for the ring until the heat is gone
  const wide = G.heat.level > 0 ? Math.min(5600, G.heat.cap * 2.15) : 0;
  UI.rz = lerp(UI.rz || 1900, Math.max(wide, v ? lerp(2100, 4200, clamp(Math.abs(v.speed) / 560, 0, 1)) : 1700), wide ? 0.025 : 0.05);
  const sc = s / UI.rz;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.deep; c.fillRect(0, 0, s, s);
  c.save(); c.translate(R, R); c.scale(sc / mk2, sc / mk2); c.translate(-P.x * mk2, -P.y * mk2); c.imageSmoothingEnabled = true; c.drawImage(mapCv, 0, 0); c.drawImage(fogLayer(), 0, 0); c.restore();
  const X = x => R + (x - P.x) * sc, Y = y => R + (y - P.y) * sc;
  for (const d of W.districts) if (S.districts[d.id].owned) { c.fillStyle = ROUTE + '57'; districtPath(c, d, X, Y); c.fill(); }
  mapSearch(c, X, Y, sc, 4);
  drawMapRoute(c, X, Y, 5);
  const edge = (x, y) => { let dx = X(x) - R, dy = Y(y) - R; const m = Math.max(Math.abs(dx), Math.abs(dy)); if (m > R - 12) { dx *= (R - 12) / m; dy *= (R - 12) / m; } return [R + dx, R + dy]; };
  const is = clamp(9 * 1900 / UI.rz, 5.5, 9);
  // during a job, what it has no use for is faint (mapFade in 12-mission.js)
  for (const p of W.pois) { if (hqHidden(p) || !phoneOpen(p)) continue; const px = X(p.x), py = Y(p.y); if (px < -10 || py < -10 || px > s + 10 || py > s + 10 || !fogSeen(p.x, p.y)) continue; c.globalAlpha = mapFade(p); poiIcon(c, p.type, px, py, is); }
  c.globalAlpha = mapFade();
  for (const r of W.ramps) { const px = X(r.x), py = Y(r.y); if (S.jumps[r.id] || px < 0 || py < 0 || px > s || py > s || !fogSeen(r.x, r.y)) continue; c.save(); c.translate(px, py); c.rotate(r.a); paperPoly(c, INK, 8, 0, -6, -7, -6, 7); paperPoly(c, RAMP_INK, 5, 0, -4, -4.5, -4, 4.5); c.restore(); }
  if (spotsOn()) for (const e of cardsHere()) { if (!e.spot || S.cards[e.c.id]) continue; const px = X(e.spot.x), py = Y(e.spot.y); if (px > -10 && py > -10 && px < s + 10 && py < s + 10) poiIcon(c, 'photo', px, py, is); }   // over the fog too
  c.globalAlpha = 1;
  mapPolice(c, X, Y, sc, 6);   // before you are wanted too (09-police.js)
  if (G.heat.level > 0) {
    const on = Math.floor(G.time * 5) % 2;
    if (G.heli) { const [hx, hy] = edge(G.heli.x, G.heli.y); c.strokeStyle = on ? '#ff3b30' : '#4d8dff'; c.lineWidth = 3; c.beginPath(); c.arc(hx, hy, 8, 0, TAU); c.moveTo(hx - 11, hy); c.lineTo(hx + 11, hy); c.moveTo(hx, hy - 11); c.lineTo(hx, hy + 11); c.stroke(); }
  }
  for (const u of G.vehicles) if (u.npc && u.ai && (u.ai.kind === 'racer' || u.ai.kind === 'chaser') && !u.wreck) { c.fillStyle = INK; c.beginPath(); c.arc(X(u.x), Y(u.y), 6.5, 0, TAU); c.fill(); c.fillStyle = u.ai.kind === 'racer' ? '#7fd4ff' : '#ff5a4d'; c.beginPath(); c.arc(X(u.x), Y(u.y), 4.5, 0, TAU); c.fill(); }
  const blip = (x, y, col, r) => { const [bx, by] = edge(x, y); c.fillStyle = INK; c.beginPath(); c.arc(bx, by, r + 3, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); };
  const lead = visibleLead(); if (lead) blip(lead.poi.x, lead.poi.y, ROUTE, 6);
  if (G.waypoint) { c.globalAlpha = G.quest ? 0.4 : 1; blip(G.waypoint.x, G.waypoint.y, '#ffffff', 6); c.globalAlpha = 1; }   // it waits while a job is on (stepGps)
  if (G.quest) for (const m of G.quest.markers) blip(m.e ? m.e.x : m.x, m.e ? m.e.y : m.y, jobMarkerColor(m.k), m.dim ? 4 : 7 + Math.sin(G.time * 6) * 1.5);
  c.save(); c.translate(R, R); c.rotate(P.a); c.fillStyle = INK; c.beginPath(); c.moveTo(15, 0); c.lineTo(-11, -11); c.lineTo(-5, 0); c.lineTo(-11, 11); c.closePath(); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(11, 0); c.lineTo(-7, -7); c.lineTo(-3, 0); c.lineTo(-7, 7); c.closePath(); c.fill(); c.restore();
}

// ---- panels -----------------------------------------------------------------
function openPanel(kind, poi, tab, more) {
  UI.panel = Object.assign({ kind, poi: poi || null, tab: tab || 'map' }, more);
  G.paused = true; G.dirty = 2; IN.k = {}; IN.mdown = false;
  $('overlay').hidden = false; renderPanel(); sfx('ui'); focusPanel();
}
// Keyboard focus goes to the button marked .go, else the first button. Not on touch: it would pop up an outline.
function focusPanel() { if (IN.touch) return; const p = $('panel'), f = p.querySelector('.go') || p.querySelector('button:not(.x)'); if (f) f.focus({ preventScroll: true }); }
// A panel can carry `then`, which runs once when it closes (the tutorial uses it to start the welcome tips).
function closePanel() { const pn = UI.panel; UI.panel = null; G.paused = false; hushVoice(); $('overlay').hidden = true; IN.hit = {}; cv.focus && cv.focus(); if (pn && pn.then) pn.then(); }
// What's new and the Credits (src/00-version.js), from the foot of the title card and of the pause menu. The last
// version read in What's new is kept under its own key, outside the save, and What's new is marked New until this
// one has been read. A player with no save has nothing to catch up on: their first look counts as read.
const VERSION_KEY = 'hotwire-bay-2-version-v1';
function versionIsNew() {
  try {
    const seen = localStorage.getItem(VERSION_KEY);
    if (seen === VERSION) return false;
    if (seen) return true;
    const played = localStorage.getItem(SAVE_KEY) != null;
    if (!played) localStorage.setItem(VERSION_KEY, VERSION);
    return played;
  } catch (e) { return false; }
}
const newsLabel = () => 'v' + VERSION + ' · What’s new' + (versionIsNew() ? '<span class="new-pill">New</span>' : '');
const mdLinks = s => esc(s).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
const fmtDay = d => { const p = d.split('-'); return +p[2] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[p[1] - 1] + ' ' + p[0]; };
// `back` runs when the panel closes: from the pause menu it opens the menu again, on the title it gives the focus back.
function openInfo(kind, back) {
  if (kind === 'changelog') {
    try { localStorage.setItem(VERSION_KEY, VERSION); } catch (e) { /* storage may be unavailable */ }
    $('btnNews').innerHTML = newsLabel();
  }
  openPanel(kind, null, null, { then: back || null });
}
function openPoi(poi) {
  if (poi.type === 'precinct') { toast(G.heat.level ? 'Walking into a precinct while wanted is a bold plan.' : 'The desk sergeant ignores you. For now.'); return; }
  if (poi.type === 'contact' && W.districts[poi.d].campaign === 'capital' && !S.campaign.listed) {
    S.campaign.listed = true; saveGame();
  }
  openPanel(poi.type === 'contact' || poi.type === 'phone' || poi.type === 'race' ? 'jobs' : poi.type, poi);
  placeVoice(poi);   // whoever is there says something (15-voices.js)
}
const head = (eyebrow, title, sub, lead) => '<header>' + (lead || '') + '<div><div class="eyebrow">' + esc(eyebrow) + '</div><h2>' + esc(title) + '</h2>' + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div><button class="x" data-act="close" aria-label="Close">&times;</button></header>';
const foot = () => '<footer><span>Cash <b>' + fmtCash(S.cash) + '</b></span><span>Rank ' + S.rank + ' · ' + esc(rankName()) + '</span></footer>';
const row = (title, desc, btn) => '<div class="row"><div><h3>' + title + '</h3><p>' + desc + '</p></div>' + btn + '</div>';
const btn = (label, act, arg, off, cls) => '<button class="btn ' + (cls || '') + '" data-act="' + act + '" data-arg="' + (arg == null ? '' : arg) + '"' + (off ? ' disabled' : '') + '>' + label + '</button>';
// A face in a panel: head and shoulders of a district's contact, cut from the portrait. mood follows trust.
// Work that comes from no face (a payphone, the speedway, a landmark) shows its map sign instead.
const FACE_BG = [ROUTE, '#aad8c9', '#f3b298', '#b0d7ed', '#c9cee9', '#c6d99d'];
const moodOf = d => (S.districts[d.id].owned ? 2 : Math.min(2, trust(d)));
const face = (d, mood, cls) => '<canvas class="face' + (cls ? ' ' + cls : '') + '" data-face="' + d.id + '" data-mood="' + (mood == null ? moodOf(d) : mood) + '" style="background:' + FACE_BG[d.id % FACE_BG.length] + '" width="10" height="10" aria-hidden="true"></canvas>';
const dots = (n, max) => '●'.repeat(n) + '○'.repeat(max - n);
// How hard a district is, as a word and pips (d.diff, 1 to 4).
const diffTag = d => '<span class="diff" title="Difficulty: ' + DIFF[d.diff] + '">' + DIFF[d.diff] + ' <i aria-hidden="true">' + dots(d.diff, 4) + '</i></span>';
// A gang takeover as three parts, in the order they are usually done: pull, the contact's big job and the safehouse
// (takeoverState). The meter fills a part when it is done (pull as it grows) and marks the one you are on
// in yellow, and takeoverNext names that one only: the panels say one thing to do, not the whole checklist.
const takeoverOn = t => (!t.inf ? 0 : !t.big ? 1 : !t.safe ? 2 : -1);
function takeoverMeter(d) {
  const t = takeoverState(d), inf = S.districts[d.id].inf, on = takeoverOn(t);
  const parts = [[t.inf, 'Pull ' + inf + '%', inf], [t.big, 'Big job: ' + DKIND[d.key].bigTitle], [t.safe, 'Safehouse']];
  return '<span class="parts" role="img" aria-label="Takeover: ' + parts.filter(p => p[0]).length + ' of 3 parts done">'
    + parts.map((p, i) => '<i class="' + (p[0] ? 'done' : i === on ? 'on' : '') + '" title="' + esc(p[1]) + '"><b' + (!p[0] && p[2] ? ' style="width:' + p[2] + '%"' : '') + '></b></i>').join('') + '</span>';
}
function takeoverNext(d) {
  const t = takeoverState(d), who = esc(firstName(d));
  switch (takeoverOn(t)) {
    case 0: return 'Run jobs for ' + who + ' · pull ' + S.districts[d.id].inf + '% of 100%';
    case 1: return who + '’s big job · ' + esc(DKIND[d.key].bigTitle);
    case 2: return 'Buy the safehouse · ' + fmtCash(safePrice(d));
    default: return 'Launch the takeover from ' + who;
  }
}
// A row of the Districts tab and of the leads to choose from. Your path comes first, larger, with the next step of its
// takeover; any other district still to take can be followed instead (S.campaign.focus, which leadDistrict reads).
function districtRow(D, lead) {
  const s = S.districts[D.id], K = DKIND[D.key], begun = s.inf > 0 && !s.owned && !D.campaign;
  const end = lead ? '' : s.owned ? '<span class="tag own">Yours</span>' : btn('Follow lead', 'follow', D.id, false, UI.panel.kind === 'leads' ? 'primary' : '');
  const offer = !!UI.panel && UI.panel.kind === 'leads';   // the leads to choose from: shorter
  let body = (lead ? '<div class="eyebrow">Your path</div>' : '') + '<h3>' + esc(D.name) + ' <em>' + (D.campaign ? DISTRICT_STORY[D.campaign] : esc(D.kind)) + '</em>' + (s.owned ? '' : diffTag(D)) + '</h3>';
  if (offer) body += '<p>' + esc(D.campaign ? storyDescription(D) : 'Take it from ' + D.gang.name + ' with ' + D.contact.name + '.') + '</p>' + (D.campaign ? '' : '<p>Holding it: ' + esc(K.perkText) + '</p>') + (begun ? takeoverMeter(D) : '');
  else if (D.campaign) body += '<p>' + esc(storyDescription(D)) + '</p><p>' + esc(K.perkText) + '</p>';
  else if (s.owned) body += '<p>Yours. Pays ' + fmtCash(takeOf(D)) + ' every morning.</p><p>You hold: <b>' + esc(K.perk) + '</b>. ' + esc(K.perkText) + '</p>';
  else body += '<p>Run by ' + esc(D.gang.name) + '. Contact: ' + esc(D.contact.name) + ' (' + TRUST[trust(D)].toLowerCase() + ').</p>'
    + (lead ? '<p class="next">Next: ' + takeoverNext(D) + '</p>' : '') + '<p>Holding it: <b>' + esc(K.perk) + '</b>. ' + esc(K.perkText) + '</p>' + (lead || begun ? takeoverMeter(D) : '');
  return '<div class="row drow' + (lead ? ' lead' : '') + '">' + face(D, null, lead ? '' : 'sm') + '<div>' + body + '</div>' + end + '</div>';
}
// A setting: every choice as a button, the one in force pressed, so a click goes where it says instead of round a
// cycle. Each answers to the action 'set' with KEY:VALUE (setOption).
const seg = (key, opts, cur, label) => '<div class="seg" role="group"' + (label ? ' aria-label="' + label + '"' : '') + '>' + opts.map(([v, t]) => '<button class="pick' + (v === cur ? ' on' : '') + '" data-act="set" data-arg="' + key + ':' + v + '" aria-pressed="' + (v === cur) + '">' + t + '</button>').join('') + '</div>';
const onOff = (key, on, label, yes, no) => seg(key, [['1', yes || 'On'], ['0', no || 'Off']], on ? '1' : '0', label);
const ZOOMS = { close: 1.3, normal: 1, wide: 0.75 };
const levels = () => VOL_NAMES.map((t, i) => [String(i), t]);   // a volume: Off and four steps (VOL in 15-audio.js, which loads after this file)
function setOption(k, val) {
  const on = val === '1';
  if (k === 'sound') { S.sound = on; auMute(); }
  else if (k === 'music') { const n = +val; S.music = n > 0; if (n > 0) S.radioVol = n; auMute(); if (S.music && P.veh) startRadio(); else stopRadio(); }   // Off, or a level, which switches it on
  else if (k === 'fx') { S.fxVol = +val; auMute(); }
  else if (k === 'satnav') { S.satnav = on; if (on) navLoad(); }
  else if (k === 'rumble') { S.rumble = +val; if (S.rumble) rumble(0.8, 0.6, 260, true); else rumbleStop(); }   // a jolt to show how much
  else if (k === 'trig') S.trig = +val;   // a PS5 controller's (11-ps5.js), these five
  else if (k === 'lights') S.lights = on;
  else if (k === 'tilt') S.tilt = on;
  else if (k === 'padfx') { S.padFx = +val; dsSpeaker(S.padFx > 0); }
  else if (k === 'padvol') { S.padVol = +val; dsVol(); dsSpeaker(true); }   // and a sound, to hear how loud
  else if (k === 'zoom' && ZOOMS[val]) setZoom(ZOOMS[val]);
  else if (k === 'depth') { S.depth = on; G.depthK = on ? 1 : 0; }
  else if (k === 'grain') setPaperGrain(val);
  G.dirty = 3;   // the street behind the pause menu shows the change
}
const faceMe = () => '<canvas class="face" data-face="me" style="background:var(--sun)" width="10" height="10" aria-hidden="true"></canvas>';
const faceSign = type => '<canvas class="face" data-face="' + type + '" style="background:var(--paper)" width="10" height="10" aria-hidden="true"></canvas>';
function paintFaces(t) {
  const list = $('panel').querySelectorAll('canvas.face');
  for (const cvs of list) {
    const w = cvs.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2), key = cvs.dataset.face;
    if (!w) continue;
    if (cvs.width !== Math.round(w * dpr)) cvs.width = cvs.height = Math.round(w * dpr);
    const c = cvs.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, w);
    if (isNaN(+key) && key !== 'me') { poiIcon(c, key, w / 2, w / 2, w * 0.3); continue; }
    const k = w / 88; c.translate(w / 2, 2.5 * k); c.scale(k, k);
    if (key === 'me') portrait(c, S.look, t, 1); else portrait(c, contactLook(W.districts[+key]), t + key * 1.37, +cvs.dataset.mood);
  }
  return list.length > 0;
}
// One loop animates whatever the open panel shows that moves: the wardrobe preview, and faces that breathe and blink.
function panelAnim() {
  cancelAnimationFrame(UI.anim); UI.anim = 0;
  if (!UI.panel || $('overlay').hidden) return;
  const t = performance.now() / 1000, look = UI.panel.kind === 'look';
  if (look) drawLook(t);
  if (paintFaces(t) || look) UI.anim = requestAnimationFrame(panelAnim);
}
const carLine = r => { const u = r.up, bits = Object.keys(UPGRADES).filter(k => u[k]).map(k => UPGRADES[k].name + ' ' + u[k]); return (COLOR_NAME[r.color] ? COLOR_NAME[r.color] + ' · ' : '') + (bits.length ? bits.join(' · ') : 'stock'); };

function renderPanel() {
  const pn = UI.panel, poi = pn.poi, d = poi ? poiDistrict(poi) : null, where = poi ? (poi.d >= 0 ? d.name : 'County') : '', el = $('panel');
  let h = '';
  $('overlay').className = pn.kind === 'brief' ? 'soft' : pn.kind === 'step' ? 'dim' : '';
  el.className = 'card ' + ({ jobs: 'caution-top', win: 'green-top', tutorial: 'green-top', look: 'green-top', retry: 'caution-top', intro: 'green-top', brief: 'brief', step: 'brief step', motel: 'green-top', safehouse: 'green-top', pause: 'blue-top pause-menu', postcard: 'postcard' }[pn.kind] || 'blue-top');
  if (pn.kind === 'respec') h += respecHtml(pn);
  else if (pn.kind === 'train') {
    const cost = perkPrices[S.trained];
    h += head('Safehouse · Training', 'Buy one perk point?', 'Training ' + (S.trained + 1) + ' of 3 in this county.') + '<div class="body">'
      + row('Cash left', fmtCash(S.cash - cost), '') + '<div class="menu">' + btn('Cancel', 'close') + btn('Buy for ' + fmtCash(cost), 'trainpoint', '', S.cash < cost, 'primary') + '</div></div>';
  } else if (pn.kind === 'bonus') {
    h += head('Mastermind', 'Choose your bonus', 'Your contact came through. You can decide later under Perks.') + '<div class="body">'
      + row('Cash', 'Paid straight away.', btn('Take $3,000', 'reward', 'cash', false, 'primary'))
      + row('Perk point', 'Spend it in any category.', btn('Take 1 point', 'reward', 'point', false, 'primary')) + '</div>';
  } else if (pn.kind === 'deed') {
    h += head('District deed', d.name, 'Free Enterprise Zone · Sale of the entire district') + '<div class="body">'
      + row('Asking price', fmtCash(DEED_PRICE), '') + row('After purchase', fmtCash(Math.max(0, S.cash - DEED_PRICE)) + ' in your pocket. The district pays a morning take.', '')
      + btn('Sign for ' + fmtCash(DEED_PRICE), 'signdeed', '', S.cash < DEED_PRICE || S.districts[d.id].owned, 'primary') + '</div>';
  } else if (pn.kind === 'jobs') {
    const ds = S.districts[d.id], contact = poi.type === 'contact', race = poi.type === 'race', offers = boardOffers(poi);
    if (race) h += head('Race meet · ' + where, poi.name, 'Three classes, five laps. Run them as often as you like.');
    else h += head(contact ? 'Contact · ' + d.name : 'Payphone · ' + where, contact ? d.contact.name : 'A voice with work', contact ? (d.campaign ? DISTRICT_STORY[d.campaign] : firstName(d) + ' ' + d.contact.trade + ' and needs a driver.') : 'One gig per call. Pays a little extra, earns a little less pull.');
    h += '<div class="body">';
    if (!race && (!contact || introMeet(poi))) h += '<div class="pull"><span>' + (ds.owned ? 'You run ' + esc(d.name) : 'Your pull in ' + esc(d.name) + ': ' + ds.inf + '%') + '</span><i class="meter"><b style="width:' + ds.inf + '%"></b></i></div>';
    if (introMeet(poi)) {
      const q = G.quest, first = esc(firstName(d));
      h += '<div class="who">' + face(d, 0) + '<p class="story"><b>Stranger</b>“So you are the new driver. Show me. This parcel is illegal and the police know about it, so they come for you the moment you take it. Lose them first. Then take it across town.”</p></div>'
        + '<article class="offer big"><div class="otop"><span class="chip">First day</span><span class="pay">' + fmtCash(q.cash) + '</span></div><h3>An illegal parcel</h3><p><b>First</b> lose the police. <b>Then</b> deliver the parcel.</p><p>Every job pays three things. <b>Cash</b> buys cars, weapons and safehouses. <b>Reputation</b> raises your rank. <b>Pull</b> is your hold on ' + first + '’s district, shown by the bar above.</p>'
        + '<div class="obot"><span>' + (q.cash ? '+' + q.xp + ' rep · +' + q.inf + '% pull' : 'A second first day pays nothing') + '</span>' + btn('Take the parcel', 'introgo', '', false, 'primary go') + '</div></article></div>';
      el.innerHTML = pbHtml(h + foot()); panelAnim(); return;
    }
    if (contact) { el.innerHTML = pbHtml(h + boardHtml(d, poi) + '</div>' + foot()); panelAnim(); return; }
    if (G.quest) h += '<div class="note">You are already on a job: <b>' + esc(G.quest.title) + '</b>. ' + btn('Walk away from it', 'abandon', '', false, 'ghost') + '</div>';
    if (!offers.length) h += '<p class="empty">Nothing else right now. Finish the job you took and there will be more.</p>';
    for (const o of offers) h += '<article class="offer"><div class="otop"><span class="chip">' + esc(o.label) + (o.own ? ' · ' + esc(firstName(d)) + '’s trade +' + Math.round(o.own * 100) + '%' : '') + '</span><span class="pay">' + fmtCash(o.cash) + '</span></div><h3>' + esc(o.title) + '</h3><p>' + esc(o.text) + '</p><div class="obot"><span>+' + o.xp + ' rep' + (o.inf ? ' · +' + o.inf + '% pull' : '') + ' · about ' + (o.travel / 10000).toFixed(1) + ' km</span>' + btn(race ? 'Enter' : 'Take job', 'take', o.id, !!G.quest || (race && !P.veh), 'primary') + '</div></article>';
    if (race && !P.veh) h += '<p class="empty">Bring a car onto the marker to enter.</p>';
    h += '</div>';
  } else if (pn.kind === 'hardware') {
    h += head('Hardware · ' + where, poi.name, 'Nails, rope, and a back room.') + '<div class="body">';
    for (const id of WORDER.slice(1)) {
      const w = WEAPONS[id], own = S.weapons[id] || (id === 'pistol' && S.perks.backup);
      if (own && w.melee) h += row(w.name, 'Yours.', btn('Owned', 'x', '', true));
      else if (own) h += row(w.name + ' <em>' + S.ammo[id] + (id === 'grenade' ? '' : ' rounds') + '</em>', '+' + Math.round(w.pack * (1 + 0.25 * S.perks.deep)) + (id === 'grenade' ? ' grenades' : ' rounds'), btn((id === 'grenade' ? 'More ' : 'Ammo ') + fmtCash(gearPrice(id, w.ammoPrice)), 'ammo', id, S.cash < gearPrice(id, w.ammoPrice)));
      else h += row(w.name, S.rank < w.rank ? 'They do not know you well enough. Rank ' + w.rank + '.' : w.melee ? 'Never runs dry.' : 'Comes with ' + w.pack + (id === 'grenade' ? '.' : ' rounds.'), btn('Buy ' + fmtCash(gearPrice(id, w.price)), 'buyw', id, S.rank < w.rank || S.cash < gearPrice(id, w.price), 'primary'));
    }
    h += row('Body armor <em>' + Math.round(armorNow()) + '/100</em>', 'Soaks most of the damage until it is gone.', btn('Buy ' + fmtCash(gearPrice('armor', 400)), 'armor', '', armorNow() >= 100 || S.cash < gearPrice('armor', 400)));
    h += '</div>';
  } else if (pn.kind === 'garage') {
    const v = P.veh, fix = v ? price(Math.ceil((v.maxHp - v.hp) * 1.6)) : 0, spray = price(180 + 140 * G.heat.level);
    h += head('Garage · ' + where, poi.name, 'New colour, new numbers, no questions.') + '<div class="body">';
    if (!v) h += '<p class="empty">Bring a car onto the marker.</p>';
    else {
      h += row('Repair the ' + esc(v.t.name), 'Condition ' + Math.ceil(v.hp / v.maxHp * 100) + '%', btn(fix ? 'Repair ' + fmtCash(fix) : 'No damage', 'fix', '', !fix || S.cash < fix));
      h += row('Respray and swap plates', G.heat.level ? (G.heat.seen ? 'Not while the police can see you drive in.' : 'Clears your heat on the spot.') : 'You are not wanted. Purely cosmetic.', btn('Respray ' + fmtCash(spray), 'spray', '', G.heat.seen || S.cash < spray, G.heat.level ? 'primary' : ''));
    }
    h += '</div>';
  } else if (pn.kind === 'modshop') {
    const v = P.veh;
    h += head('Speed shop · ' + where, poi.name, 'They do not ask where the car came from.') + '<div class="body">';
    if (!v) h += '<p class="empty">Bring a car onto the marker. Upgrades stay with the car, so keep it in a safehouse garage.</p>';
    else if (isCop(v)) h += '<p class="empty">They will not touch a police car.</p>';
    else if (v.t.pedal) h += '<p class="empty">Nothing in this shop bolts onto a bicycle. Your legs are the upgrade.</p>';
    else {
      h += '<p class="empty">Working on your ' + esc(v.t.name) + '. Upgrades stay with this car. Park it in a safehouse garage to keep it.</p>';
      for (const id in UPGRADES) { const lv = v.up[id], cost = upPrice(v, id), no = id === 'nos' && v.t.ev; h += row((id === 'eng' && v.t.ev ? 'Motor' : UPGRADES[id].name) + ' <em>' + dots(lv, 3) + '</em>', no ? 'Nitro needs an engine that burns something. This one has a battery.' : UPGRADES[id].desc + '.', btn(no ? 'Not for electric' : lv >= 3 ? 'Maxed' : 'Fit ' + fmtCash(cost), 'upg', id, no || lv >= 3 || S.cash < cost, 'primary')); }
    }
    h += '</div>';
  } else if (pn.kind === 'dealer') {
    h += head('Car and bike dealer · ' + where, poi.name, 'Paperwork included. It is even real.') + '<div class="body">';
    for (const [type, rank] of DEALER_STOCK) { const t = VTYPES[type], cost = price(t.value * 5 + 500); h += row(t.name, S.rank < rank ? 'For customers they know. Rank ' + rank + '.' : Math.round(t.max * 0.36) + ' km/h · ' + (t.ev ? 'electric, no gear changes · ' : t.gears ? t.gears + ' gears · ' : '') + (t.bike ? 'two wheels, no doors' : t.off >= 0.85 ? 'good off road' : t.grip >= 8.5 ? 'sharp handling' : t.hp >= 140 ? 'takes a beating' : 'gets you there') + '.', btn('Buy ' + fmtCash(cost), 'buycar', type, S.rank < rank || S.cash < cost, 'primary')); }
    h += '</div>';
  } else if (pn.kind === 'clinic') {
    const cost = price(Math.ceil((P.maxHp - P.hp) * 1.2));
    h += head('Clinic · ' + where, poi.name, 'Cash only. They have seen worse.') + '<div class="body">' + row('Get patched up', 'Health ' + Math.ceil(P.hp) + ' of ' + P.maxHp, btn(cost ? 'Heal ' + fmtCash(cost) : 'You are fine', 'heal', '', !cost || S.cash < cost, 'primary')) + '</div>';
  } else if (pn.kind === 'chop') {
    const v = P.veh, val = v ? chopValue(v) : 0, left = chopMax() - S.chopN;
    h += head('Chop shop · ' + where, poi.name, 'Paying extra today for: ' + VTYPES[G.hotType].name) + '<div class="body">';
    if (!v) h += '<p class="empty">Drive a car onto the marker to sell it.</p>';
    else if (!val) h += '<p class="empty">Nobody buys a ' + esc(v.t.name) + '. Too many questions.</p>';
    else h += row('Sell the ' + esc(v.t.name), 'Condition ' + Math.ceil(v.hp / v.maxHp * 100) + '%' + (v.type === G.hotType ? ' · on today’s list, pays 2.5×' : '') + ' · ' + left + ' more today', btn(left > 0 ? 'Sell ' + fmtCash(val) : 'Lot is full', 'sell', '', left <= 0, 'primary'));
    h += '</div>';
  } else if (pn.kind === 'motel') {
    const cost = price(150);
    h += head('Motel · ' + where, poi.name, 'Clean sheets, thin walls, no register.') + '<div class="body">' + row('Take a room until morning', 'Full health, heat gone, game saved.' + (G.heat.seen ? ' Not with the police watching the door.' : ''), btn('Rest ' + fmtCash(cost), 'rest', cost, G.heat.seen || !!G.quest || S.cash < cost, 'primary')) + '</div>';
  } else if (pn.kind === 'safehouse') {
    const own = S.safe[d.id], cost = safePrice(d), v = P.veh;
    h += head('Safehouse · ' + d.name, poi.name, own ? 'Yours. The lock even works.' : 'For sale by a motivated owner.') + '<div class="body">';
    if (!own) h += row('Buy this place', 'A bed, a garage and somewhere to lie low.' + (d.campaign ? '' : ' You need one here before you can take ' + esc(d.name) + '.'), btn('Buy ' + fmtCash(cost), 'buysafe', '', S.cash < cost, 'primary'));
    else {
      if (!v) h += row('Rest until morning', 'Full health, heat gone, game saved.' + (G.heat.seen ? ' Not with the police watching the door.' : ''), btn('Rest', 'rest', 0, G.heat.seen || (!!G.quest && !introRest()), 'primary' + (introRest() ? ' go' : '')));
      if (!v) h += row('Wardrobe', 'Change your build, hair and clothes.', btn('Open', 'wardrobe'));
      h += '<p class="label">Garage · ' + S.garage.length + ' of ' + garageMax() + ' · shared by all your safehouses</p>';
      if (v) h += row('Store the ' + esc(v.t.name), carLine(carRecord(v)) + '. It will be here, or at any other safehouse you own.', btn('Store', 'store', '', S.garage.length >= garageMax() || v.t.boat || isCop(v) || !!v.q, 'primary'));
      if (!S.garage.length) h += '<p class="empty">Empty. Drive a car onto the marker to keep it.</p>';
      S.garage.forEach((r, i) => { h += row(esc(VTYPES[r.type].name), carLine(r) + ' · condition ' + Math.ceil(r.hp / (VTYPES[r.type].hp * (1 + 0.25 * r.up.arm)) * 100) + '%', btn('Take out', 'takecar', i, !!v)); });
      h += perkHomeRows(poi);
    }
    h += '</div>';
  } else if (pn.kind === 'event') {
    const ev = W.events[poi.ev], rec = medalOf(ev), v = P.veh, wrong = !!v && !!v.t.boat !== (ev.need === 'boat');
    h += head('Landmark event · ' + W.sites[ev.site].name, ev.title, rec.medal ? MEDALS[rec.medal].name + ' medal · best ' + fmtLap(rec.best) : rec.best ? 'Best ' + fmtLap(rec.best) + ' · no medal yet' : 'No time set yet.') + '<div class="body"><p class="empty">' + esc(ev.text) + '</p>';
    for (let m = 3; m >= 1; m--) h += row(MEDALS[m].name + ' <em>' + fmtLap(ev.par[m - 1]) + ' or better</em>', rec.medal >= m ? 'Won.' : fmtCash(MEDALS[m].cash) + ' and ' + MEDALS[m].xp + ' rep, the first time you reach it.', '<span class="tag ' + (rec.medal >= m ? 'own' : '') + '">' + (rec.medal >= m ? 'Won' : 'Open') + '</span>');
    h += '<div class="menu">' + btn(rec.best ? 'Run it again' : 'Start', 'event', '', !!G.quest || wrong, 'primary go') + '</div>';
    if (G.quest) h += '<p class="empty">Finish or abandon the job you are on first.</p>'; else if (wrong) h += '<p class="empty">' + (ev.need === 'boat' ? 'This one is run by boat.' : 'This one needs wheels.') + '</p>';
    h += '</div>';
  } else if (pn.kind === 'status') {
    const tabs = [['map', 'Map'], ['city', 'Districts'], ['perks', 'Perks'], ['record', 'Record'], ['cards', 'Postcards' + (cardsUnread() ? '<span class="new-pill">New</span>' : '')], ['help', 'Controls']];
    h += head('Day ' + S.day + ' · seed ' + W.seedText, 'Hotwire Bay 2', 'Rank ' + S.rank + ' · ' + rankName() + ' · ' + S.xp + ' rep' + (S.rank < RANKS.length ? ' (next at ' + RANKS[S.rank][0] + ')' : ''), faceMe());
    h += '<nav class="tabs">' + tabs.map(t => '<button data-act="tab" data-arg="' + t[0] + '" class="' + (pn.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</nav><div class="body">';
    if (pn.tab === 'map') h += '<div class="maptools">' + btn('Whole county', 'mapmode', 'region', false, UI.mapMode === 'region' ? 'on' : '') + btn('Around me', 'mapmode', 'local', false, UI.mapMode === 'local' ? 'on' : '') + '<span>' + (IN.pad ? 'The right stick moves a pointer, and ' + pb('S') + ' sets a waypoint under it, or clears one.' : 'Click the map to set a waypoint. Click it again to clear.') + (G.quest && G.waypoint ? ' Your waypoint waits until the job is done.' : '') + ' Faded parts are places you have not been yet.</span></div><div class="mapwrap"><canvas id="bigmap"></canvas></div><p class="legend">' + ['contact', 'safehouse', 'garage', 'modshop', 'hardware', 'clinic', 'chop', 'dealer', 'motel', 'race', 'event', 'photo', 'hq'].map(t => '<span><canvas class="ico" data-ico="' + t + '" width="36" height="36"></canvas>' + POI[t].label + '</span>').join('') + '</p>';
    else if (pn.tab === 'city') {
      const cur = S.intro ? leadDistrict() : null;   // the lead comes after the first day
      h += cur ? districtRow(cur, true) : noLead() ? '<p class="empty">Choose a lead to follow. It becomes your path until you hold the district or choose another. Take them in any order: the easiest come first.</p>' : '';
      const held = d => S.districts[d.id].owned;
      for (const D of W.districts.slice().sort((a, b) => held(a) - held(b) || byEase(a, b))) if (D !== cur) h += districtRow(D, false);   // easiest first, and those you hold at the end
    } else if (pn.tab === 'perks') {
      h += perkList(pn);
    } else if (pn.tab === 'record') {
      const st = S.stats, own = S.districts.filter(x => x.owned).length;
      const rows = [['Districts held', own + ' of ' + W.districts.length], ['Hidden tapes found', S.tapes.filter(Boolean).length + ' of ' + W.tapes.length], ['Stunt jumps landed', S.jumps.filter(Boolean).length + ' of ' + W.ramps.length], ['Landmark medals', W.events.filter(e => medalOf(e).medal).length + ' of ' + W.events.length + ' · ' + W.events.filter(e => medalOf(e).medal === 3).length + ' gold'], ['Postcards', cardsGot() + ' of ' + cardsHere().length], ['Jobs done', st.jobs], ['Jobs failed', st.failed], ['Races won', st.wins], ['Heists pulled', st.heists], ['Cab fares', st.fares], ['Money earned', fmtCash(st.earned)], ['Best style chain', Math.round(st.bestChain)], ['Longest jump', Math.round(st.air / 10) + ' m'], ['Cars taken', st.stolen + st.jacked], ['Cars sold for parts', st.sold], ['Cars wrecked', st.wrecked], ['Street furniture flattened', st.smashed], ['Distance driven', (st.dist / 10000).toFixed(1) + ' km'], ['Of that, by boat', (st.sea / 10000).toFixed(1) + ' km'], ['Helicopters brought down', st.helis], ['Escapes from the police', st.escapes], ['Times booked', st.busts], ['Times knocked out', st.kos], ['People who will not be testifying', st.kills]];
      h += '<dl class="stats">' + rows.map(r => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('') + '</dl>';
    } else if (pn.tab === 'cards') {
      // the rack: a card you have opens when pressed, and a place not taken yet is a blank that names nothing
      const list = cardsHere(), n = cardsGot();
      h += '<p class="empty">' + (n === list.length ? 'You have every postcard this county has: <b>' + n + '</b>.' : n ? 'You have <b>' + n + '</b> of the <b>' + list.length + '</b> postcards this county has.' : 'This county has <b>' + list.length + '</b> postcards, and you have none yet.')
        + (n < list.length ? (spotsOn() ? ' A camera on the map marks each place still to take. Go there, slow down and ' + sayFor('tap PHOTO', 'press F', 'press ' + pb('W')) + ' to take its picture.' : ' Once your first day is done, a camera on the map marks each place.') : '') + '</p><div class="rack">'
        + list.map(e => (S.cards[e.c.id]
          ? '<button class="rackcard" data-act="postcard" data-arg="' + e.c.id + '"><img src="' + cardSrc(e.c) + '" alt="" width="1200" height="675" loading="lazy"><span>' + esc(e.c.name) + (S.cardNew[e.c.id] ? '<span class="new-pill">New</span>' : '') + '</span></button>'
          : '<div class="rackcard blank"><i aria-hidden="true">?</i><span>Not taken yet</span></div>')).join('') + '</div>';
    } else h += helpHtml();
    h += '</div>';
  } else if (pn.kind === 'postcard') {
    // the print on top, the written side under it: the note, and a postmark with the day it was got. Just taken
    // (`auto`), the print develops: dark at first, the colours coming up over a few seconds, as instant film does.
    const c = cardById(pn.card);
    h += '<div class="pc"><figure class="print"><img class="pcpic' + (pn.auto ? ' dev' : '') + '" src="' + cardSrc(c) + '" alt="' + esc(c.name) + ', as a paper model" width="1200" height="675"><figcaption>' + esc(c.name) + '</figcaption></figure>'
      + '<div class="pcback"><div class="pcnote"><p class="eyebrow">' + (pn.auto ? 'Snapped, and posted home' : 'A postcard home') + '</p><h2>' + esc(c.name) + '</h2><p class="pctext">' + esc(cardNote(c)) + '</p></div>'
      + '<div class="pcmark" aria-hidden="true">Day<b>' + S.cards[c.id] + '</b>posted</div></div></div>'
      + '<footer class="tutnav"><span>' + cardsGot() + ' of ' + cardsHere().length + ' postcards</span><span></span>' + btn(pn.auto ? 'Keep it' : 'Close', 'close', '', false, 'primary go') + '</footer>';
  } else if (pn.kind === 'pause') {
    // What to do on the left, the settings on the right, Save and quit last; on a phone, all in one column.
    const v = P.veh, cam = S.zoom > 1.12 ? 'close' : S.zoom < 0.9 ? 'wide' : 'normal', set = (label, ctl) => '<div class="set"><span>' + label + '</span>' + ctl + '</div>';
    const job = G.quest ? btn(G.quest.type === 'cab' ? 'End the cab shift' : 'Abandon the job', 'abandon') : v && v.type === 'taxi' ? btn('Start a cab shift', 'cab') : '';
    h += head('Paused', 'Hotwire Bay 2', 'Seed ' + W.seedText + ' · day ' + S.day, faceMe()) + '<div class="body pause">'
      + '<div class="acts' + (G.quest ? ' onjob' : '') + '">' + btn('Back to the street', 'close', '', false, 'primary') + (G.quest ? briefingHtml(G.quest) : '') + (G.quest ? '' : job) + btn('Map and status', 'status', 'map', false, 'half') + btn('Your look', 'wardrobe', '', false, 'half')
      + (G.quest ? '' : '<p class="label">Help</p>') + '<div class="help-actions">' + btn('Controls', 'status', 'help') + btn('How to play', 'tutorial') + (G.quest ? '' : btn('Play the first day again', 'introstart')) + '</div>' + (G.quest ? job : '') + '</div>'
      + '<div class="sets"><p class="label">Settings</p>' + set('Sound', onOff('sound', S.sound, 'Sound')) + set('Effects', seg('fx', levels(), String(S.fxVol), 'Sound effects volume'))
      + set('Radio', seg('music', levels(), String(S.music ? S.radioVol : 0), 'Car radio volume'))
      + (S.music && v && !v.t.pedal ? set('Station', btn(esc(carStation(v).name) + '<span aria-hidden="true"> ›</span>', 'station', '', false, 'small')) : '')
      + set('Sat-nav voice', onOff('satnav', S.satnav, 'Sat-nav voice')) + set('Camera', seg('zoom', [['close', 'Close'], ['normal', 'Normal'], ['wide', 'Wide']], cam, 'Camera'))
      + (PAD.seen && PAD.hap ? set('Vibration', seg('rumble', [['0', 'Off'], ['1', 'Light'], ['2', 'Full']], String(S.rumble), 'Controller vibration')) : '')   // once a controller has been used
      + (dsOffer() ? set('PS5 controller', btn((DS.dev ? 'Connected' : 'Enable features') + '<span aria-hidden="true"> ›</span>', 'ps5', '', false, 'small')) : '')
      + set('Buildings', onOff('depth', S.depth, 'Buildings', 'Raised', 'Flat'))
      + set('Paper grain', seg('grain', [['off', 'Off'], ['light', 'Light'], ['full', 'Full']], S.grain, 'Paper grain'))
      + '</div>' + btn('Save and quit', 'quit', '', false, 'quit') + '</div>'
      + '<footer class="verfoot">' + btn(newsLabel(), 'changelog', '', false, 'ghost') + btn('Credits', 'credits', '', false, 'ghost') + '</footer>';
  } else if (pn.kind === 'ps5') {
    h += ps5Head() + ps5Html(pn);
  } else if (pn.kind === 'leads') {   // the leads to choose from (12-story.js)
    const held = S.districts.filter(s => s.owned).length;
    h += head('Your path', held ? 'Where next?' : 'Pick a district to go for', 'The easiest come first. Any order works, and you can switch later.') + '<div class="body">' + leads().map(D => districtRow(D, false)).join('') + '</div><footer>' + btn('All districts', 'status', 'city') + '<span>' + held + ' of ' + W.districts.length + ' held</span></footer>';
  } else if (pn.kind === 'win') {
    h += head('Every district answers to you', 'The coast is yours', 'Day ' + S.day + ' · ' + S.stats.jobs + ' jobs · ' + fmtCash(S.stats.earned) + ' earned') + '<div class="body"><p>From the fishing village to downtown, nobody moves a crate, a car or a rumor without your cut. The county keeps running, and so can you. Jobs keep coming, the morning take keeps arriving, and there are still tapes and jumps out there.</p><div class="menu">' + btn('Keep playing', 'close', '', false, 'primary') + btn('Start over in a new county', 'quit') + '</div></div>';
  } else if (pn.kind === 'look') {
    const L = S.look;
    const sw = (key, list, what) => '<div class="sws">' + list.map((col, i) => '<button class="sw' + (L[key] === col ? ' on' : '') + '" style="background:' + col + '" data-act="look" data-arg="' + key + ':' + col + '" aria-label="' + what + ' ' + (i + 1) + '"' + (L[key] === col ? ' aria-pressed="true"' : '') + '></button>').join('') + '</div>';
    const pick = (key, list) => '<div class="picks">' + list.map(o => '<button class="pick' + (L[key] === o[0] ? ' on' : '') + '" data-act="look" data-arg="' + key + ':' + o[0] + '"' + (L[key] === o[0] ? ' aria-pressed="true"' : '') + '>' + o[1] + '</button>').join('') + '</div>';
    const sec = (t, body) => '<section><p class="label">' + t + '</p>' + body + '</section>';
    h += head('Wardrobe', 'Your look', 'Free to change, as often as you like.') + '<div class="body lookbody"><div class="lookpv"><canvas id="lookCv" width="10" height="10"></canvas></div><div class="lookopts">'
      + sec('Build', pick('build', [['slim', 'Slim'], ['mid', 'Average'], ['broad', 'Broad'], ['heavy', 'Heavy']]))
      + sec('Skin', sw('skin', SKIN, 'Skin tone'))
      + sec('Hair', pick('hair', [['short', 'Short'], ['long', 'Long'], ['bun', 'Bun'], ['tail', 'Ponytail'], ['afro', 'Afro'], ['mohawk', 'Mohawk'], ['mullet', 'Mullet'], ['bald', 'Bald']]) + (L.hair === 'bald' ? '' : sw('hairCol', HAIR, 'Hair colour')))
      + sec('Face', pick('beard', [['none', 'Shaved'], ['stubble', 'Stubble'], ['tache', 'Moustache'], ['full', 'Beard']]) + pick('specs', [['none', 'No glasses'], ['glasses', 'Glasses'], ['shades', 'Shades']]))
      + sec('Headwear', pick('hat', [['none', 'None'], ['cap', 'Cap'], ['beanie', 'Beanie'], ['brim', 'Sun hat']]) + (L.hat === 'none' ? '' : sw('hatCol', CLOTH, 'Headwear colour')))
      + sec('Top', pick('top', [['tee', 'T-shirt'], ['jacket', 'Jacket'], ['hoodie', 'Hoodie'], ['vest', 'Vest']]) + sw('topCol', CLOTH, 'Top colour'))
      + (L.top === 'jacket' || L.top === 'vest' ? sec('Shirt under it', sw('inner', CLOTH, 'Shirt colour')) : '')
      + sec('Trousers', sw('legs', LEGS, 'Trouser colour'))
      + sec('Shoes', sw('shoes', SHOES, 'Shoe colour'))
      + '</div></div><footer class="tutnav">' + btn('Surprise me', 'lookrnd', '', false, 'ghost') + '<span></span>' + btn('Done', 'close', '', false, 'primary go') + '</footer>';
  } else if (pn.kind === 'retry') {
    const r = G.retry, cp = r.cp, car = cp.car ? VTYPES[cp.car.type].name : '', down = P.dead;
    h += head(r.ev ? 'Event over' : 'Job failed', r.title, r.why || (down ? (P.deadKind === 'ko' ? 'You went down.' : 'You got booked.') : '')) + '<div class="body">'
      + row('Try again', 'Back to ' + (cp.hot ? 'the pickup' : cp.timed ? 'where the clock started' : 'where you took it') + (car ? ', in the ' + esc(car) : '') + ', with the health and ammo you had there. ' + (cp.hot ? 'The police will be after you again.' : 'The police forget you.'), btn('Retry', 'retry', '', false, 'primary go'))
      + row('Let it go', down ? (P.deadKind === 'ko' ? 'Wake up at the clinic and pay the bill.' : 'Pay the fine at the precinct. They keep your ammo and armour.') : 'The job is gone. There is always more work.', btn(down ? 'Give up' : 'Let it go', 'close', '', false, 'ghost')) + '</div>';
  } else if (pn.kind === 'intro') {
    // The opening card. It has no close button: it goes away with one of its two answers. The face is yours,
    // so it changes when you come back from the wardrobe. The contact's face shows when you meet them.
    const tc = IN.touch, d = W.districts[W.starter], first = esc(firstName(d));
    const keys = IN.pad ? [[pb('ls'), 'Walk, or steer a car'], [pb('R2') + ' ' + pb('L2'), 'Throttle and brake'], [pb('N'), 'Get in or out of a car'], [pb('W'), 'Talk, shop, go in'], [pb('map'), 'Map'], [pb('menu'), 'Pause and the full guide']] : tc ? [['Drag left side', 'Walk, or steer a car'], ['USE', 'Get in or out of a car'], ['TALK, ENTER', 'People and places, when you are at one'], ['Map, Pause', 'Buttons at the top right']] : [['W A S D', 'Walk, or drive a car'], ['E', 'Get in or out of a car'], ['F', 'Talk, shop, go in'], ['M', 'Map'], ['Esc', 'Pause and the full guide']];
    h += '<header><div><div class="eyebrow">Day ' + S.day + ' · seed ' + esc(W.seedText) + '</div><h2>First day in ' + esc(d.name) + '</h2><p class="sub">' + first + ' has an errand for a new driver.</p></div>' + faceMe() + '</header>'
      + '<div class="body"><p>It takes about three minutes and shows you how the county works: your car, a job, the police and your safehouse.</p>'
      + '<dl class="keys">' + keys.map(k => '<div><dt>' + k[0] + '</dt><dd>' + k[1] + '</dd></div>').join('') + '</dl>'
      + '<p>The dark card with the yellow edge always says what to do next.</p>'
      + row('Your look', 'Build, skin, hair and clothes. You can change them later from the pause menu or a safehouse.', btn('Change', 'wardrobe')) + '</div>'
      + '<footer class="tutnav">' + btn('Skip it', 'introskip', '', false, 'ghost') + '<span></span>' + btn('Start the first day', 'introstart', '', false, 'primary go') + '</footer>';
  } else if (pn.kind === 'brief') {
    // The card a job opens with: who it is for, what it is called, the first thing to do and what it pays.
    // Nothing on it is a button. It goes away by itself, or at once on any key or tap.
    const q = pn.q, D = W.districts[q.d], src = W.pois.find(x => x.id === q.src), ev = q.ev, chips = [];
    const who = ev ? faceSign('event') : q.type === 'takeover' || (src && src.type === 'contact') ? face(D) : faceSign(src && src.type === 'race' ? 'race' : 'phone');
    const from = ev ? 'Landmark event · ' + W.sites[ev.site].name : q.type === 'takeover' ? 'Takeover · against ' + D.gang.name : q.label + (!src ? '' : src.type === 'contact' ? ' · for ' + firstName(D) : src.type === 'race' ? ' · ' + src.name : ' · payphone');
    if (ev) { if (ev.par) for (let m = 3; m >= 1; m--) chips.push('<span' + (m === 3 ? ' class="cash"' : '') + '>' + MEDALS[m].name + ' ' + fmtLap(ev.par[m - 1]) + '</span>'); }
    else { if (q.cash) chips.push('<span class="cash">' + fmtCash(q.cash) + '</span>'); if (q.xp) chips.push('<span>+' + q.xp + ' rep</span>'); if (q.inf && !S.districts[q.d].owned) chips.push('<span>+' + q.inf + '% pull</span>'); if (q.big) chips.push(D.campaign ? '<span>contact bonus</span>' : '<span>opens the takeover</span>'); }
    if (q.kit) {
      const loan = [!S.weapons.pistol && !S.perks.backup && 'Pistol', q.kit.ammo && '+' + q.kit.ammo + ' rounds', q.kit.armor && 'body armour'].filter(Boolean);
      if (loan.length) chips.push('<span>On loan · ' + loan.join(' · ') + '</span>');
    }
    h += '<div class="briefin">' + who + '<div><div class="eyebrow">' + esc(from) + '</div><h2>' + esc(q.title) + '</h2>' + (q.obj ? '<p class="first">' + esc(q.obj) + '</p>' : '') + '<div class="chips">' + chips.join('') + '</div></div></div>'
      + '<div class="brieffoot"><i class="briefbar"><b></b></i><span>' + sayFor('Tap to start', 'Any key to start', 'Any button to start') + '</span></div>';
  } else if (pn.kind === 'step') {
    // A step of the first day, large: the same dark card as the one at the top of the screen, with the how and
    // the why, and the controls the step needs. Or the last card, after the payout. It has no close button.
    const c = pn.c, kb = k => '<span class="kgrp">' + k[0].map(x => (x.includes(PB_MARK) ? x : '<kbd>' + esc(x) + '</kbd>')).join('') + '<span>' + esc(k[1]) + '</span></span>';
    const keys = (c.keys || []).map(kb).join('') + (c.heat ? '<span class="kgrp"><span class="lights"><i class="on"></i>' + '<i></i>'.repeat(4) + '</span><span>Your heat, top right</span></span>' : '');
    h += '<div class="stepin"><div class="eyebrow">' + esc(c.cap) + '</div><h2>' + esc(c.obj) + '</h2>'
      + (c.how ? '<p class="first">' + esc(c.how) + '</p>' : '') + (c.why ? '<p class="why">' + esc(c.why) + '</p>' : '')
      + (c.rows ? '<div class="steprows">' + c.rows.map(r => '<div><b>' + esc(r[0]) + '</b><p>' + esc(r[1]) + '</p></div>').join('') + '</div>' : '')
      + (c.ask ? '<div class="stepask"><div><b>The sat-nav voice</b><p>It read out the turns today. Keep it? The pause menu has it too.</p></div>' + onOff('satnav', S.satnav, 'Sat-nav voice', 'Keep it on', 'Switch it off') + '</div>' : '')
      + (keys ? '<div class="stepkeys">' + keys + '</div>' : '') + '</div>'
      + '<div class="stepfoot"><span class="steps" aria-hidden="true">' + Array.from({ length: c.n }, (_, i) => '<i' + (i < c.s ? ' class="done"' : i === c.s ? ' class="on"' : '') + '></i>').join('') + '</span>'
      + (c.end ? btn('Read the guide', 'steptut', '', false, 'ghost') : btn('Skip the first day', 'stepskip', '', false, 'ghost'))
      + btn(c.end ? 'Hit the street' : 'Got it', 'stepok', '', false, 'primary go') + '</div>';
  } else if (pn.kind === 'tutorial') {
    const pages = tutorialPages(), n = pages.length, pg = clamp(pn.page || 0, 0, n - 1), p = pages[pg];
    h += head('How to play · ' + (pg + 1) + ' of ' + n, p.title, p.sub) + '<div class="body tut">' + p.body + '</div>'
      + '<footer class="tutnav">' + (pg ? btn('Back', 'tpage', pg - 1, false, 'ghost') : btn('Skip', 'close', '', false, 'ghost'))
      + '<span class="dots" aria-hidden="true">' + pages.map((_, i) => '<i' + (i === pg ? ' class="on"' : '') + '></i>').join('') + '</span>'
      + (pg < n - 1 ? btn('Next', 'tpage', pg + 1, false, 'primary go') : btn(pn.then ? 'Done' : 'Hit the street', 'close', '', false, 'primary go')) + '</footer>';
  } else if (pn.kind === 'changelog') {
    h += head('Hotwire Bay 2 · v' + VERSION, 'What’s new', 'Every version of the game, newest first.') + '<div class="body news">'
      + CHANGELOG.map(r => '<section><h3>v' + esc(r.v) + '<small>' + fmtDay(r.date) + '</small></h3><ul>' + r.items.map(t => '<li>' + mdLinks(t) + '</li>').join('') + '</ul></section>').join('')
      + '</div><footer class="tutnav">' + btn('Credits', 'credits', '', false, 'ghost') + '<span></span>' + btn('Close', 'close', '', false, 'primary go') + '</footer>';
  } else if (pn.kind === 'credits') {
    h += head('Hotwire Bay 2 · v' + VERSION, 'Credits', 'Who and what made the game.') + '<div class="body credits">'
      + CREDITS.map(c => '<section><h3>' + esc(c.head) + '</h3>' + c.lines.map(l => '<p>' + mdLinks(creditText(l)) + '</p>').join('') + '</section>').join('')
      + '</div><footer class="tutnav">' + btn('What’s new', 'changelog', '', false, 'ghost') + '<span></span>' + btn('Close', 'close', '', false, 'primary go') + '</footer>';
  }
  if (!['respec', 'pause', 'win', 'tutorial', 'intro', 'look', 'brief', 'leads', 'step', 'changelog', 'credits', 'postcard'].includes(pn.kind) && !(pn.kind === 'ps5' && (!DS.dev || G.state === 'title'))) h += foot();
  el.innerHTML = pbHtml(h);
  for (const ic of el.querySelectorAll('canvas.ico')) poiIcon(ic.getContext('2d'), ic.dataset.ico, 18, 18, 13);
  if (pn.kind === 'status' && pn.tab === 'map') drawBigMap();
  const tabOn = el.querySelector('.tabs .on'), tabs = tabOn && tabOn.parentNode;   // on a phone the tabs scroll sideways: keep the open one in view
  if (tabOn && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = Math.max(0, tabOn.offsetLeft - (tabs.clientWidth - tabOn.offsetWidth) / 2);
  panelAnim();
}
function helpHtml() {
  const keys = IN.pad ? padKeys() : [['W A S D / arrows', 'Walk or swim. In a car or boat: throttle, brake, steer'], ['Mouse', 'Aim. Left button punches or fires. A pistol or SMG works from a car or boat too'], ['E', 'Get in or out of a car. Tap it fast to pick the lock of a parked one'], ['X', 'The key. In a car that is off: once for the ignition and the radio, again for the engine. Standing still it switches the engine off. The engine goes off by itself after half a minute at a standstill, and holding the throttle starts it'], ['F', 'Talk, shop, go in, answer a payphone, take a picture: whatever the place is, on foot or in a car'], ['Space', 'Handbrake in a car, fire on foot'], ['Shift', 'Sprint on foot. Nitro in a car that has it. Pedal hard on a bicycle'], ['Q or 1–8', 'Switch weapon'], ['Mouse wheel, − and +', 'Zoom the camera out and in. On a touch screen, pinch with two fingers'], ['R', 'Next radio station, up the dial. A click on the station name in the car box does the same. Every vehicle keeps its own station'], ['T', 'Start a cab shift, in a Bay Cab'], ['H', 'Horn, or the bell on a bicycle'], ['M or Tab', 'Map and status'], ['Esc or P', 'Pause']];
  return '<dl class="keys">' + keys.map(k => '<div><dt>' + k[0] + '</dt><dd>' + k[1] + '</dd></div>').join('') + '</dl>'
    + (IN.pad ? '<p>In a menu, the d-pad or the left stick moves from button to button, ' + pb('S') + ' presses it and ' + pb('E') + ' goes back. The right stick scrolls. Touch the keyboard, and this page lists its keys.</p>' : '<p>A controller works too. Press any button on it, and this page lists its buttons.</p>')
    + '<p>On a touch screen, drag the left half of the screen to move or steer. At a person, a place, a payphone or a photo spot a second button comes up: TALK, ENTER, ANSWER or PHOTO. Hold BRAKE for the handbrake. Tap PICK fast to open a locked car. A car you get into has its engine off: push the stick, and the key turns, then the starter runs. Left standing, the engine goes off again by itself.</p>'
    + '<p><b>Jobs</b> come from contacts (yellow diamonds) and payphones. Each one pays cash and reputation, and builds your pull in that contact’s district. Every contact also has one job with no clock: an errand, an easy ride or a car delivery, with nothing counting down. You can get out on the way, and it waits. It pays less.</p>'
    + '<p><b>When a job fails</b> you can run it again from its checkpoint: where you took it, or where its clock started. You get back the car, health and ammo you had there.</p>'
    + '<p><b>Heat</b> is the light bar. A crime that the police see raises it, and now and then somebody phones one in. Once they want you, the wedges on the street and the radar show what each of them can see, and walls cut them short. Before that the radar shows where they are. A question mark fills up as an officer makes sure of you, and one who half saw you comes to look.</p><p><b>When they lose you</b> they search a ring round the place where they last saw you. Stay out of the wedges until the lights go out, which goes faster outside the ring. From three lights on, roadblocks stand on the roads out of it, but not on dirt tracks. They look for the car they saw you in: in another one they know you only from close by. Or respray at Paint & Plates. The helicopter cannot see you under trees.</p>'
    + '<p><b>Weather:</b> showers come and go. A wet road grips less until it dries, about a minute and a half after the rain stops. The landmark events are run dry.</p>'
    + '<p><b>Style:</b> drifts, near misses, jumps and flat-out runs build a chain. Stop showing off for a moment and it pays out. Crash and it is gone.</p>'
    + '<p><b>What you drive:</b> petrol cars and motorbikes change gear by themselves: the pull sags for a moment at each change, and the band round the dial shows where you are in the gear. Electric cars have no gears. They pull hardest from a standstill and slow themselves when you lift off. A bicycle runs on your legs: hold ' + sayFor('BOOST', 'Shift', pb('S')) + ' to sprint until they give out.</p>'
    + '<p><b>Bystanders:</b> people in the way of a fast car throw themselves clear, if they see it coming. Fewer do when it comes from behind. Nobody pays you for hitting them.</p>'
    + '<p><b>Your cars:</b> drive a car onto a safehouse marker to store it. A speed shop fits engine, tires, plating and nitro. Upgrades stay with the car. Nitro does not fit an electric motor, and nothing fits a bicycle.</p>'
    + '<p><b>Contacts:</b> each one has a trade and pays extra for it, more as they come to trust you. At 100% pull they offer one big job.</p>'
    + '<p><b>Taking the coast:</b> win the Campus contract, buy Capital, and take the League crown. In the other districts build pull, do the big job and buy the safehouse, then storm the gang’s HQ. Take them in any order: each says how hard it is, and the Exchange gets easier with every district you hold. The lead you follow is your path until you hold that district or choose another. Every district you hold pays each morning, for the hours you spent on the street, and each kind gives a standing advantage (see the Districts tab). Hold every district to win.</p>'
    + '<p><b>Landmark events:</b> the airstrip, the quarry, the lighthouse and the scrapyard each run one against the clock. Bronze, silver and gold pay the first time you reach them.</p>';
}

// ---- the full guide: six short pages, opened from the pause menu. New games start with the first day instead
// (the 'intro' panel here, and the mission at the end of 12-jobs.js).
// back: opened from the pause menu, it goes back there when it closes (Skip, Done or Escape).
function openTutorial(back) { openPanel('tutorial', null, null, { page: 0, then: back || null }); }
// Offered when a job fails. Closing it any other way than Retry lets the job go, and a player who is down
// then wakes at the clinic or the precinct as usual.
function openRetry() { openPanel('retry'); UI.panel.then = () => { G.retry = null; if (P.dead) respawn(); }; }
// The wardrobe. `then` runs when it closes (the opening card uses it to come back).
function openLook(then) { openPanel('look'); UI.panel.then = () => { keepLook(); if (then) then(); }; }
// The preview: a portrait from the front, and in the corner the figure the game draws, walking on the spot.
function drawLook(t) {
  const cvs = $('lookCv');
  if (!cvs || !UI.panel || UI.panel.kind !== 'look') return;
  const box = cvs.parentElement, w = box.clientWidth, hgt = box.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), c = cvs.getContext('2d');
  if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(hgt * dpr)) { cvs.width = Math.round(w * dpr); cvs.height = Math.round(hgt * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hgt);
  // the portrait, standing on its shadow
  const pk = (hgt - 14) / 204;
  c.save(); c.translate(w / 2 - (w > 150 ? 0 : 22), 8); c.scale(pk, pk);
  c.fillStyle = 'rgba(42,39,64,.14)'; c.beginPath(); c.ellipse(0, 192, 40, 7, 0, 0, TAU); c.fill();
  portrait(c, S.look, t); c.restore();
  // and the figure as the street sees it, in the corner
  const r = Math.max(19, Math.min(w, hgt) * 0.13);
  c.translate(w - r - 8, hgt - r - 8);
  c.fillStyle = COL.walk; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
  c.scale(r / 14, r / 14); c.rotate(Math.PI / 2 + Math.sin(t * 0.7) * 0.6);
  figure(c, S.look, { walk: t * 7, moving: true });
}
// The card a job opens with (panel kind 'brief'). The game waits behind it for three seconds, or less.
const BRIEF_MS = 3200;
function openBrief(q) {
  openPanel('brief', null, null, { q, t0: performance.now() });
  const pn = UI.panel;
  setTimeout(() => { if (UI.panel === pn) closePanel(); }, BRIEF_MS);
}
const briefSkip = () => { if (performance.now() - UI.panel.t0 > 260) closePanel(); };
// A postcard (13-postcards.js). `auto`: its picture was just taken (takePhoto), so the print develops, and an answer
// in its first CARD_MS is ignored: it was meant for the street. `back` runs when it closes (the rack opens again).
function openPostcard(id, back, auto) { delete S.cardNew[id]; openPanel('postcard', null, null, { card: id, then: back || null, auto: !!auto, t0: performance.now() }); }
const cardYoung = () => !!UI.panel && UI.panel.kind === 'postcard' && UI.panel.auto && performance.now() - UI.panel.t0 < CARD_MS;
// A card of the first day (panel kind 'step', built by introCard and introEnd in 12-jobs.js). The game waits
// behind it until it is answered. An answer in its first STEP_MS is ignored: it was meant for the street.
const STEP_MS = 450;
function openStep(c) { openPanel('step', null, null, { c, t0: performance.now() }); }
const stepReady = () => !!UI.panel && performance.now() - UI.panel.t0 > STEP_MS;
function openIntro(car) { openPanel('intro'); UI.panel.car = car || null; }
// Built on every render, so it follows the current input (touch or keys) and the current world.
function tutorialPages() {
  const tc = IN.touch, use = sayFor('USE', 'E', pb('N')), talk = sayFor('tap TALK', 'press F', 'press ' + pb('W')), answer = sayFor('tap ANSWER', 'press F', 'press ' + pb('W')), home = esc(W.districts[W.starter].name), nd = W.districts.length;
  const ico = t => '<canvas class="ico" data-ico="' + t + '" width="36" height="36"></canvas>', blank = '<span class="ico"></span>';
  const num = i => '<b class="num">' + i + '</b>', label = t => '<p class="label">' + t + '</p>';
  const item = (lead, title, text) => '<div class="row">' + lead + '<div><h3>' + title + '</h3><p>' + text + '</p></div></div>';
  const keys = rows => '<dl class="keys">' + rows.map(k => '<div><dt>' + k[0] + '</dt><dd>' + k[1] + '</dd></div>').join('') + '</dl>';
  return [
    { title: 'Getting around', sub: sayFor('Touch controls', 'Keyboard and mouse', 'Controller'),
      body: (IN.pad ? keys(padKeys()) : tc
        ? keys([['Drag left side', 'Walk, or point the way to drive'], ['USE', 'Get in or out of a car. Tap it fast to pick a lock'], ['TALK, ENTER, ANSWER', 'A person, a place or a payphone, when you are at one'], ['PHOTO', 'Take the picture at a photo spot'], ['FIRE', 'Punch or shoot. A pistol or SMG works from a car or boat too'], ['SWAP', 'Switch weapon'], ['Pinch', 'Zoom the camera in and out'], ['BRAKE', 'Handbrake, when you are driving'], ['BOOST', 'Nitro, in a car that has it'], ['Map, Pause', 'Buttons at the top right']])
        : keys([['W A S D', 'Walk. In a car or boat: throttle, brake and steer'], ['Mouse', 'Aim. Click to punch or fire. A pistol or SMG works from a car or boat too'], ['E', 'Get in or out of a car. Tap it fast to pick the lock of a parked one'], ['X', 'The key. In a car that is off: once for the ignition and the radio, again for the engine. Standing still it switches the engine off. The engine goes off by itself after half a minute at a standstill, and holding the throttle starts it'], ['F', 'Talk, shop, go in, answer a payphone, take a picture: whatever the place is, on foot or in a car'], ['Space', 'Handbrake in a car, fire on foot'], ['Shift', 'Sprint. Nitro in a car that has it'], ['Q', 'Switch weapon'], ['Mouse wheel', 'Zoom in and out'], ['M', 'Map, districts and perks'], ['Esc', 'Pause']]))
        + (tc ? '' : '<p>Look for the button prompts near the bottom of the screen.</p>') },
    { title: 'Take any car. Or boat', sub: 'Everything with an engine is up for grabs.',
      body: '<p>Walk up to a car and press ' + use + '. A parked car is quieter than pulling a driver out, but it is locked: tap ' + use + ' fast to pick the lock, and you hotwire it. Its owner may see you and come running, and a driver you pull out may chase you: slow down near them and they drag you out. Boats wait at the piers. You can swim to one, but not far.</p>'
        + item(ico('garage'), 'Paint &amp; Plates', 'Repairs and resprays. A respray clears your heat.')
        + item(ico('modshop'), 'Speed shop', 'Engine, tires, plating and nitro. Upgrades stay with the car.')
        + item(ico('safehouse'), 'Safehouse garage', 'Drive a car onto the marker of a safehouse you own to keep it.')
        + item(ico('chop'), 'Chop shop', 'Buys stolen cars, three a day. One model pays 2.5× each day.')
        + '<p>A burning car blows up a few seconds later, so get out. Cars sink in water.</p>' },
    { title: 'Run jobs', sub: 'Jobs are how you earn everything.',
      body: item(ico('contact'), 'Contacts and payphones', 'Yellow diamonds on the radar and map. Walk up to a contact and ' + talk + ', or to a payphone and ' + answer + '. A car beside you has a button of its own. The radar shows the payphones of the districts you are working in and the next ones out.')
        + '<p>A contact’s board shows the next step towards the district first, then side jobs to choose from. Any side job counts.</p>'
        + '<p>Follow the GPS line to each marker. Some jobs run on a timer, some bring the police, and some send you to the next town. Every contact also has one job with no clock: it pays less, and builds pull and reputation the same.</p>'
        + label('Every job pays')
        + item('', 'Cash', 'Buys weapons and armour at Hardware, cars at the dealer, upgrades, healing, and safehouses.')
        + item('', 'Reputation', 'Raises your rank. Each rank gives a perk point and can unlock new jobs, weapons and cars.')
        + item('', 'Pull', 'Your hold on the contact’s district. It counts toward taking the district over.') },
    { title: 'Watch your heat', sub: 'The five lights under your cash, top right.',
      body: '<p>A crime the police see lights them up. More lights bring more police: patrol cars, officers on foot, interceptors and roadblocks, armoured vans, a helicopter. On the water, the harbour patrol.</p>'
        + label('To lose them')
        + item(blank, 'Slip away', 'The wedges are what they see. Out of sight, get out of the ring they search, or lie low in it until the lights go out. Trees hide you from the helicopter.')
        + item(blank, 'Change cars', 'They look for the car they saw you in. In another they know you only from close by, if nobody sees you change.')
        + item(ico('garage'), 'Respray', 'Drive into Paint &amp; Plates while nobody is watching.')
        + item(ico('safehouse'), 'Rest', 'Sleep at a safehouse you own, or at the motel. It also heals you and saves the game.')
        + label('If it goes wrong, you can retry the job or let it go')
        + item(blank, 'Retry', 'A failed job starts again from where you took it, or from where its clock started.')
        + item(ico('clinic'), 'Knocked out', 'You wake at a clinic and pay the bill.')
        + item(ico('precinct'), 'Booked', 'You pay a fine and lose your ammo and armour.') },
    { title: 'The county', sub: 'One city, four towns, and a lot of road between them.',
      body: '<p>Yellow lines on the map are highways. White ones are back roads. Brown ones are dirt tracks to farms, piers and the quarry. Off the road, most cars are slow. A Ridgeback, a Sandflea or a Hornet dirt bike is not.</p>'
        + item(num('↗'), 'Stunt ramps', 'Orange arrows on the radar. Hit one fast enough to clear the water behind it. ' + W.ramps.length + ' in this county.')
        + item(num('♪'), 'Hidden tapes', W.tapes.length + ' cassettes in corners worth finding. Every tenth one is worth a perk point.')
        + item(num('×'), 'Style', 'Drifts, near misses, jumps and flat-out runs build a chain that pays cash and refills nitro. A crash loses it.')
        + item(ico('race'), 'The speedway', 'Circuit races whenever you like. There are street races too, from contacts.')
        + item(ico('event'), 'Landmark events', 'A runway dash, a rally at the quarry, a regatta at the lighthouse and a derby in the scrapyard. Each has bronze, silver and gold.')
        + item(ico('photo'), 'Photo spots', 'A camera on the map marks each landmark with a postcard. Slow down at its tripod and ' + sayFor('tap PHOTO', 'press F', 'press ' + pb('W')) + ' to take the picture. ' + cardsHere().length + ' in this county.') },
    { title: 'Take the coast', sub: nd + ' districts, each run by a gang. Hold them all to win.',
      body: item(ico('contact'), 'District leads', 'You are offered a few at a time, the easiest first. The one you follow is your path: it leads the way on the radar and the road until you hold the district or choose another one under Districts. Any order works. Four districts have a story of their own in place of a takeover.') + label('For a gang takeover')
        + item(num(1), 'Earn the contact’s trust', 'Run jobs for its contact until pull reaches 100%. Their own trade pays extra. Then pull off their one big job. The bar on the contact’s card has the three parts and names the one you are on.')
        + item(num(2), 'Own its safehouse ' + ico('safehouse'), 'Yours in ' + home + ' is free. The harder the district, the more they cost.')
        + item(num(3), 'Storm the gang HQ ' + ico('hq'), 'Launch the takeover from the contact. Beat three waves, or two in an easy district. The boss comes with the last one.')
        + '<p>A district you hold pays you each morning, for the hours you spent on the street. Each kind also gives a standing advantage: a bigger garage, cheaper shops, a quieter harbour. You start in ' + home + ', the smallest. Downtown is the hardest: the more of the coast you hold, the fewer cars come after you there.</p>' },
  ];
}
function drawBigMap() {
  const cvs = $('bigmap'), wrap = cvs.parentElement, w = Math.round(Math.min(wrap.clientWidth, 900, Math.max(260, innerHeight - 350) * W.PW / W.PH)), hgt = Math.round(w * W.PH / W.PW), dpr = Math.min(devicePixelRatio || 1, 2);
  cvs.width = w * dpr; cvs.height = hgt * dpr; cvs.style.width = w + 'px'; cvs.style.height = hgt + 'px';
  const local = UI.mapMode === 'local', zoom = local ? 3.4 : 1, m = w / W.PW * zoom;   // world px -> canvas px
  const ox = local ? clamp(P.x - w / m / 2, 0, W.PW - w / m) : 0, oy = local ? clamp(P.y - hgt / m / 2, 0, W.PH - hgt / m) : 0;
  UI.mapT = { m, ox, oy };   // for the pointer of a controller (padPointer)
  const c = cvs.getContext('2d'), mk2 = MAPS / TILE;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true;
  c.drawImage(mapCv, ox * mk2, oy * mk2, w / m * mk2, hgt / m * mk2, 0, 0, w, hgt);
  const X = x => (x - ox) * m, Y = y => (y - oy) * m;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  // the district outlines go under the fog: where you have not been, only the faded town shows through
  for (const d of W.districts) {
    const own = S.districts[d.id].owned;
    districtPath(c, d, X, Y);
    c.fillStyle = own ? ROUTE + '38' : INK + '1a'; c.fill();
    c.strokeStyle = own ? ROUTE : INK + '8c'; c.lineWidth = own ? 2.5 : 1; c.stroke();
  }
  c.drawImage(fogLayer(true), ox * mk2, oy * mk2, w / m * mk2, hgt / m * mk2, 0, 0, w, hgt);   // where you have not been: faded, and no places marked
  mapSearch(c, X, Y, m, 2);
  drawMapRoute(c, X, Y, local ? 3 : 2);
  const small = w < 520, is = local ? 8 : small ? 3.6 : 5;
  for (const p of W.pois) { if ((!local && (p.type === 'phone' || p.type === 'precinct' || p.type === 'hq')) || hqHidden(p) || !phoneOpen(p) || !fogSeen(p.x, p.y)) continue; poiIcon(c, p.type, X(p.x), Y(p.y), is); }
  for (const r of W.ramps) { if (S.jumps[r.id] || !fogSeen(r.x, r.y)) continue; c.save(); c.translate(X(r.x), Y(r.y)); c.rotate(r.a); paperPoly(c, INK, 7, 0, -5, -6, -5, 6); paperPoly(c, RAMP_INK, 4.5, 0, -3.5, -4, -3.5, 4); c.restore(); }
  if (spotsOn()) for (const e of cardsHere()) if (e.spot && !S.cards[e.c.id]) poiIcon(c, 'photo', X(e.spot.x), Y(e.spot.y), is * (local ? 1 : 1.15));   // the postcards still to take, over the fog too: they are how a player finds them
  const fs = small ? 10 : local ? 15 : 12.5, tag = (txt, tx, ty, bg, fg) => { const tw = c.measureText(txt).width + 10; c.fillStyle = INK + '64'; c.fillRect(tx - tw / 2 + 1, ty - fs * 0.75 + 2, tw, fs * 1.5); c.fillStyle = bg; c.fillRect(tx - tw / 2, ty - fs * 0.75, tw, fs * 1.5); c.fillStyle = fg; c.fillText(txt, tx, ty + 0.5); };
  c.font = '700 ' + fs + 'px ' + FONT;
  // the whole-county view names the towns and the city; the close view names every district
  for (const d of W.districts) { const own = S.districts[d.id].owned; if (local || !W.towns[d.town].metro) tag(d.name.toUpperCase(), X(d.cx), Y(d.cy), own ? ROUTE : INK, own ? INK : COL.white); }
  if (!local) { const o = W.towns[0]; tag(o.name.toUpperCase(), X((o.X0 + o.X1) / 2 * TILE), Y((o.Y0 + o.Y1) / 2 * TILE), INK, COL.white); }
  c.font = '600 ' + (fs - 1.5) + 'px ' + FONT;
  for (const s of W.sites) if (fogSeen(s.x, s.y) && (local || (!small && ['airstrip', 'speedway', 'quarry', 'lighthouse', 'motel', 'scrapyard'].includes(s.kind)))) tag(s.name, X(s.x), Y(s.y) - (local ? 26 : 10), COL.white, INK);
  if (G.quest) for (const q of G.quest.markers) { const x = X(q.e ? q.e.x : q.x), y = Y(q.e ? q.e.y : q.y); c.fillStyle = INK; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); c.fillStyle = jobMarkerColor(q.k); c.beginPath(); c.arc(x, y, 5.5, 0, TAU); c.fill(); }
  const lead = visibleLead(); if (lead) poiIcon(c, lead.poi.type, X(lead.poi.x), Y(lead.poi.y), 10);
  if (G.waypoint) { c.beginPath(); c.arc(X(G.waypoint.x), Y(G.waypoint.y), 7, 0, TAU); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.strokeStyle = COL.white; c.lineWidth = 3; c.stroke(); }
  if (local || G.heat.level) mapPolice(c, X, Y, m, local ? 4 : 2.5);
  c.save(); c.translate(X(P.x), Y(P.y)); c.rotate(P.a); c.fillStyle = INK; c.beginPath(); c.moveTo(13, 0); c.lineTo(-9, -9); c.lineTo(-4, 0); c.lineTo(-9, 9); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(9, 0); c.lineTo(-6, -6); c.lineTo(-2, 0); c.lineTo(-6, 6); c.closePath(); c.fill(); c.restore();
  cvs.onclick = e => {
    const r = cvs.getBoundingClientRect(), x = (e.clientX - r.left) / m + ox, y = (e.clientY - r.top) / m + oy;
    G.waypoint = G.waypoint && dist(G.waypoint.x, G.waypoint.y, x, y) < 14 / m ? null : { x, y, r: 40 };
    G.gpsT = 0; stepGps(1); sfx('ui'); drawBigMap();
  };
}

function panelAct(act, arg) {
  const pn = UI.panel, poi = pn && pn.poi, v = P.veh;
  switch (act) {
    case 'close': if (!cardYoung()) closePanel(); return;
    case 'postcard': openPostcard(arg, () => openPanel('status', null, 'cards')); return;
    case 'tab': pn.tab = arg; break;
    case 'mapmode': UI.mapMode = arg; break;
    case 'status': openPanel('status', null, arg, pn.kind === 'pause' && arg === 'help' ? { then: () => openPanel('pause') } : null); return;   // Controls goes back to the pause menu
    case 'tutorial': openTutorial(pn.kind === 'pause' ? () => openPanel('pause') : null); return;
    case 'introstart': closePanel(); startIntro(pn.car); saveGame(); return;
    case 'introskip': S.intro = 1; closePanel(); askLead(1.5); saveGame(); toast('Welcome to ' + dn(W.starter) + '. The grey Pip by your door is yours.', true); setTimeout(() => { if (G.state === 'play') toast('Yellow diamonds on the radar have work. The full guide is in the pause menu, under How to play.', true); }, 5000); return;
    case 'look': { const i = arg.indexOf(':'), y = $('panel').querySelector('.body').scrollTop; S.look[arg.slice(0, i)] = arg.slice(i + 1); sfx('ui'); renderPanel(); $('panel').querySelector('.body').scrollTop = y; return; }
    case 'lookrnd': randomLook(); sfx('ui'); break;
    case 'wardrobe': { const back = pn.kind === 'intro' ? pn.car : null, was = pn.kind; pn.then = null; closePanel(); openLook(was === 'intro' ? () => openIntro(back) : null); return; }
    case 'retry': pn.then = null; closePanel(); retryQuest(); return;
    case 'introgo': closePanel(); introTake(); return;
    case 'stepok': if (stepReady()) { const end = pn.c.end; closePanel(); UI.last.jobAt = null; if (end) askLead(0.3); } return;   // and the card at the top bounces again, where the step stays
    case 'stepskip': if (stepReady()) { closePanel(); if (G.quest && G.quest.type === 'intro') failQuest('', true); } return;
    case 'steptut': if (stepReady()) { closePanel(); openTutorial(); askLead(0.3); } return;
    case 'tpage': pn.page = +arg; renderPanel(); focusPanel(); sfx('ui'); return;
    case 'follow': S.campaign.focus = +arg; G.waypoint = null; G.leadT = 0; G.gpsT = 0; saveGame(); closePanel(); return;
    case 'deed': if (pn.kind === 'jobs' && poi?.type === 'contact' && W.districts[poi.d].campaign === 'capital') openPanel('deed', poi); return;
    case 'signdeed': if (pn.kind === 'deed' && buyDistrict(W.districts[poi.d])) { closePanel(); G.leadT = 0; } return;
    case 'morejobs': if (pn.kind === 'jobs') moreJobs(); return;
    case 'wayto': { const p = W.pois.find(o => String(o.id) === arg); if (p) { G.waypoint = { x: p.x, y: p.y, r: 40 }; G.gpsT = 0; closePanel(); toast(G.quest ? 'Marked on the map. The way there shows after the job.' : 'Follow the line to ' + p.name + '.'); } return; }
    case 'story': if (pn.kind === 'jobs' && poi?.type === 'contact' && !G.quest) { const o = storyOffer(W.districts[poi.d]); if (o) { closePanel(); startQuest(o, true); } } return;
    case 'take': { const o = arg === 'takeover' ? takeoverOffer(W.districts[poi.d]) : arg === 'big' ? bigOffer(poi) : boardOffers(poi).find(x => String(x.id) === arg); if (o && !G.quest) { closePanel(); startQuest(o, true); } return; }
    case 'event': if (!G.quest) { closePanel(); startEvent(W.events[poi.ev], true); } return;
    case 'abandon': failQuest('You walked away from it.', true); if (pn.kind === 'pause') { closePanel(); return; } break;
    case 'cab': closePanel(); startCab(); return;
    case 'buyw': { const w = WEAPONS[arg]; if (S.rank >= w.rank && spend(gearPrice(arg, w.price))) { S.weapons[arg] = true; if (!w.melee) S.ammo[arg] += w.pack; P.weapon = arg; } break; }
    case 'ammo': { const w = WEAPONS[arg]; if (spend(gearPrice(arg, w.ammoPrice))) S.ammo[arg] += Math.round(w.pack * (1 + 0.25 * S.perks.deep)); break; }
    case 'armor': if (armorNow() < 100 && spend(gearPrice('armor', 400))) { P.armor = 100; if (G.quest?.kit) G.quest.kit.armor = 0; } break;
    case 'fix': if (v && spend(price(Math.ceil((v.maxHp - v.hp) * 1.6)))) { v.hp = v.maxHp; v.dead = false; v.fire = 0; v.dents = null; } break;
    case 'spray': if (v && !G.heat.seen && spend(price(180 + 140 * G.heat.level))) { if (!FIXED_COLOR[v.type]) v.color = rnd.pick(CAR_COLORS.filter(c => c !== v.color)); G.heat.v = 0; G.heat.level = 0; G.heat.unseen = 0; closePanel(); toast('Fresh paint, clean plates. Nobody is looking for this car.'); saveGame(); return; } break;
    case 'upg': if (v) { buyUpgrade(v, arg); if (arg === 'nos') tip('nos', 'Nitro fitted. Hold ' + sayFor('BOOST', 'Shift', pb('S')) + '.'); } break;
    case 'buycar': { const t = VTYPES[arg]; if (spend(price(t.value * 5 + 500))) { const tx = -poi.ny, ty = poi.nx; makeVehicle(arg, poi.rx + tx * 20, poi.ry + ty * 20, Math.atan2(ty, tx), { parked: true, owned: true }); closePanel(); toast('Your ' + t.name + ' is at the kerb. Store it at a safehouse to keep it.', true); saveGame(); return; } break; }
    case 'store': if (v && storeCar(v)) toast('Stored. ' + S.garage.length + ' of ' + garageMax() + ' bays used.'); break;
    case 'takecar': { const car = takeCar(+arg, poi); if (car) { closePanel(); toast('The ' + car.t.name + ' is out front.'); return; } break; }
    case 'heal': if (spend(price(Math.ceil((P.maxHp - P.hp) * 1.2)))) P.hp = P.maxHp; break;
    case 'sell': if (v && S.chopN < chopMax()) { const val = chopValue(v); exitVehicle(); v.gone = true; S.chopN++; S.stats.sold++; addCash(val); addXp(5); sfx('cash'); closePanel(); toast('Sold for ' + fmtCash(val) + '.'); saveGame(); return; } break;
    case 'buysafe': { const d = W.districts[poi.d]; if (spend(safePrice(d))) { S.safe[d.id] = true; const s = S.districts[d.id]; if (!s.owned) s.inf = Math.min(100, s.inf + 10); toast('The ' + poi.name + ' is yours.'); saveGame(); } break; }
    case 'rest': { if (+arg && !spend(+arg)) break; P.hp = P.maxHp; G.heat.v = 0; G.heat.level = 0; const m = G.clock % 1440; G.clock += (m < 420 ? 420 - m : 1860 - m); const first = introRest(); closePanel(); toast('You slept. It is morning.'); if (first) finishQuest(); saveGame(); return; }
    case 'trade': case 'perk': case 'pickperk': case 'undoperk': case 'reviewperks': case 'editperks': case 'applyperks':
    case 'train': case 'trainpoint': case 'respec': case 'bonus': case 'reward': return perkAction(act, arg, pn);
    case 'set': {   // a setting: drawn again with the same button in focus, and the list where it was
      const b = $('panel').querySelector('.body, .stepin'), y = b ? b.scrollTop : 0;
      setOption(arg.slice(0, arg.indexOf(':')), arg.slice(arg.indexOf(':') + 1)); saveGame(); renderPanel();
      const nb = $('panel').querySelector('.body, .stepin'); if (nb) nb.scrollTop = y;
      const f = $('panel').querySelector('[data-arg="' + arg + '"]'); if (f) f.focus();
      return;
    }
    case 'ps5': openPs5(() => openPanel('pause')); return;
    case 'ps5on': dsConnect(true); break;
    case 'ps5off': dsClose(); return;
    case 'ps5copy': try { navigator.clipboard.writeText(DS_RULE).then(() => toast('Copied.'), () => {}); } catch (e) { /* it can be selected */ } return;
    case 'station': { nextStation(true); renderPanel(); const f = $('panel').querySelector('[data-act=station]'); if (f) f.focus(); return; }
    case 'quit': saveGame(); closePanel(); toTitle(); return;
    case 'changelog': case 'credits': openInfo(act, pn.kind === 'pause' ? () => openPanel('pause') : pn.then); return;   // the two pass the way back between them
  }
  renderPanel();
}

function bindUI() {
  UI.radar = $('radar').getContext('2d');
  $('panel').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) panelAct(b.dataset.act, b.dataset.arg); });
  // A stray tap outside should not throw away the win screen or the tutorial.
  $('overlay').addEventListener('pointerdown', e => { if (UI.panel && UI.panel.kind === 'brief') briefSkip(); else if ((e.target === $('overlay') || e.target === $('sheet')) && UI.panel && !['win', 'tutorial', 'intro', 'step'].includes(UI.panel.kind) && !cardYoung()) closePanel(); });
  // The radio row in the car box. It must not keep the focus, or Space (the handbrake) would press it again.
  $('dash').addEventListener('click', () => { if (G.state === 'play' && !G.paused) toggleEngine(); });   // the key: off standing still, on when off
  $('radioBtn').addEventListener('pointerdown', e => e.preventDefault());
  $('radioBtn').addEventListener('click', e => { e.currentTarget.blur(); nextStation(); });
  $('btnMap').addEventListener('click', () => openPanel('status', null, 'map'));
  $('btnPause').addEventListener('click', () => openPanel('pause'));
  addEventListener('keydown', e => {
    // What's new and the Credits scroll on the arrow and page keys, which the game holds back from the page
    if (UI.panel && (UI.panel.kind === 'changelog' || UI.panel.kind === 'credits') && /^(Arrow|Page)(Up|Down)$/.test(e.code)) {
      const b = $('panel').querySelector('.body');
      b.scrollTop += (e.code[0] === 'P' ? b.clientHeight * 0.85 : 48) * (e.code.endsWith('Up') ? -1 : 1); e.preventDefault(); return;
    }
    if (G.state === 'title') { if (UI.panel && e.code === 'Escape') { closePanel(); e.preventDefault(); } return; }   // a panel over the title card
    if (G.state !== 'play' || (e.target && e.target.tagName === 'INPUT')) return;
    if (UI.panel && UI.panel.kind === 'brief') { if (!e.repeat) briefSkip(); if (e.code === 'Escape' || e.code === 'Tab') e.preventDefault(); return; }
    // Space is the handbrake: it must not press Got it on a step card that opened under a braking driver
    if (UI.panel && UI.panel.kind === 'step' && e.code === 'Space') { e.preventDefault(); return; }
    if (UI.panel && UI.panel.kind === 'postcard' && UI.panel.auto && (e.code === 'Space' || cardYoung())) { e.preventDefault(); return; }   // nor Keep it on a postcard
    if (e.code === 'Escape' || (e.code === 'KeyP' && !UI.panel)) { panelBack(); e.preventDefault(); }
    else if (e.code === 'KeyM' || e.code === 'Tab') { if (UI.panel && UI.panel.kind === 'status') closePanel(); else if (!UI.panel) openPanel('status', null, 'map'); e.preventDefault(); }
    else if (UI.panel && UI.panel.kind === 'tutorial' && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) {
      // arrows only turn pages; they never skip or finish the tutorial by accident
      const b = $('panel').querySelector(e.code === 'ArrowRight' ? '.go[data-act="tpage"]' : '[data-act="tpage"]:not(.go)');
      if (b) b.click();
    }
  });
  // title screen
  const seedIn = $('seedIn');
  let deb = 0;
  seedIn.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { if (G.state === 'title' && seedIn.value.trim()) loadWorld(seedIn.value.trim()); }, 400); });
  $('btnDice').addEventListener('click', () => { seedIn.value = randomSeed(); loadWorld(seedIn.value); sfx('ui'); });
  $('btnNew').addEventListener('click', () => { auInit(); startGame((seedIn.value.trim() || randomSeed()), null); });
  $('btnContinue').addEventListener('click', () => { const s = readSave(); auInit(); if (s) startGame(s.seed, s); });
  seedIn.addEventListener('keydown', e => { if (e.code === 'Enter') $('btnNew').click(); });
  $('btnPs5').addEventListener('click', () => openPs5(() => { if (G.state === 'title' && !IN.touch) $($('btnPs5').hidden ? 'btnNew' : 'btnPs5').focus(); }));
  for (const [id, kind] of [['btnNews', 'changelog'], ['btnCredits', 'credits']]) $(id).addEventListener('click', () => openInfo(kind, () => { if (G.state === 'title' && !IN.touch) $(id).focus(); }));
  $('trPlay').addEventListener('click', () => trPlay(!TR.on || (!trLive() && !!(window.AudioContext || window.webkitAudioContext))));   // on but not yet heard: this click lets it sound
  for (const ev of ['pointerup', 'click', 'keydown']) addEventListener(ev, trWake, true);   // click too: some browsers count a tap only there
  $('trPrev').addEventListener('click', () => trTune(-1));
  $('trNext').addEventListener('click', () => trTune(1));
  $('trBandKey').addEventListener('click', trBandKey);
}
// ---- the car radio on the title card -------------------------------------------
// A faceplate of its own beside the cards (#carRadio): the power knob, the display (the frequency, the station and
// what it plays), the dial with its needle, and seek either way. Every station on the air, Bay Talk too (TR in
// 15-audio.js). The user asked for it to look like a car radio and to be on by default (2026-12-09).
const titleStations = () => onAir();
function trStation() { const air = titleStations(); return air.find(s => s.key === TR.key) || null; }
const trLive = () => !!AU.ctx && AU.ctx.state === 'running';
// On, unless switched off here; before that, off for a player whose save has the sound or the radio off.
function trChoice() {
  try { const c = localStorage.getItem(TR_ON); if (c) return c === '1'; } catch {}
  const s = readSave();
  return !(s && (s.sound === false || s.music === false));
}
function trPlay(on) {
  TR.on = on;
  try { localStorage.setItem(TR_ON, on ? '1' : '0'); } catch {}
  if (on) auInit();   // a click: the sound may start
  auMute(); stepTitleRadio(true);
}
// The dial, either way round. Tuning switches the radio on.
function trTune(step) {
  const air = titleStations();
  if (!air.length) return;
  const i = air.findIndex(s => s.key === TR.key);
  trGo(air[((i < 0 ? 0 : i + step) + air.length) % air.length].key);
}
function trGo(key) {
  TR.key = key;
  try { localStorage.setItem(TR_KEY, TR.key); } catch {}
  if (!TR.on) trPlay(true); else { auInit(); stepTitleRadio(true); }
}
// The band key, which the user asked for (2026-12-09), for Bay Talk: AM and back to FM, to the station last on that
// band (TR.last), else the first on it. Seek still goes the whole way round the dial, from one band into the other.
const trBandOf = st => st ? trFreq(st).band : '';
function trBandKey() {
  const to = trBandOf(trStation()) === 'AM' ? 'FM' : 'AM', air = titleStations().filter(s => trBandOf(s) === to);
  if (air.length) trGo((air.find(s => s.key === TR.last[to]) || air[0]).key);
}
// The first click, tap or key anywhere on the title lets a radio that is on sound, which a browser allows only from
// one of those (navigator.userActivation: not Escape, say). The power knob has its own click, which then switches it
// on rather than off.
function trWake(e) {
  if (G.state !== 'title' || !TR.on || trLive() || (e.target && e.target.closest && e.target.closest('#trPlay'))) return;
  if (navigator.userActivation && !navigator.userActivation.isActive) return;
  auInit(); auMute(); stepTitleRadio(true);
}
// The frequency of a station from its name ("Patch Bay 92.1", "Bay Talk 1090 AM"), and where it is on the dial.
const TR_BAND = { FM: [87.5, 108], AM: [530, 1700] };
function trFreq(st) {
  const m = / ([\d.]+)( AM)?$/.exec(st.name);
  return m ? { name: st.name.slice(0, m.index), f: m[1], band: m[2] ? 'AM' : 'FM' } : { name: st.name, f: '', band: '' };
}
const trAt = (f, band) => { const r = TR_BAND[band]; return r ? clamp((f - r[0]) / (r[1] - r[0]), 0, 1) * 100 : 0; };
// The dial: FM over the line, AM under it, a mark for each station on the air, and the needle.
function trDial() {
  const at = (f, band) => trAt(f, band).toFixed(1) + '%';
  $('trBand').innerHTML = '<span class="sc fm">' + [88, 92, 96, 100, 104, 108].map(f => '<b style="left:' + at(f, 'FM') + '">' + f + '</b>').join('') + '</span>'
    + '<span class="sc am">' + [60, 80, 100, 120, 140, 160].map(f => '<b style="left:' + at(f * 10, 'AM') + '">' + f + '</b>').join('') + '</span><i class="ln"></i>'   // AM in tens of kHz, as a car's dial has it
    + titleStations().map(st => { const q = trFreq(st); return q.band ? '<i class="mk ' + q.band.toLowerCase() + '" style="left:' + at(+q.f, q.band) + '"></i>' : ''; }).join('')
    + '<i id="trNeedle"></i>';
}
// What the display says is on: the piece or the song, Bay Talk's show (or the song a caller asked for).
function trNow(st) {
  if (st.talk) { const sg = TALK.song || TALK.tail; return sg ? sg.t.title + ' · ' + sg.t.by : TALK.show || st.genre; }
  const a = nowOn(st.key);
  return a ? a.t.title + ' · ' + a.t.by : st.genre;
}
// Each frame on the title: the station, and what it plays (its kind of music while the radio is off). A radio that
// is on lights up, and says how to hear it until the first click.
function stepTitleRadio(force) {
  if (!trStation()) { const air = titleStations().filter(s => !s.talk); if (air.length) TR.key = air[Math.floor(Math.random() * air.length)].key; }   // a first visit: a music station (Bay Talk's voices are a big download)
  const st = trStation(), live = trLive(), q = st ? trFreq(st) : null;
  if (TR.on && live && st) TR.played = true;
  if (q && q.band) TR.last[q.band] = st.key;
  const song = !st ? 'Nothing on the air' : !TR.on ? st.genre : !live ? (matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click') + ' to listen' : trNow(st);
  const txt = [TR.on, st ? st.key : '', song].join('|');
  if (!force && txt === TR.txt) return;
  TR.txt = txt;
  if (!$('trNeedle')) trDial();
  $('carRadio').classList.toggle('on', !!TR.on && !!st);
  $('trFreq').innerHTML = q && q.f ? q.f + '<small>' + q.band + '</small>' : '';
  $('trStation').textContent = q ? q.name : 'Radio'; $('trSong').textContent = song;
  $('trNeedle').style.left = q && q.band ? trAt(+q.f, q.band) + '%' : '0';
  const bk = $('trBandKey'), am = !!q && q.band === 'AM';
  bk.classList.toggle('am', am); bk.setAttribute('aria-label', am ? 'Switch to FM' : 'Switch to AM'); bk.title = am ? 'FM' : 'AM';
  bk.disabled = !titleStations().some(s => trBandOf(s) === (am ? 'FM' : 'AM'));
  const b = $('trPlay'); b.setAttribute('aria-pressed', TR.on ? 'true' : 'false'); b.setAttribute('aria-label', TR.on ? 'Switch the radio off' : 'Switch the radio on'); b.title = TR.on ? 'Radio off' : 'Radio on';
}
function randomSeed() { return (rnd.pick(NM.dPre) + '-' + rnd.pick(NM.gangB) + '-' + rnd.int(10, 99)).toLowerCase(); }
const TITLE_POSTCARDS = [
  'Dear Mum, took the coast road into town. The bay was pure gold in the evening sun, and the gulls had plenty to say about my parking. P.S. If Dad asks, I’ve been driving very sensibly.',
  'Dear Elsie, you’d have painted the harbour pink this morning. I’d have told you nobody would believe it, and we’d both have sat there till the tea went cold.',
  'Dad, the radio found our old song just as I reached town. Had to go round the block twice to hear the end. You still sing the second verse wrong.',
  'Dear Gran, the wind caught my road map and folded it into a shape the printers never intended. By my reckoning I’m somewhere between the sea and an advert for tyres.',
  'Hello from the coast, Frank! You owe me a penny. I said the sea would be the first thing I smelled with the window down. You said it would be my clutch.',
  'Dear Bea, rain all afternoon. Then the sun came out and every puddle had a little blue sky of its own. I got my socks wet trying to photograph yours.',
  'Uncle Len, I took your advice and asked a local for the scenic route. He looked out at the bay, then up at the hills. “Which way are you facing?”',
  'Dear Kit, bought two postcards. Yours has a lovely view of the bay. Mine has a thumb over half the harbour, which is much closer to the photographs we took together.',
  'Aunt May, you could hang your silver earrings over this bay at dusk and never pick them out from all the little lights. Bring the paste ones when you visit.',
  'Dear Jo, meant to write you a proper letter. Then I unrolled the map across the bonnet and found a road I liked the look of. You know how small my handwriting gets near the edge of a card.'
];
let nextPostcard = 0;
try {
  const saved = Number(localStorage.getItem('hotwire-bay-2-next-postcard'));
  if (Number.isInteger(saved) && saved >= 0 && saved < TITLE_POSTCARDS.length) nextPostcard = saved;
} catch {}
function showTitle() {
  $('postcard').textContent = TITLE_POSTCARDS[nextPostcard];
  nextPostcard = (nextPostcard + 1) % TITLE_POSTCARDS.length;
  try { localStorage.setItem('hotwire-bay-2-next-postcard', String(nextPostcard)); } catch {}
  const s = readSave(), c = $('btnContinue');
  c.hidden = !s; $('btnNew').textContent = s ? 'Start over in this county' : 'Start in this county';
  if (s) c.querySelector('span').textContent = 'day ' + s.day + ', rank ' + s.rank + ', ' + fmtCash(s.cash);
  $('pitch').hidden = !!s;   // the pitch is for a new player; its songs are counted, so the line stays true as they come and go
  $('pitchRadio').textContent = 'Nine stations, ' + TRACKS.length + ' original AI-generated songs, and a talk channel that responds to how you play.';
  $('btnNews').innerHTML = newsLabel();
  TR.on = trChoice(); auMute(); stepTitleRadio(true);
  $('title').hidden = false; $('hud').hidden = true; $('touch').hidden = true; $('overlay').hidden = true;
}
