'use strict';
// District stories share the live job slot. Their milestones, the deed and the suggested destination survive a job or reload.
const DEED_PRICE = 12000;
const DISTRICT_STORY = { campus: 'Innovation Campus', capital: 'Free Enterprise Zone', league: 'Switchback League', exchange: 'Downtown Exchange' };
const STORY_JOBS = {
  rehearsal: ['No hands', 'The founder needs a driver for a taxi that officially has none. Pick up the silver cab and practise the investor stop.'],
  demo: ['Press day', 'Take the cab through the public demo. Finish in the taxi for the founder, or step out beside the press and give the drivers the contract.'],
  qualifier: ['The practice swap', 'Take the loaner or bring a car. Trade keys at the turn and bring the other car home. Any finishing time qualifies.'],
  switchback: ['The switchback crown', 'Two legs against the champion. Swap cars at the turn. Fastest combined time takes the district. A loaner waits at the start.'],
  reserve: ['The Exchange run', 'The chairman is moving the county reserve. Collect the van from the loading bay and bring it back to the Exchange.']
};
function initCampaign() {
  W.story = {};
  for (const d of W.districts) if (d.campaign) W.story[d.campaign] = d;
}
function claimDistrict(d) {
  const s = S.districts[d.id];
  if (s.owned) return;
  s.owned = true; s.inf = 100; S.perkPts++; countHolds(); dsGlow('district');
  for (const p of G.peds) if (p.kind === 'gang') p.hostile = false;
  if (S.campaign.focus === d.id) S.campaign.focus = null;   // the path is walked: choose the next
  if (!leadDistrict()) askLead(5.5);
  if (d.campaign !== 'exchange' && !districtsRemaining() && !S.districts[W.story.exchange.id].owned)
    toast(firstName(W.story.exchange) + ' at the Exchange wants to see you. The rest of the coast is yours.', true);
}
function checkCountyWin() {
  if (S.won || !W.districts.every(d => S.districts[d.id].owned)) return;
  S.won = true;
  const save = S;
  setTimeout(() => { if (G.state === 'play' && S === save) openPanel('win'); }, 4200);
}
function districtsRemaining() {
  return W.districts.filter(d => d.campaign !== 'exchange' && !S.districts[d.id].owned).length;
}
function nextStoryJob(d) {
  if (S.districts[d.id].owned) return null;
  switch (d.campaign) {
    case 'campus': return S.campaign.rehearsed ? 'demo' : 'rehearsal';
    case 'league': return S.campaign.qualified ? 'switchback' : 'qualifier';
    case 'exchange': return 'reserve';
    default: return null;
  }
}
function storyAvailable(o) { return nextStoryJob(W.districts[o.d]) === o.type; }
function deedBalance() {
  return S.cash < DEED_PRICE ? fmtCash(DEED_PRICE - S.cash) + ' to go' : 'Ready to buy';
}
function storyDescription(d) {
  if (S.districts[d.id].owned) {
    if (d.campaign === 'campus' && S.campaign.contract) return S.campaign.contract === 'press' ? 'The drivers’ cooperative runs dispatch.' : 'The founder put you in charge of the fleet.';
    return 'Yours. Pays ' + fmtCash(takeOf(d)) + ' each morning.';
  }
  if (d.campaign === 'capital') return 'The whole district costs ' + fmtCash(DEED_PRICE) + '. ' + deedBalance() + '.';
  return STORY_JOBS[nextStoryJob(d)][1] + (d.campaign === 'exchange' && districtsRemaining() ? ' The more of the coast you hold, the fewer cars the chairman can send after you.' : '');
}
function campaignVoice(d) {
  switch (d.campaign) {
    case 'capital':
      if (S.districts[d.id].owned) return '“The parking receipts are yours now. So are the complaints.”';
      if (S.campaign.contract === 'press') return '“Watched your taxi clip twice. Expensive stunt. Can you afford real paper?”';
      if (S.campaign.contract === 'fleet') return '“I hear your funding cleared. Let me show you what it buys.”';
      return '“Price is on the sign. Includes the parking meters. They’re the good part.”';
    case 'campus': return S.districts[d.id].owned ? storyDescription(d) : '“The cab drives itself. You start Monday.”';
    case 'league': return '“I take your car at the turn. You take mine. Bring something interesting.”';
    case 'exchange': return districtsRemaining() ? '“They loaded the reserve this morning. Half the coast still works for the chairman, so expect company.”' : '“They loaded the reserve this morning. They usually wait for Friday.”';
  }
}
function buyDistrict(d) {
  if (!d || d.campaign !== 'capital' || S.districts[d.id].owned || !spend(DEED_PRICE)) return false;
  claimDistrict(d);
  if (!S.districts[W.story.league.id].owned) toast('“Deed’s filed. The League has a spare car if you want to earn some of that back.”', true);
  banner('DEED SIGNED', d.name + ' is yours. +1 perk point', 'sign');
  checkCountyWin(); saveGame(); return true;
}
function visibleLead() { return !G.quest && !G.waypoint && !G.retry && !P.dead && !G.heat.level && G.lead; }
// Your path: the district whose lead you follow (S.campaign.focus), until you hold it or choose another. The user asked
// to be given several leads, "with the easiest first", and to choose one (2026-12-28), so the game never picks one
// itself: with none chosen the HUD card says to choose, and nothing is drawn on the road.
function leadDistrict() {
  const d = W.districts[S.campaign.focus];
  return d && !S.districts[d.id].owned ? d : null;
}
const noLead = () => !!S.intro && !leadDistrict() && !S.won && S.districts.some(s => !s.owned);
// The leads to choose from, easiest first: the two easiest districts still to take, the one you have done most in, and
// one of each difficulty not among them yet. The rest are on the Districts tab.
const LEADS = 4, byEase = (a, b) => a.diff - b.diff || a.tier - b.tier;
function leads() {
  const free = W.districts.filter(d => !S.districts[d.id].owned).sort(byEase), pick = free.slice(0, 2), add = d => { if (d && pick.length < LEADS && !pick.includes(d)) pick.push(d); };
  add(free.filter(d => S.districts[d.id].inf > 0).sort((a, b) => S.districts[b.id].inf - S.districts[a.id].inf)[0]);
  for (const d of free) if (!pick.some(p => p.diff === d.diff)) add(d);
  free.forEach(add);
  return pick.sort(byEase);
}
// Opens the leads by itself (panel kind 'leads') t seconds from now: after the first day, when a district is taken and
// when a save with no path is loaded. It waits for a calm moment (stepGps).
function askLead(t) { G.askLead = G.time + t; }
function stepAskLead() {
  if (!G.askLead || G.time < G.askLead || UI.panel || G.quest || G.retry || P.dead || G.heat.level || (P.veh && Math.abs(P.veh.speed) > 40)) return;
  G.askLead = 0;
  if (noLead()) openPanel('leads');
}
// The districts in play: those held or started (pull, or a safehouse bought: home's is free), your path's, and the
// two easiest gang districts that are still to be taken. Only their payphones are on the radar (`G.open`, made
// with the lead in stepGps), so it shows the work near what you are doing; any payphone still answers.
function openDistricts() {
  const open = new Set(), lead = leadDistrict();
  if (lead) open.add(lead.id);
  for (const d of W.districts) { const s = S.districts[d.id]; if (s.owned || s.inf > 0 || S.safe[d.id]) open.add(d.id); }
  W.districts.filter(d => !d.campaign && !S.districts[d.id].owned).sort(byEase).slice(0, 2).forEach(d => open.add(d.id));
  return open;
}
function campaignLead() {
  if (!S.intro || S.won || G.quest || G.waypoint || G.retry || P.dead || G.heat.level) return null;
  const d = leadDistrict(), c = S.campaign;
  if (!d) return null;
  let poi = d.pois.contact[0], text;
  const st = districtStep(d);
  switch (st.kind) {
    case 'deed': text = !st.short ? 'Sign the deed' : c.listed ? 'Take a paying job at the sales office' : 'Meet the district owner'; break;
    case 'pull': text = 'Take a job for ' + firstName(d); break;
    case 'safe': if (st.short) text = 'Earn cash for the safehouse'; else { text = 'Buy the safehouse'; poi = d.pois.safehouse[0]; } break;
    case 'ready': text = 'Launch the takeover'; break;
    default: text = st.title;   // the big job, or the next mission of a story
  }
  return { d, poi, text };
}
// The one next step towards holding a district, from the save alone. The contact's board, the lead, the Districts tab and
// the payout all read it, so they never name different things. kind: pull, big, safe, ready (a gang's district), story, deed
// (the special ones), or owned. short: the money still missing.
function districtStep(d) {
  const s = S.districts[d.id], need = n => Math.max(0, n - S.cash);
  if (s.owned) return { kind: 'owned' };
  if (d.campaign === 'capital') return { kind: 'deed', cost: DEED_PRICE, short: need(DEED_PRICE) };
  if (d.campaign) { const type = nextStoryJob(d); return { kind: 'story', type, title: STORY_JOBS[type][0] }; }
  const t = takeoverState(d);
  if (!t.inf) return { kind: 'pull', left: 100 - s.inf };
  if (!t.big) return { kind: 'big', title: DKIND[d.key].bigTitle };
  if (!t.safe) return { kind: 'safe', cost: safePrice(d), short: need(safePrice(d)) };
  return { kind: 'ready' };
}
// The line under a payout: what to do next here. "One more job" only if a job on the contact's board would do it.
function payNext(d) {
  const st = districtStep(d), who = firstName(d), path = leadDistrict();
  let text = '';
  switch (st.kind) {
    case 'pull': text = boardOffers(d.pois.contact[0]).some(o => o.inf >= st.left) ? 'One more job for ' + who + ' can unlock the big job' : 'Any job here builds pull · ' + st.left + '% to go'; break;
    case 'big': text = 'Return to ' + who + ' for the big job: ' + st.title; break;
    case 'safe': text = st.short ? 'Save for the safehouse · ' + fmtCash(st.short) + ' to go' : 'Buy the safehouse · ' + fmtCash(st.cost); break;
    case 'ready': text = 'Return to ' + who + ' to launch the takeover'; break;
    case 'story': text = 'Return to ' + who + ' for ' + st.title; break;
    case 'deed': text = st.short ? 'Save for the deed · ' + fmtCash(st.short) + ' to go' : 'Return to ' + who + ' to buy the deed'; break;
    default: { const l = campaignLead(); return l ? 'Your path, ' + l.d.name + ': ' + l.text : ''; }
  }
  return (path && path !== d ? d.name + ': ' : '') + text;   // earned away from your path: the path itself stays as it is
}
function storyOffer(d) {
  const type = nextStoryJob(d);
  if (!type) return null;
  const [title, text] = STORY_JOBS[type], captures = ['demo', 'switchback', 'reserve'].includes(type);
  return { type, title, text, id: _id++, story: true, captures, d: d.id, src: d.pois.contact[0].id, tier: d.lv,
    label: DISTRICT_STORY[d.campaign], xp: captures ? 300 : 60, cash: captures ? [0, 2500, 3500, 5000, 8000][d.diff] : 350, inf: 0, data: {} };
}
function storyCompleted(q) {
  if (q.type === 'rehearsal') S.campaign.rehearsed = true;
  if (q.type === 'qualifier') S.campaign.qualified = true;
  if (q.type === 'rehearsal') toast('“Smooth enough for the brochure. Come back for press day.”', true);
  if (q.type === 'demo') {
    S.campaign.contract = q.contract;
    const seller = !S.districts[W.story.capital.id].owned;
    const line = q.contract === 'press' ? 'Dispatch is yours. Every camera caught you climbing out.' : 'The cheque cleared. The founder hands you the fleet keys.';
    toast(line + (seller ? ' The owner of ' + W.story.capital.name + ' wants to meet you.' : ''), true);
  }
}
// lent: the car goes back to its owner when the job ends, however it ends (releaseStoryCars).
function storyCar(q, type, p, tag, color, lent) {
  const v = makeVehicle(type, p.rx, p.ry, p.nx ? Math.PI / 2 : 0, { q, tag, color, parked: true, owned: true, lent: !!lent });
  q.ents.push(v); return v;
}
function storyMark(q, p, obj, hud = '') {
  q.obj = obj; q.hud = hud; q.markers = [mk(p.rx ?? p.x, p.ry ?? p.y, 'goal', 90)]; G.gpsT = 0;
}
function markCar(q, v, obj, hud) {
  q.obj = obj; q.hud = hud; q.markers = [mk(v.x, v.y, 'pickup', 50, v)]; G.gpsT = 0;
}
// When a story job ends, won, failed or walked away from, a lent car goes back to its owner: the player gets out and it
// drives off (the demo taxi drives itself, as advertised). The car the player brought, the loaner they raced in and a car
// given as a reward stay where they are; a loaner nobody drove drives off too, so the next race does not park another on
// top of it. Without this a lost or abandoned race left the champion's car with the player.
function releaseStoryCars(q) {
  for (const v of q.ents) {
    if (!v.t) continue;
    v.tag = ''; v.noWreck = false;
    if (v.ai && v.ai.kind === 'racer') { v.ai = null; v.npc = false; v.parked = true; v.in.thr = 0; v.in.hb = true; }
    if (v === q.first && q.stage === 2 && !v.wreck) v.hp = Math.max(v.hp, q.firstHp);   // the club pays for what the champion broke
    const yours = !v.lent && (v === P.veh || v === q.brought || v === q.first);   // a loaner nobody drove goes too
    if (yours || v.wreck || v.gone) continue;
    if (v === P.veh) { v.speed = 0; v.vx = 0; v.vy = 0; exitVehicle(); }
    v.lent = false; v.owned = false; v.vip = false; v.eng = 1; v.parked = false;
    toTraffic(v);
  }
}
const taxiDemo = {
  start(q) {
    const d = W.districts[q.d];
    q.car = storyCar(q, 'taxi', d.pois.contact[0], 'NO DRIVER', '#b9bcc4', true);
    const press = d.pois.hq[0];
    const reporter = makePed('vip', press.x, press.y, { q, state: 'wait', shirt: '#e2574c' });
    q.ents.push(reporter);
    markCar(q, q.car, 'Get in the demo taxi', '“Keep your head below the window.”');
  },
  update(q) {
    const d = W.districts[q.d], press = d.pois.hq[0], depot = d.pois.safehouse[0];
    if (q.car.wreck || q.car.gone) { failQuest('The demo taxi needs a workshop.'); return; }
    if (q.stage === 0 && P.veh === q.car) {
      q.stage = 1;
      storyMark(q, press, q.type === 'demo' ? 'Pull up beside the press' : 'Rehearse the press stop',
        q.type === 'demo' ? 'Get out at the cameras to expose the driver.' : 'Stop smoothly for the photographer.');
    } else if (q.stage === 1 && P.veh === q.car && reach(q.markers[0], true)) {
      if (q.type === 'rehearsal') { finishQuest(); return; }
      q.stage = 2; storyMark(q, depot, 'Drive to dispatch, or step out here', sayFor('Tap EXIT', 'Press E', 'Press ' + pb('N')) + ' at the cameras to give dispatch to the drivers.');
    } else if (q.stage === 2 && P.veh === q.car && reach(q.markers[0], true)) {
      q.contract = 'fleet'; q.car.lent = false; finishQuest();   // the founder hands you the fleet keys: this cab is yours
    }
    if (G.quest === q && q.stage) backToCar(q, P.veh !== q.car);
  },
  event(q, ev, v) {
    if (q.type !== 'demo' || q.stage < 1 || ev !== 'exit' || v !== q.car || Math.abs(v.speed) > 40) return;
    const p = W.districts[q.d].pois.hq[0];
    if (dist(v.x, v.y, p.rx, p.ry) < 110) { q.contract = 'press'; finishQuest(); }
  }
};
QRUN.rehearsal = QRUN.demo = taxiDemo;

// Both drivers are timed from the same start on each leg. Time spent in the swap bay belongs to neither.
function leagueCourse(d) {
  const office = d.pois.contact[0], a = nearestNode(office.rx, office.ry);
  const nodes = d.nodeIds.map(id => W.nodes[id]).filter(n => n !== a);
  nodes.sort((l, r) => Math.abs(dist(a.x, a.y, l.x, l.y) - 1900) - Math.abs(dist(a.x, a.y, r.x, r.y) - 1900));
  const path = routePts(a.x, a.y, nodes[0].x, nodes[0].y).pts;
  const pts = [a];
  for (const p of path) if (dist(p.x, p.y, pts.at(-1).x, pts.at(-1).y) > 40) pts.push(p);
  return pts;
}
function gridCar(v, pts, side) {
  const a = pts[0], b = pts[1], angle = Math.atan2(b.y - a.y, b.x - a.x);
  Object.assign(v, { x: a.x - side * Math.sin(angle), y: a.y + side * Math.cos(angle), a: angle,
    speed: 0, vx: 0, vy: 0, npc: false, ai: null, parked: false, eng: 1 });
}
function leagueLeg(q, back) {
  const pts = back ? q.course.slice().reverse() : q.course;
  const mine = back ? q.champ : q.first, theirs = back ? q.first : q.champ;
  gridCar(mine, pts, 19); gridCar(theirs, pts, -19);
  if (P.veh !== mine) enterVehicle(mine);
  P.x = mine.x; P.y = mine.y;
  startRacer(theirs, pts, false, 0.72); theirs.ai.go = true;
  theirs.tag = 'Champion'; mine.tag = '';
  // The champion never wrecks a car: a race you drove cleanly is never lost to their crash, and your own car comes
  // back from leg 2 in one piece. Yours can be wrecked, as always.
  theirs.noWreck = true; mine.noWreck = false;
  Object.assign(q, { stage: back ? 2 : 1, leg: pts, cp: 1, car: mine, rival: theirs, started: q.t, myTime: null, rivalTime: null });
  leagueMarker(q);
}
function leagueMarker(q) {
  storyMark(q, q.leg[q.cp], (q.stage === 1 ? 'Key swap' : 'Finish') + ' · gate ' + q.cp + ' of ' + (q.leg.length - 1),
    q.stage === 1 ? 'Both legs count.' : 'At the swap: ' + Math.abs(q.gap).toFixed(1) + ' s ' + (q.gap <= 0 ? 'ahead' : 'behind'));
}
const leagueRace = {
  start(q) {
    const d = W.districts[q.d], p = d.pois.contact[0];
    q.course = leagueCourse(d);
    q.loan = storyCar(q, 'compact', p, 'Club loaner', '#f0a03c');
    if (q.data.entry && !P.veh) {
      const r = q.data.entry;
      const entry = makeVehicle(r.type, p.rx + p.ny * 75, p.ry - p.nx * 75, q.loan.a, { ...r, q, owned: true, parked: true });
      q.brought = entry; q.ents.push(entry);
    }
    const grid = q.course[0];
    storyMark(q, grid, 'Bring a car to the start', 'Borrow the marked Pip at the contact, or bring your own car.');
  },
  update(q) {
    if (!q.stage) {
      const v = P.veh;
      if (!v || v.t.bike || v.t.boat || v.t.pedal || !reach(q.markers[0], true)) return;
      if (v !== q.loan) { q.brought = v; q.data.entry = carRecord(v); v.q = q; if (!q.ents.includes(v)) q.ents.push(v); }
      q.first = v; q.firstHp = v.hp;
      q.champ = storyCar(q, 'sports', W.districts[q.d].pois.contact[0], 'Champion', '#e2574c', true);
      leagueLeg(q, false); return;
    }
    if (q.car.wreck || q.car.gone) { failQuest('Your race car is out.'); return; }
    if (q.rival.wreck || q.rival.gone) { failQuest('The champion’s car went in the water. The marshal calls the race off.'); return; }
    const elapsed = q.t - q.started;
    if (q.rival === P.veh) { failQuest('The champion needs that car for this leg.'); return; }
    if (q.rival.ai && q.rival.ai.done && q.rivalTime === null) q.rivalTime = elapsed;
    backToCar(q, P.veh !== q.car);
    if (P.veh !== q.car) return;
    if (q.myTime === null) {
      const p = q.leg[q.cp];
      if (dist(P.x, P.y, p.x, p.y) < 100) {
        if (++q.cp < q.leg.length) leagueMarker(q);
        else { q.myTime = elapsed; q.obj = 'Park in the timing bay'; q.hud = 'The marshal is taking the split.'; }
      }
    }
    // A stranded rival gets a marshal's tow and a time penalty. The player can always finish a clean run.
    if (q.myTime !== null && q.rivalTime === null && elapsed >= q.myTime + 12) q.rivalTime = elapsed;
    if (q.myTime === null || q.rivalTime === null) return;
    if (q.stage === 1) {
      q.gap = q.myTime - q.rivalTime;
      for (const v of [q.first, q.champ]) v.hp = Math.max(v.hp, v.maxHp * 0.6);   // the crew patches both cars at the swap
      leagueLeg(q, true); toast('Keys across. You have the champion’s ' + q.champ.t.name + '.', true);
    } else {
      // keys back at the line: you get into the car you started in, and the champion takes theirs home
      const diff = q.gap + q.myTime - q.rivalTime, v = q.first;
      v.hp = Math.max(v.hp, q.firstHp); gridCar(v, q.course, -19); v.parked = true;
      enterVehicle(v); P.x = v.x; P.y = v.y;
      if (q.type === 'switchback' && diff > 0) { failQuest('The champion won by ' + diff.toFixed(1) + ' s across both legs.'); return; }
      toast(q.type === 'qualifier' ? 'Your name is on the championship grid.' : 'The league hands you the keys.', true);
      finishQuest();
    }
  }
};
QRUN.qualifier = QRUN.switchback = leagueRace;

QRUN.reserve = {
  start(q) {
    const d = W.districts[q.d], bay = W.story.capital.pois.hq[0];
    q.car = storyCar(q, 'van', bay, 'County reserve', '#b9bcc4', true);
    const kerb = { ...bay, rx: bay.rx + bay.ny * 85, ry: bay.ry - bay.nx * 85 };
    const champ = S.districts[W.story.league.id].owned, mine = S.districts[W.story.capital.id].owned ? 'your' : 'the';
    q.cover = storyCar(q, 'sports', kerb, champ ? 'League champion' : 'Escort car', '#e2574c', true);
    q.car.vip = true;
    const tip = S.campaign.contract === 'press' ? 'Dispatch saw the van at ' + mine + ' Capital loading bay.' : S.campaign.contract === 'fleet' ? 'Your fleet logged the van in ' + mine + ' Capital loading bay.' : 'A cab driver spotted the van in ' + mine + ' Capital loading bay.';
    markCar(q, q.car, champ ? 'Take the van or the champion’s car' : 'Take the van, or the red car to escort it', tip);
    q.exchange = d.pois.hq[0];
  },
  update(q, dt) {
    if (q.car.wreck || q.car.gone) { failQuest('The reserve van is wrecked.'); return; }
    if (q.stage === 0 && (P.veh === q.car || P.veh === q.cover)) {
      q.stage = 1;
      if (P.veh === q.cover) {
        const path = routePts(q.car.x, q.car.y, q.exchange.rx, q.exchange.ry);
        if (path) { q.car.parked = false; q.car.eng = 1; startRacer(q.car, path.pts, false, 0.8); q.car.ai.go = true; }
      }
      storyMark(q, q.exchange, 'Bring the reserve to the Exchange', 'The chairman sent company cars.');
      spawnChasers(q, 2 + Math.min(3, Math.ceil(districtsRemaining() / 3)), 4);   // 2 with the rest of the coast yours, 5 with none of it
    } else if (q.stage === 1) {
      const loaded = dist(q.car.x, q.car.y, q.exchange.rx, q.exchange.ry) < 140;
      // escorting: far behind, on foot, or the van stands still somewhere, and the marker goes to the van
      q.still = !loaded && Math.abs(q.car.speed) < 15 ? (q.still || 0) + dt : 0; q.loaded = loaded;
      q.adrift = P.veh !== q.car && !loaded && (!P.veh || q.still > 4 || dist(P.x, P.y, q.car.x, q.car.y) > (q.adrift ? 420 : 650));
      backToCar(q, q.adrift);
      if (P.veh === q.car) {
        q.obj = 'Bring the reserve to the Exchange';
        q.hud = 'Van condition · ' + Math.ceil(q.car.hp / q.car.maxHp * 100) + '%';
      } else {
        q.obj = 'See the reserve van home';
        q.hud = loaded ? 'Meet the van at the Exchange.' : 'Stay with the van. Take the wheel if it gets stuck.';
      }
      if (loaded && dist(P.x, P.y, q.exchange.rx, q.exchange.ry) < 150 && (!P.veh || Math.abs(P.veh.speed) < 40)) finishQuest();
    }
  }
};
