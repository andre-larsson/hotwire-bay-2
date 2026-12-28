// The district stories (12-story.js): drives the contact panels and the milestones of each story on one county, then
// starts every story job on each seed of tools/test-world.mjs. Run with node tools/drive.mjs tools/campaign.mjs.
export default async ({ evaluate, logs }) => {
  function play() {
    startGame('harbor'); closePanel(); S.intro = 1;
    const { campus, capital, league, exchange } = W.story;
    const reports = [];
    function check(ok, label) { if (!ok) throw Error(label); reports.push(label); }
    function click(act) {
      const button = document.querySelector('#panel [data-act="' + act + '"]:not(:disabled)');
      if (!button) throw Error('Missing button: ' + act);
      button.click();
    }
    function offer(d) {
      openPoi(d.pois.contact[0]); click('story'); closePanel();
      return G.quest;
    }
    function arrive(q) {
      const m = q.markers[0], e = m.e || m;
      P.x = e.x; P.y = e.y;
      if (P.veh) Object.assign(P.veh, { x: P.x, y: P.y, vx: 0, vy: 0, speed: 0 });
      stepQuest(1 / 60);
    }
    function retry() { failQuest('QA checkpoint'); openRetry(); click('retry'); return G.quest; }
    function demo(outcome) {
      const q = offer(campus); enterVehicle(q.car); stepQuest(0.1); arrive(q);
      if (outcome === 'press') exitVehicle(); else arrive(q);
      check(!G.quest && S.campaign.contract === outcome && S.districts[campus.id].owned, 'Campus contract · ' + outcome);
      if (outcome === 'press') check(!P.veh && q.car.ai?.kind === 'traffic' && !q.car.owned, 'Exposed: the cab drives itself away');
      else check(P.veh === q.car && q.car.owned && !q.car.lent, 'Fleet keys: the cab is yours');
    }
    // the swap, then walking away in the champion's car: they take it back
    function abandonLegTwo(q) {
      enterVehicle(q.loan); arrive(q);
      for (let i = 1; i < q.leg.length; i++) { q.t += 0.6; if (i === q.leg.length - 1) q.rival.ai.done = true; arrive(q); }
      check(q.stage === 2 && P.veh === q.champ && q.rival.noWreck && !q.car.noWreck, 'Leg 2 in the champion’s car, theirs cannot be wrecked');
      failQuest('You walked away from it.', true);
      check(P.veh !== q.champ && q.champ.ai?.kind === 'traffic' && !q.champ.owned && !q.loan.noWreck, 'Walking away hands the champion’s car back');
    }
    function race(q, lose, own) {
      const car = own || q.loan;
      enterVehicle(car); arrive(q);
      check(q.stage === 1 && q.car === car && q.rival.ai.go, q.title + ' · starts with selected car');
      const legs = [];
      for (let leg = 1; leg <= 2; leg++) {
        const driver = q.car;
        for (let i = 1; i < q.leg.length; i++) {
          q.t += 0.6;
          if (i === q.leg.length - 1) {
            q.rival.ai.done = true;
            if (lose && leg === 1) { stepQuest(0.01); q.t += 15; }
          }
          arrive(q);
        }
        legs.push(driver);
      }
      check(legs[1] === q.champ && q.first === legs[0], q.title + ' · cars traded');
    }
    // no path until you choose one: a few leads, the easiest first, of several difficulties; and every district can be
    // taken from the start, Downtown too
    const ease = leads();
    check(!campaignLead() && noLead() && ease.length === 4 && ease[0].id === W.starter && ease.every((d, i) => !i || ease[i - 1].diff <= d.diff) && new Set(ease.map(d => d.diff)).size >= 3, 'Four leads to choose from, the easiest first (' + ease.map(d => d.name + ' ' + d.diff).join(', ') + ')');
    updateHud(0.1); check(document.getElementById('jobObj').textContent === 'Choose your next district', 'The card says to choose');
    {
      const q = offer(exchange); check(q.type === 'reserve' && q.cover.tag === 'Escort car', 'Downtown can be tried first'); enterVehicle(q.car); stepQuest(0.1);
      const n = q.ents.filter(e => e.ai && e.ai.kind === 'chaser').length; check(n === 5, 'with five cars after you (' + n + ')'); failQuest('', true); if (P.veh) exitVehicle(); G.heat.v = G.heat.level = 0; P.x = W.home.x; P.y = W.home.y;
    }
    {
      // any district can be followed, and comes first on the Districts tab; its contact's card names one step of the
      // takeover and shows the takeover only once it can be launched; the radar's payphones are the districts in play
      const gang = W.districts.filter(d => !d.campaign && d.id !== W.starter).sort((a, b) => a.tier - b.tier)[0], s = S.districts[gang.id];
      const card = () => { openPoi(gang.pois.contact[0]); const o = { next: document.querySelector('#panel .pull span').textContent, launch: !!document.querySelector('#panel [data-arg=takeover]') }; closePanel(); return o; };
      openPanel('status', null, 'city'); document.querySelector('#panel [data-act=follow][data-arg="' + gang.id + '"]').click();
      check(S.campaign.focus === gang.id && campaignLead().d === gang, 'Follow a gang district');
      openPanel('status', null, 'city'); check(document.querySelector('#panel .row.lead canvas.face').dataset.face === String(gang.id), 'The followed district comes first'); closePanel();
      G.leadT = 0; stepGps(1 / 60);
      check(G.open.has(gang.id) && G.open.has(W.starter) && W.pois.some(p => p.type === 'phone' && !phoneOpen(p)), 'Payphones of the districts in play');
      UI.mapMode = 'local'; openPanel('status', null, 'map'); drawBigMap(); closePanel(); UI.mapMode = 'region';
      let c = card(); check(/^Next: Run jobs for /.test(c.next) && !c.launch, 'One step, no takeover yet');
      const was = { safe: S.safe[gang.id] };
      Object.assign(s, { inf: 100, big: 1 }); S.safe[gang.id] = false; c = card(); check(/^Next: Buy the safehouse/.test(c.next) && !c.launch, 'The safehouse step');
      S.safe[gang.id] = true; c = card(); check(/^Next: Launch the takeover/.test(c.next) && c.launch, 'The takeover, at rank 1, once it can be launched');
      Object.assign(s, { inf: 0, big: 0 }); S.safe[gang.id] = was.safe;
      openPoi(capital.pois.contact[0]); closePanel(); check(S.campaign.listed && S.campaign.focus === gang.id, 'Meeting another contact keeps your path'); S.campaign.listed = false;
      S.campaign.focus = null; G.leadT = 0; check(!campaignLead(), 'No path again');
    }
    {
      // the sign over a gang's HQ says whose it is, and a line below names the next step; nothing marks one in a story
      // district or in one you hold
      const gang = W.districts.filter(d => !d.campaign).sort((a, b) => a.tier - b.tier)[0], s = S.districts[gang.id], pois = W.pois;
      const was = { x: P.x, y: P.y, rank: S.rank, safe: S.safe[gang.id], fog: FOG.seen.slice() }, who = firstName(gang);
      const says = () => { updateHud(0.1); const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; };
      const go = d => { const p = d.pois.hq[0]; P.x = G.cam.x = p.x; P.y = G.cam.y = p.y; W.pois = [p]; FOG.seen.fill(1); };   // that place and no other
      const marks = d => {   // which of the maps and the street draw it, and what its sign says
        go(d); UI.mapMode = 'local'; openPanel('status', null, 'map');
        const seen = [], icon = poiIcon, text = CanvasRenderingContext2D.prototype.fillText; let where = '';
        poiIcon = (c, type) => { if (type === 'hq') seen.push(where); };
        CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (where === 'street' && /HQ/.test(t)) seen.push(t); return text.call(this, t, ...a); };
        try { where = 'map'; drawBigMap(); where = 'radar'; drawRadar(); where = 'street'; render(); }
        finally { poiIcon = icon; CanvasRenderingContext2D.prototype.fillText = text; closePanel(); UI.mapMode = 'region'; }
        return seen.join();
      };
      openPanel('status', null, 'map'); const legend = document.querySelector('#panel .legend').textContent; closePanel(); check(legend.includes('Gang HQ') && !/rival/i.test(legend), 'The legend calls it Gang HQ');
      const sign = 'map,radar,street,HQ of ' + gang.gang.name, m = marks(gang); check(m === sign, 'A gang’s HQ on the maps and the street, with the gang’s name (' + m + ')');
      for (const d of [campus, capital, league, exchange]) { const n = marks(d); check(n === '' && !hqText(), 'No HQ in ' + d.campaign + ' ' + n); }
      go(gang); if (P.veh) exitVehicle(); go(gang);
      let t = hqText(); check(t.startsWith('To take over ' + gang.name + '\nRun jobs for ' + who + ' · pull '), 'At the HQ, the next step (' + t.replace('\n', ' / ') + ')');
      check(says() === t || /Pick|Take|Jack/.test(says()), 'on the line at the foot of the screen');
      const toasts = () => [...document.querySelectorAll('.toast')].filter(e => e.textContent.startsWith('To take over')).length, n = toasts();
      IN.touch = true; updateHud(0.1); updateHud(0.1); IN.touch = false; check(toasts() === n + 1, 'and one message on a touch screen');
      Object.assign(s, { inf: 100, big: 1 }); S.safe[gang.id] = true; S.rank = RANKS.length;
      check(hqText() === 'Launch the takeover from ' + who, 'At the HQ, once the takeover can be launched');
      G.quest = { markers: [] }; t = hqText(); G.quest = null; check(t === '', 'Quiet during a job');
      s.owned = true; check(marks(gang) === '' && !hqText(), 'No HQ in a district you hold');
      W.pois = pois; Object.assign(s, { inf: 0, big: 0, owned: false }); S.safe[gang.id] = was.safe; S.rank = was.rank; P.x = was.x; P.y = was.y; FOG.seen.set(was.fog); updateHud(0.1);
    }
    S.campaign.focus = campus.id;
    offer(campus); let q = retry();
    enterVehicle(q.car); stepQuest(0.1); arrive(q);
    check(S.campaign.rehearsed && !S.districts[campus.id].owned, 'Rehearsal checkpoint');
    check(!P.veh && q.car.ai?.kind === 'traffic' && !q.car.owned, 'Rehearsal: the cab drives itself home');
    saveGame(); const saved = JSON.stringify(readSave()); startGame(S.seed, JSON.parse(saved));
    check(nextStoryJob(campus) === 'demo' && campaignLead().d === campus, 'Resume after rehearsal');
    demo('press');
    startGame(S.seed, JSON.parse(saved));
    demo('fleet');
    check(!campaignLead() && G.askLead > G.time, 'A district taken: the next leads are on their way');
    S.campaign.focus = league.id;
    G.waypoint = { x: P.x + 500, y: P.y }; check(!campaignLead(), 'Manual waypoint wins'); G.waypoint = null;
    // a lead gets the route line and the pointer, but the sat-nav voice only speaks for a job marker or a waypoint
    G.leadT = 0; G.gpsT = 0; stepGps(1 / 60); stepSatnav(1 / 60);
    check(G.nav?.lead && !NAV.goal && navOn(), 'Sat-nav stays quiet for a lead');
    G.waypoint = { x: G.nav.x, y: G.nav.y }; G.gpsT = 0; stepGps(1 / 60); stepSatnav(1 / 60);
    check(!G.nav.lead && !!NAV.goal, 'Sat-nav speaks for a waypoint'); G.waypoint = null; stepGps(1 / 60); stepSatnav(1 / 60);
    q = offer(league); q = retry(); race(q, false);
    check(S.campaign.qualified && !S.districts[capital.id].owned, 'Qualifier before purchasing Capital');
    check(P.veh === q.loan && q.champ.ai?.kind === 'traffic' && !q.champ.owned, 'Qualifier: back in the loaner, the champion drives home');
    abandonLegTwo(offer(league));
    const before = S.cash;
    openPoi(capital.pois.contact[0]); check(!document.querySelector('[data-act=deed]:not(:disabled)'), 'Insufficient funds'); closePanel();
    q = offer(league); const prize = q.cash;
    race(q, true);
    check(!!G.retry && !S.districts[league.id].owned, 'First-leg deficit loses championship');
    check(P.veh === q.first && q.champ.ai?.kind === 'traffic', 'After a loss the champion takes their car home');
    openRetry(); click('retry'); q = G.quest;
    const own = makeVehicle('pickup', P.x, P.y, 0, { owned: true }); race(q, false, own);
    check(!leadDistrict(), 'The path ends with the district');
    check(S.districts[league.id].owned && P.veh === own && S.cash === before + prize, 'Won league, kept own car and purse');
    const ordinary = W.districts[W.starter], job = genOffer('courier', ordinary.pois.contact[0]); startQuest(job);
    S.cash = DEED_PRICE + 17; openPoi(capital.pois.contact[0]); click('deed');
    check(S.cash === DEED_PRICE + 17 && !S.districts[capital.id].owned, 'Deed review leaves wallet alone');
    click('signdeed');
    check(S.cash === 17 && G.quest.id === job.id && S.districts[capital.id].owned && !buyDistrict(capital), 'Cash debited once during another job');
    failQuest('', true);
    for (const d of W.districts) if (d !== exchange && d !== ordinary && !S.districts[d.id].owned) claimDistrict(d);
    claimDistrict(ordinary);
    check(leads().length === 1 && leads()[0] === exchange, 'Only Downtown is left to choose'); S.campaign.focus = exchange.id;
    q = offer(exchange); q = retry(); enterVehicle(q.cover); stepQuest(0.1);
    check(q.cover.tag === 'League champion' && q.ents.filter(e => e.ai && e.ai.kind === 'chaser').length === 2, 'The champion helps, and two cars come');
    check(q.car.ai?.go && P.veh === q.cover, 'Champion drives reserve van when player takes escort car');
    q.car.x = q.exchange.rx; q.car.y = q.exchange.ry; arrive(q);
    check(S.won && !G.quest && S.districts[exchange.id].owned && readSave().won, 'Reserve delivered and county win saved');
    const old = readSave(); delete old.campaign; startGame(old.seed, old);
    check(S.won && !campaignLead() && !storyOffer(campus), 'Old completed save keeps every district');
    return reports;
  }
  // Every story job starts on a county: the taxi's stops are a drive apart, the league has a course, and the reserve
  // van has a road to the Exchange. Prints how far each is (metres), with the road from home to the first lead.
  function county(seed) {
    try {
      startGame(seed); closePanel(); S.intro = 1; G.god = true;
      const { campus, league, exchange } = W.story, out = { seed, diff: W.districts.slice().sort(byEase).map(d => d.diff).join('') }, bad = [];
      const need = (ok, what) => { if (!ok) bad.push(what); };
      need(/^1+2+3+4+$/.test(out.diff) && W.districts[W.starter].diff === 1, 'districts of every difficulty');
      const m10 = v => Math.round(v / 10);
      const lead = routePts(W.home.x, W.home.y, campus.pois.contact[0].x, campus.pois.contact[0].y);
      out.lead = lead ? m10(lead.len) : -1; need(lead, 'no road to the Campus');
      const start = d => { startQuest(storyOffer(d)); return G.quest; };
      const place = (x, y) => { P.x = x; P.y = y; if (P.veh) Object.assign(P.veh, { x, y, vx: 0, vy: 0, speed: 0 }); };
      const leave = () => { if (G.quest) failQuest('', true); if (P.veh) exitVehicle(); };
      for (const type of ['rehearsal', 'demo']) {
        S.campaign.rehearsed = type === 'demo';
        const q = start(campus); enterVehicle(q.car); place(q.car.x, q.car.y); stepQuest(0.1);
        const m = q.markers[0]; out.press = m10(dist(P.x, P.y, m.x, m.y));
        need(q.type === type && q.stage === 1 && dist(P.x, P.y, m.x, m.y) > m.r + 40, type + ': the press stop is in reach of the cab');
        place(m.x, m.y); stepQuest(0.1);
        if (type === 'demo') { const n = q.markers[0]; out.depot = m10(dist(m.x, m.y, n.x, n.y)); need(q.stage === 2 && dist(m.x, m.y, n.x, n.y) > n.r + 40, 'demo: the depot is in reach of the press'); }
        else need(!G.quest, 'rehearsal: no finish at the press');
        leave();
      }
      for (const type of ['qualifier', 'switchback']) {
        S.campaign.qualified = type === 'switchback';
        const q = start(league); let len = 0;
        for (let i = 1; i < q.course.length; i++) len += dist(q.course[i - 1].x, q.course[i - 1].y, q.course[i].x, q.course[i].y);
        out.course = m10(len); out.gates = q.course.length - 1;
        need(q.type === type && q.course.length >= 3 && len > 1200 && len < 20000, type + ': course of ' + (q.course.length - 1) + ' gates, ' + m10(len) + ' m');
        need(G.vehicles.filter(v => !v.gone && !v.npc && dist(v.x, v.y, q.loan.x, q.loan.y) < 30).length === 1, type + ': another car parked on the loaner');
        // the qualifier in a car of your own: the loaner nobody drove leaves with the job, your car stays
        const own = type === 'qualifier' && makeVehicle('pickup', q.course[0].x, q.course[0].y, 0, { owned: true }), car = own || q.loan;
        enterVehicle(car); place(q.course[0].x, q.course[0].y); stepQuest(0.1);
        need(q.stage === 1 && q.rival && q.rival.ai.go && q.first === car, type + ': does not start');
        leave();
        need(!car.gone && !car.npc && car.owned, type + ': your car went with the job');
        if (own) need(q.loan.ai?.kind === 'traffic' || q.loan.gone, 'qualifier: the unused loaner stays parked');
      }
      for (const d of W.districts) if (d !== exchange) S.districts[d.id].owned = true;
      const q = start(exchange), r = q && routePts(q.car.x, q.car.y, q.exchange.rx, q.exchange.ry);
      out.reserve = r ? m10(r.len) : -1; need(r && r.len > 600, 'reserve: no road to the Exchange');
      leave();
      out.bad = bad; return out;
    } catch (e) { return { seed, bad: ['ERR ' + e.stack] }; }
  }
  const results = await evaluate('(' + play.toString() + ')()');
  console.log(results.join('\n'));
  const bad = [];
  for (const seed of ['harbor', 'alpha', '12345', 'zzz', 'brine', 'k9', 'tuesday', 'x', 'salt-rats-41', 'mainland']) {
    const r = await evaluate('(' + county.toString() + ')(' + JSON.stringify(seed) + ')');
    console.log((r.bad.length ? 'FAIL ' : 'ok   ') + JSON.stringify(r));
    bad.push(...r.bad.map(b => seed + ': ' + b));
  }
  if (bad.length) throw Error(bad.join('\n'));
  if (logs.some(l => l.startsWith('[EXCEPTION]'))) throw Error(logs.join('\n'));
}
