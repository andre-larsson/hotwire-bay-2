// Smoke test: starts a game, generates and runs every job type for a few seconds each,
// opens every panel, raises heat to the top, and reports errors.
//   node tools/drive.mjs tools/smoke.mjs
export default async ({ evaluate, sleep, key, click }) => {
  const ev = s => evaluate(`(() => { const h = __hb, G = h.G, P = h.P, W = h.W, S = h.S; try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  let fails = 0;
  const check = (name, r) => { const bad = typeof r === 'string' && r.startsWith('ERR'); if (bad) fails++; console.log((bad ? 'FAIL ' : 'ok   ') + name.padEnd(12), typeof r === 'string' ? r : JSON.stringify(r)); };
  // What's new and the Credits from the title card: no New mark for a player with no save, a New mark for one with
  // a save who has not read this version, the list starts at the version and scrolls, the credits have their counts
  // and links that open in a new tab, and Escape and the close button go back to the title
  check('title news', await ev(`const K = 'hotwire-bay-2-version-v1', pill = () => !!document.querySelector('#btnNews .new-pill'), o = {};
    localStorage.removeItem(K); localStorage.removeItem(SAVE_KEY); showTitle(); o.fresh = pill(); o.marked = localStorage.getItem(K) === VERSION;
    localStorage.setItem(K, '0.0.1'); localStorage.setItem(SAVE_KEY, '{}'); showTitle(); o.back = pill(); localStorage.removeItem(SAVE_KEY);
    document.getElementById('btnNews').click(); const b = document.querySelector('#panel .body');
    Object.assign(o, { kind: UI.panel && UI.panel.kind, over: document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('#panel') !== null, entries: document.querySelectorAll('#panel .news section').length, top: document.querySelector('#panel .news h3').textContent.startsWith('v' + VERSION), scrolls: b.scrollHeight > b.clientHeight + 100, read: !pill() && localStorage.getItem(K) === VERSION });
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); o.esc = !UI.panel && document.getElementById('overlay').hidden && G.state === 'title';
    if (o.fresh || !o.marked || !o.back || o.kind !== 'changelog' || !o.over || o.entries !== CHANGELOG.length || !o.top || !o.scrolls || !o.read || !o.esc) throw new Error('title news: ' + JSON.stringify(o)); return o`));
  // the pitch: for a player with no save only, with the stations and the songs counted, clear of the cards and the radio
  check('  pitch', await ev(`const el = document.getElementById('pitch'), box = e => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, o = {};
    localStorage.setItem(SAVE_KEY, JSON.stringify(newSave('pier'))); showTitle(); o.saved = el.hidden; localStorage.removeItem(SAVE_KEY); showTitle(); o.fresh = !el.hidden;
    o.counts = STATIONS.length === 9 && el.textContent.includes('Nine stations, ' + TRACKS.length + ' original'); const b = box(el);
    o.clear = !['#carRadio', '.hero', '.start'].some(q => hit(b, box(document.querySelector(q)))); o.fits = b.top >= 0 && b.right <= innerWidth;
    if (!o.saved || !o.fresh || !o.counts || !o.clear || !o.fits) throw new Error('pitch: ' + JSON.stringify(o)); return o`));
  check('  credits', await ev(`document.getElementById('btnCredits').click(); const t = document.querySelector('#panel .body').textContent, links = [...document.querySelectorAll('#panel .credits a')];
    const o = { kind: UI.panel && UI.panel.kind, links: links.length, away: links.every(a => a.target === '_blank' && a.href.startsWith('https://')), counts: t.includes(TRACKS.length + ' recorded songs and ' + SCORES.length + ' pieces'), left: /[{}[\\]]/.test(t) };
    document.querySelector('#panel .x').click(); o.closed = !UI.panel && G.state === 'title';
    if (o.kind !== 'credits' || o.links < 8 || !o.away || !o.counts || o.left || !o.closed) throw new Error('credits: ' + JSON.stringify(o)); return o`));
  // the car radio on the title card: every station, Bay Talk too; on by default, but silent (no AudioContext) until a
  // click, tap or key, which a real click anywhere on the map gives; it plays the station; the dial moves it on and
  // keeps it outside the save, the power knob switches it off and that is kept too; and a new game stops it and puts
  // the first car on the station heard
  await evaluate(`localStorage.setItem('hotwire-bay-2-title-radio', 'rock'); localStorage.removeItem('hotwire-bay-2-title-radio-on'); setTimeout(() => location.reload(), 0); 1`);
  await sleep(2000);
  check('title radio', await ev(`const b = document.getElementById('trPlay'), o = { kept: TR.key === 'rock' && document.getElementById('trStation').textContent === 'Redline', freq: document.getElementById('trFreq').textContent, stations: titleStations().length, talk: titleStations().some(s => s.talk),
      on: TR.on && b.getAttribute('aria-pressed') === 'true' && document.getElementById('carRadio').classList.contains('on'), silent: !AU.ctx, says: document.getElementById('trSong').textContent };
    if (!o.kept || o.freq !== '105.9FM' || o.stations !== onAir().length || !o.talk || !o.on || !o.silent || o.says !== (matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click') + ' to listen') throw new Error('title radio: ' + JSON.stringify(o)); return o`));
  await click(760, 120);   // the map, away from every card: a real click, as a player's
  await sleep(1500);
  check('  wakes', await ev(`const e = RADIO.el, a = nowOn('rock'), o = { ctx: AU.ctx && AU.ctx.state, src: decodeURIComponent((e && e.src || '').split('/').slice(-2).join('/')), playing: !!e && !e.paused, shows: document.getElementById('trSong').textContent };
    if (o.ctx !== 'running' || !o.playing || o.src !== 'rock/' + a.t.id + '.mp3' || o.shows !== a.t.title + ' · ' + a.t.by) throw new Error('title radio: ' + JSON.stringify(o)); return o`));
  await ev(`TR.key = 'hiphop'; return 1`);
  await sleep(1500);
  check('  plays', await ev(`const e = RADIO.el, a = nowOn('hiphop'), o = { src: decodeURIComponent((e && e.src || '').split('/').slice(-2).join('/')), playing: !!e && !e.paused, shows: document.getElementById('trSong').textContent, state: G.state };
    if (!o.playing || o.src !== 'hiphop/' + a.t.id + '.mp3' || o.shows !== a.t.title + ' · ' + a.t.by) throw new Error('title radio: ' + JSON.stringify(o));
    document.getElementById('trNext').click(); const air = titleStations(); o.next = TR.key; o.kept = localStorage.getItem(TR_KEY) === TR.key;
    document.getElementById('trPlay').click(); o.stop = !TR.on && localStorage.getItem(TR_ON) === '0' && !trChoice();
    if (o.next !== air[air.findIndex(s => s.key === 'hiphop') + 1].key || !o.kept || !o.stop) throw new Error('title radio: ' + JSON.stringify(o)); return o`));
  await sleep(400);
  check('  stops', await ev(`const o = { quiet: RADIO.el.paused && !(RADIO.mb && RADIO.mb.state.playing), dark: !document.getElementById('carRadio').classList.contains('on') }; document.getElementById('trPlay').click(); o.again = TR.on && trChoice();
    if (!o.quiet || !o.dark || !o.again) throw new Error('title radio: ' + JSON.stringify(o)); return o`));
  // the band key: to Bay Talk on AM, lit, and back to the FM station it came from
  check('  band', await ev(`const k = document.getElementById('trBandKey'), o = { from: TR.key };
    k.click(); o.am = TR.key; o.lit = k.classList.contains('am') && k.getAttribute('aria-label') === 'Switch to FM' && document.getElementById('trFreq').textContent === '1090AM';
    k.click(); o.back = TR.key; o.fm = !k.classList.contains('am');
    if (o.from === 'talk' || o.am !== 'talk' || !o.lit || o.back !== o.from || !o.fm) throw new Error('title radio: ' + JSON.stringify(o)); return o`));
  // Bay Talk on the title: it plays, about the county behind the card, with no Mindful Miles and no Numbers; a new
  // county clears what it had on the wire; a piece heard there is counted in the save there is
  await ev(`TR.key = 'talk'; return 1`);
  for (let i = 0; i < 40 && !(await ev('return TALK.got.has("host")')); i++) await sleep(250);
  check('title talk', await ev(`const o = { on: TALK.on, voices: TALK.got.has('host'), shows: document.getElementById('trStation').textContent, freq: document.getElementById('trFreq').textContent, kai: segReady('mindful'), num: segReady('numbers'), rounds: 0 };
    for (let i = 0; i < 30; i++) if (planRound([]).some(k => TITLE_OFF.includes(k))) o.rounds++;
    TALK.plan = ['mindful', 'numbers', 'chat']; TALK.n = Math.max(1, TALK.n); const seg = nextSegment(); o.next = TALK.kind; o.says = seg.steps.some(x => x.say);
    TALK.wire.push({ k: 'take', d: 999, t: G.time }); const seed = W.seedText; loadWorld('pier'); o.wire = TALK.wire.length; o.seen = !!TALK.seen; loadWorld(seed);
    localStorage.setItem(SAVE_KEY, JSON.stringify(newSave('pier'))); pieceDone('smoke.1'); const sv = readSave(); o.stored = sv.talk.heard['smoke.1']; localStorage.removeItem(SAVE_KEY);
    if (!o.on || !o.voices || o.shows !== 'Bay Talk' || o.freq !== '1090AM' || o.kai || o.num || o.rounds || o.next !== 'chat' || !o.says || o.wire || !o.seen || o.stored !== 1) throw new Error('title talk: ' + JSON.stringify(o)); return o`));
  await ev(`TR.key = 'hiphop'; return 1`);
  await sleep(600);
  await evaluate('document.getElementById("seedIn").value="harbor"; document.getElementById("btnNew").click()');
  await sleep(800);
  check('  new game', await ev(`const car = UI.panel && UI.panel.car, o = { state: G.state, quiet: RADIO.el.paused && !(RADIO.mb && RADIO.mb.state.playing) && !TALK.on, pip: car && car.radio, heard: S.talk.heard['smoke.1'] };
    if (o.state !== 'play' || !o.quiet || o.pip !== 'hiphop' || o.heard !== 1) throw new Error('title radio: ' + JSON.stringify(o)); return o`));
  await evaluate('askLead = () => {}; if (!document.getElementById("overlay").hidden) document.querySelector("#panel [data-act=introskip], #panel .x").click()');
  await evaluate('__hb.weather(' + (+process.env.HB_RAIN || 0) + ')');   // fixed weather, so that runs can be compared: dry, or HB_RAIN=1 for a downpour
  await evaluate('setInterval(() => { __hb.G.retry = null; }, 50)');   // jobs fail here on purpose: keep the retry panel away
  await ev(`G.god = true; S.rank = 12; S.cash = 1e6; window.__err = []; addEventListener('error', e => __err.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); return 1`);
  // the village you start in has no fast cars or bikes, parked or driving, but the city does (boats at the piers are not counted)
  check('calm start', await ev(`const fast = G.vehicles.filter(v => v.type !== 'police' && !v.t.boat && v.t.max > CALM_MAX).map(v => v.type), city = W.districts.find(d => d.type === 'downtown');
    const o = { vehicles: G.vehicles.length, fast: fast.length, cityFast: mixAt(city.cx, city.cy, city.id).filter(m => VTYPES[m[0]].max > CALM_MAX).length };
    if (o.vehicles < 5 || fast.length || !o.cityFast) throw new Error('calm start: ' + JSON.stringify(o) + ' ' + fast.join(' ')); return o`));
  // fog: home is clear at the start and the far end of the county is not; going there clears it, the map
  // draws, and what has been seen survives a save
  check('fog', await ev(`const far = W.districts.reduce((a, d) => dist(d.cx, d.cy, W.home.x, W.home.y) > dist(a.cx, a.cy, W.home.x, W.home.y) ? d : a), count = () => FOG.seen.reduce((a, b) => a + b, 0);
    const o = { home: fogSeen(W.home.x, W.home.y), far: fogSeen(far.cx, far.cy), seen: count() };
    P.x = far.cx; P.y = far.cy; FOG.t = 0; stepFog(0.25); o.there = fogSeen(far.cx, far.cy); o.after = count();
    h.openPanel('status', null, 'map'); document.querySelector('#panel [data-act=mapmode][data-arg=local]').click(); document.querySelector('#panel .x').click();
    fogSave(); o.bytes = S.fog.length; const was = FOG.seen.slice(); initFog(); o.kept = FOG.seen.every((v, i) => v === was[i]);
    if (!o.home || o.far || !o.there || !o.kept || o.after <= o.seen) throw new Error('fog: ' + JSON.stringify(o)); return o`));
  // postcards: every place of the county has a tripod, inside the place or beside it, on ground a person can stand
  // on; no picture before the first day is done, in a fast car or while a job's clock runs; at a tripod F takes it:
  // the flash, then the card with the print developing, the picture and the note, and neither Space nor an answer
  // in its first moment closes it; taken while a panel is open, it waits in the rack unread; the rack shows what you
  // have, opens a card and comes back; a camera on the radar and the map until it is taken
  check('postcards', await ev(`const list = cardsHere(), keep = { x: P.x, y: P.y, cards: S.cards, cardNew: S.cardNew, veh: P.veh, intro: S.intro, q: G.quest }, o = { county: list.length };
    if (P.veh) h.exitVehicle(); S.cards = {}; S.cardNew = {}; CARDS.near = null; G.quest = null; G.heat.v = 0; G.heat.level = 0; if (UI.panel) closePanel();
    const solid = sp => { const t = W.tileAt(sp.x, sp.y); return t === T.BLDG || t === T.ROCK || t === T.WATER || t === T.BRIDGE; };
    o.spots = list.filter(e => e.spot && !solid(e.spot) && e.zones.some(z => inZone(z, e.spot.x, e.spot.y, 0))).length;
    const go = e => { P.x = e.spot.x; P.y = e.spot.y; CARDS.t = 0; stepPostcards(1); };
    const [a, b] = list.filter(e => !e.zones[0].dry);
    S.intro = 0; go(a); o.first = !!photoSpot(); S.intro = keep.intro || 1;
    G.quest = { timed: true }; go(a); o.timed = !!photoSpot(); G.quest = null;
    P.veh = { vx: 300, vy: 0, t: {} }; go(a); o.fast = !!photoSpot(); P.veh = null;
    const radar = () => { let n = 0; const was = poiIcon; poiIcon = (c, type) => { if (type === 'photo') n++; }; try { drawRadar(); } finally { poiIcon = was; } return n; };
    go(a); o.here = photoSpot() === a; o.radar = radar(); updateHud(0.016); o.prompt = document.getElementById('prompt').textContent;
    window.__pc = { a: a.c.id, b: b.c.id, keep, radar: o.radar };
    if (o.county < 6 || o.spots !== o.county || o.first || o.timed || o.fast || !o.here || !(o.radar >= 1) || !o.prompt.includes('F — Take a photo of ' + a.c.name)) throw new Error('postcards: ' + JSON.stringify(o)); return o`));
  await key('KeyF');
  await sleep(800);
  check('  photo', await ev(`const { a, b, keep } = __pc, e = cardsHere().find(x => x.c.id === a), pn = UI.panel || {}, img = document.querySelector('#panel .pcpic');
    const o = { taken: S.cards[a] === S.day, flash: document.getElementById('flash').classList.contains('on'), gone: !photoSpot() };
    Object.assign(o, { opens: pn.kind === 'postcard' && pn.card === a && pn.auto, develops: !!img && img.classList.contains('dev'), pic: !!img && img.getAttribute('src') === cardSrc(e.c), note: document.querySelector('#panel .pctext').textContent === cardNote(e.c), paused: G.paused });
    panelAct('close'); o.young = !!UI.panel; UI.panel.t0 -= 5000;
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); o.space = !!UI.panel; panelAct('close'); o.closed = !UI.panel;
    const radar = () => { let n = 0; const was = poiIcon; poiIcon = (c, type) => { if (type === 'photo') n++; }; try { drawRadar(); } finally { poiIcon = was; } return n; };
    o.radar = radar();
    if (!o.taken || !o.flash || !o.gone || !o.opens || !o.develops || !o.pic || !o.note || !o.paused || !o.young || !o.space || !o.closed || o.radar !== __pc.radar - 1) throw new Error('photo: ' + JSON.stringify(o));
    h.openPanel('status', null, 'map'); takePhoto(cardsHere().find(x => x.c.id === b)); return o`));
  await sleep(700);
  check('  rack', await ev(`const { a, b, keep } = __pc, list = cardsHere(), o = { waits: S.cards[b] === S.day && S.cardNew[b] === 1 && UI.panel.kind === 'status' };
    o.toast = [...document.querySelectorAll('#toasts .toast')].some(t => t.textContent.includes('A postcard: '));
    closePanel(); h.openPanel('status', null, 'cards'); const q = s => document.querySelectorAll('#panel ' + s).length;
    Object.assign(o, { rack: q('button.rackcard'), blank: q('.rackcard.blank'), pill: q('.tabs .new-pill') + q('.rackcard .new-pill') });
    document.querySelector('#panel button.rackcard[data-arg=' + b + ']').click(); o.reads = UI.panel.kind === 'postcard' && !UI.panel.auto && !S.cardNew[b] && !document.querySelector('#panel .pcpic.dev');
    panelAct('close'); o.back = UI.panel && UI.panel.kind === 'status' && UI.panel.tab === 'cards' && !q('.new-pill');
    panelAct('tab', 'record'); o.record = document.querySelector('#panel .stats').textContent.includes('Postcards2 of ' + list.length); closePanel();
    Object.assign(P, { x: keep.x, y: keep.y }); S.cards = keep.cards; S.cardNew = keep.cardNew; S.intro = keep.intro; G.quest = keep.q; CARDS.near = null;
    if (!o.waits || !o.toast || o.rack !== 2 || o.blank !== list.length - 2 || o.pill !== 2 || !o.reads || !o.back || !o.record) throw new Error('rack: ' + JSON.stringify(o)); return o`));
  // every postcard has a picture that loads, and a note with no slot left in it
  check('  pictures', await evaluate(`(async () => { try { let n = 0;
    for (const c of POSTCARDS) { await new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.naturalWidth === 1200 && i.naturalHeight === 675 ? ok() : no(new Error('size of ' + cardSrc(c) + ': ' + i.naturalWidth + ' x ' + i.naturalHeight))); i.onerror = () => no(new Error('no picture: ' + cardSrc(c))); i.src = cardSrc(c); }); if (/[{}]/.test(cardNote(c))) throw new Error('slot left in the note of ' + c.id); n++; }
    return { pictures: n }; } catch (e) { return 'ERR ' + e.message; } })()`));
  // every job type: generate from a contact, start, run, then fail it
  const types = ['courier', 'sprint', 'fare', 'rounds', 'haul', 'race', 'boost', 'smuggle', 'wreck', 'turf', 'hit', 'convoy', 'getaway', 'heist'];
  for (const t of types) {
    const r = await ev(`const poi = W.pois.find(p => p.type === 'contact' && W.towns[W.districts[p.d].town].metro); P.x = poi.x; P.y = poi.y; if (P.veh) h.exitVehicle();
      const o = h.genOffer('${t}', poi); if (!o) return 'no offer'; h.startQuest(o); const q = G.quest, m = q.markers[0]; if (m) { P.x = (m.e ? m.e.x : m.x) + 60; P.y = (m.e ? m.e.y : m.y) + 60; }
      return { cash: o.cash, km: Math.round(o.travel / 100) / 10, obj: q.obj, markers: q.markers.length, ents: q.ents.length }`);
    await sleep(1500);
    const r2 = await ev(`const q = G.quest; const out = q ? { stage: q.stage, obj: q.obj, hud: q.hud } : 'ended'; h.failQuest('test'); return out`);
    check(t, r); check('  after', r2);
    await sleep(200);
  }
  // circuit from the speedway
  check('circuit', await ev(`const poi = W.pois.find(p => p.type === 'race'); if (!poi) return 'no speedway'; P.x = poi.x; P.y = poi.y; const v = h.makeVehicle('sports', poi.x, poi.y, 0, {}); h.enterVehicle(v); const o = h.genOffer('circuit', poi, { cls: 1 }); h.startQuest(o); return { obj: G.quest.obj, rivals: G.quest.rivals.length, pts: G.quest.pts.length }`));
  await sleep(5000);
  check('  after', await ev(`const q = G.quest; const out = q ? { stage: q.stage, obj: q.obj, hud: q.hud, prog: q.rivals.map(v => v.ai ? v.ai.prog : -1), spd: q.rivals.map(v => Math.round(v.speed)) } : 'ended'; h.failQuest('test'); return out`));
  // cab shift
  check('cab', await ev(`h.exitVehicle(); const d = W.districts[W.starter]; P.x = d.fronts[0].rx; P.y = d.fronts[0].ry; const v = h.makeVehicle('taxi', P.x, P.y, 0, {}); h.enterVehicle(v); h.startCab(); return G.quest ? G.quest.obj : 'no quest'`));
  await sleep(800); await ev(`h.failQuest('')`);
  // panels at each kind of POI
  for (const k of ['contact', 'phone', 'hardware', 'garage', 'modshop', 'dealer', 'clinic', 'chop', 'safehouse', 'motel', 'race']) {
    check('panel ' + k, await ev(`const poi = W.pois.find(p => p.type === '${k}'); if (!poi) return 'none in this county'; h.openPanel(['contact', 'phone', 'race'].includes('${k}') ? 'jobs' : '${k}', poi); const n = document.querySelectorAll('#panel .btn').length; document.querySelector('#panel .x').click(); return n + ' buttons'`));
  }
  // a contact at every level of trust, with the big job on offer at the end, and every landmark event
  for (const inf of [0, 40, 70, 100]) check('trust ' + inf, await ev(`const poi = W.pois.find(p => p.type === 'contact'); S.districts[poi.d].inf = ${inf}; h.openPanel('jobs', poi); const t = document.querySelector('#panel .story').textContent, big = !!document.querySelector('#panel .offer.big'); document.querySelector('#panel .x').click(); return (big ? 'BIG JOB · ' : '') + t`));
  for (const p of await ev(`return W.pois.filter(p => p.type === 'event').map(p => p.id)`)) check('panel event', await ev(`const poi = W.pois[${p}]; h.openPanel('event', poi); const t = document.querySelector('#panel h2').textContent, n = document.querySelectorAll('#panel .btn').length; document.querySelector('#panel .x').click(); return t + ' · ' + n + ' button'`));
  check('wardrobe', await ev(`h.openPanel('pause'); document.querySelector('#panel [data-act=wardrobe]').click(); const n = document.querySelectorAll('#panel .sw, #panel .pick').length; document.querySelector('#panel [data-arg="build:heavy"]').click(); document.querySelector('#panel [data-act=lookrnd]').click(); document.querySelector('#panel [data-arg="hair:afro"]').click(); const o = { controls: n, hair: S.look.hair, canvas: document.getElementById('lookCv').width > 10 }; document.querySelector('#panel [data-act=close]').click(); o.kept = !!localStorage.getItem('hotwire-bay-2-look-v1'); if (o.hair !== 'afro' || !o.kept || !o.canvas) throw new Error('wardrobe ' + JSON.stringify(o)); return o`));
  // What's new and the Credits from the foot of the pause menu: each opens, the one passes to the other, and closing
  // either (the close button or Escape) goes back to the menu, with the game still paused
  check('pause news', await ev(`h.openPanel('pause'); const foot = a => document.querySelector('#panel footer [data-act=' + a + ']'), kind = () => UI.panel && UI.panel.kind, o = { label: foot('changelog').textContent };
    foot('changelog').click(); o.news = kind(); foot('credits').click(); o.credits = kind(); document.querySelector('#panel .x').click(); o.back = kind(); o.paused = G.paused;
    foot('credits').click(); dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); o.esc = kind(); document.querySelector('#panel .x').click(); o.street = !UI.panel && !G.paused;
    if (!o.label.startsWith('v' + VERSION) || o.news !== 'changelog' || o.credits !== 'credits' || o.back !== 'pause' || !o.paused || o.esc !== 'pause' || !o.street) throw new Error('pause news: ' + JSON.stringify(o)); return o`));
  check('paper grain', await ev(`h.openPanel('pause');
    const button = level => document.querySelector('#panel [data-arg="grain:' + level + '"]');
    if (button('full').getAttribute('aria-pressed') !== 'true') throw new Error('Full should be the default');
    for (const level of ['off', 'light', 'full']) {
      button(level).click();
      const selected = button(level);
      if (selected.getAttribute('aria-pressed') !== 'true' || document.activeElement !== selected ||
          S.grain !== level || readSave().grain !== level) throw new Error('Paper grain setting: ' + level);
      const ui = getComputedStyle(document.getElementById('panel')).backgroundImage;   // the menus follow it: no grain, a fainter one, the full one
      if ((level === 'off') === ui.includes('url(') || document.documentElement.classList.contains('grain-light') !== (level === 'light')) throw new Error('Paper grain in the menus: ' + level + ' ' + ui.slice(0, 40));
    }
    // Sample open water at one world pixel per canvas pixel, then pan and sample that same patch again.
    const camera = { ...G.cam }, { clock, rain, wet, shx, shy } = G;
    const sea = W.wdep.findIndex((d, i) => d === 9 && W.tiles[i] === T.WATER);
    const sample = (dx = 0, dy = 0) => {
      G.frame++; render();
      return ctx.getImageData((cv.width >> 1) - 8 - dx, (cv.height >> 1) - 8 - dy, 16, 16).data;
    };
    const diff = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0);
    try {
      Object.assign(G, { clock: 720, rain: 0, wet: 0, shx: 0, shy: 0 });
      Object.assign(G.cam, { x: (sea % W.TW + 0.5) * TILE, y: (Math.floor(sea / W.TW) + 0.5) * TILE, zoom: 1 / G.dpr });
      setPaperGrain('off'); const off = sample();
      setPaperGrain('light'); const light = diff(off, sample());
      setPaperGrain('full'); const full = sample();
      if (light === 0 || diff(off, full) <= light) throw new Error('Paper grain strength');
      G.cam.x += 37; G.cam.y += 23;
      if (diff(full, sample(37, 23)) > light / 8) throw new Error('Paper grain moved across the ground');
    } finally {
      setPaperGrain('full'); Object.assign(G.cam, camera); Object.assign(G, { clock, rain, wet, shx, shy });
      closePanel();
    }
    return 'Off, Light and Full apply and save. Grain follows the ground.'`));
  // sound levels: Full is the default and leaves the mix as it was, a level in the pause menu sets the effects bus
  // (AU.fx) or the radio's (AU.rv) and is saved, Off on the radio switches it off, and a level switches it on again
  check('volume', await ev(`if (!AU.ctx) throw new Error('no audio'); h.openPanel('pause'); const pick = a => document.querySelector('#panel [data-arg="' + a + '"]'), on = a => pick(a).getAttribute('aria-pressed') === 'true';
    const o = { full: on('fx:4') && on('music:4') && fxVol() === 1 && radioVol() === 1 };
    pick('fx:1').click(); pick('music:2').click();
    return new Promise(res => setTimeout(() => {
      Object.assign(o, { fx: +AU.fx.gain.value.toFixed(3), rv: +AU.rv.gain.value.toFixed(3), saved: readSave().fxVol + '/' + readSave().radioVol, pressed: on('fx:1') && on('music:2') && document.activeElement === pick('music:2') });
      pick('music:0').click(); o.off = !S.music && on('music:0') && S.radioVol === 2; pick('music:3').click(); o.again = S.music && S.radioVol === 3;
      pick('fx:4').click(); pick('music:4').click(); closePanel();
      if (!o.full || Math.abs(o.fx - VOL[1]) > 0.01 || Math.abs(o.rv - VOL[2]) > 0.01 || o.saved !== '1/2' || !o.pressed || !o.off || !o.again || fxVol() !== 1 || radioVol() !== 1 || !S.music) res('ERR volume: ' + JSON.stringify(o)); else res(o);
    }, 250));`));
  // faces: one for every contact on the Districts tab, and each of them has been painted
  check('faces', await ev(`h.openPanel('status', null, 'city'); const cs = [...document.querySelectorAll('#panel .body canvas.face')], inked = cs.filter(c => c.width > 10 && c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] > 0).length; document.querySelector('#panel .x').click(); if (cs.length !== W.districts.length || inked !== cs.length) throw new Error('faces ' + cs.length + ' painted ' + inked); return { faces: cs.length, looks: new Set(W.districts.map(d => JSON.stringify(contactLook(d)))).size }`));
  // the card a job opens with: taking a job from a panel shows it, the game waits, and a key sends it away
  check('job card', await ev(`const poi = W.pois.find(p => p.type === 'contact'); P.x = poi.x; P.y = poi.y; h.openPanel('jobs', poi); document.querySelector('#panel .offer:not(.take):not(.big) [data-act=take]').click(); const o = { kind: UI.panel && UI.panel.kind, paused: G.paused, title: document.querySelector('#panel h2').textContent, face: !!document.querySelector('#panel canvas.face'), chips: document.querySelectorAll('#panel .chips span').length }; if (o.kind !== 'brief' || !o.paused || !G.quest) throw new Error('no card: ' + JSON.stringify(o)); return o`));
  await sleep(400);
  check('  any key', await ev(`dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); const o = { panel: UI.panel && UI.panel.kind, paused: G.paused, quest: !!G.quest }; if (o.panel || o.paused || !o.quest) throw new Error('card stayed: ' + JSON.stringify(o)); h.failQuest('test', true); return o`));
  check('  by itself', await ev(`const poi = W.pois.find(p => p.type === 'event'); h.openPanel('event', poi); document.querySelector('#panel [data-act=event]').click(); return { kind: UI.panel && UI.panel.kind, chips: document.querySelectorAll('#panel .chips span').length }`));
  await sleep(3600);
  check('  gone', await ev(`const o = { panel: UI.panel && UI.panel.kind, paused: G.paused, quest: !!G.quest }; if (o.panel || o.paused) throw new Error('card stayed: ' + JSON.stringify(o)); h.failQuest('test', true); return o`));
  // weather: a shower comes by itself and wets the road, a wet road grips less, a landmark event runs dry, and
  // a rainy night draws without errors
  check('weather', await ev(`h.weather(); G.wx.t = 0.01; G.wx.on = false; for (let i = 0; i < 900; i++) stepWeather(1 / 30); const o = { rain: +G.rain.toFixed(2), wet: +G.wet.toFixed(2) }; if (!(G.rain > 0.5 && G.wet > 0.5)) throw new Error('no rain: ' + JSON.stringify(o));
    G.quest = { ev: {}, markers: [] }; for (let i = 0; i < 300; i++) stepWeather(1 / 30); o.event = +G.rain.toFixed(2); G.quest = null; if (G.rain > 0.02) throw new Error('rain in an event');
    h.weather(1); const c0 = G.clock; G.clock = 1380; for (let i = 0; i < 20; i++) render(); G.clock = 1140; render(); G.clock = c0; h.weather(0); return o`));
  for (const tab of ['map', 'city', 'perks', 'record', 'help']) check('status ' + tab, await ev(`h.openPanel('status', null, '${tab}'); const n = document.getElementById('panel').textContent.length; document.querySelector('#panel .x').click(); return n + ' chars'`));
  // upgrades, garage
  check('garage', await ev(`const v = P.veh; h.buyUpgrade(v, 'nos'); h.buyUpgrade(v, 'eng'); const ok = h.storeCar(v); const poi = W.pois.find(p => p.type === 'safehouse'); const c = h.takeCar(0, poi); return { stored: ok, back: c.type, up: c.up }`));
  // heat to the top, in the city, for a while
  await ev(`const d = W.districts.find(d => d.type === 'downtown'); P.x = d.fronts[3].rx; P.y = d.fronts[3].ry; const v = h.makeVehicle('muscle', P.x, P.y, 0, {}); h.enterVehicle(v); h.addHeat(5, 5); return 1`);
  await sleep(9000);
  check('heat', await ev(`return { level: G.heat.level, cops: G.vehicles.filter(v => v.ai && v.ai.kind === 'police').length, law: G.peds.filter(p => p.kind === 'cop' || p.kind === 'swat').length, heli: !!G.heli }`));
  // heat on the water
  await ev(`const m = W.moor[0]; h.exitVehicle(); const v = h.makeVehicle('speedboat', m.x, m.y, m.a, {}); h.enterVehicle(v); h.addHeat(3, 3); return 1`);
  await sleep(9000);
  check('sea heat', await ev(`return { level: G.heat.level, boats: G.vehicles.filter(v => v.type === 'pboat').length, inBoat: !!(P.veh && P.veh.t.boat), wet: h.surfaceAt(P.x, P.y) }`));
  // back on dry land with a clean sheet. From here on nothing you do raises heat: the checks below take cars and run
  // people over, and at random a patrol car came for it, which made people dive from the slow car and arrested you in
  // the middle of a fight. The checks about a chase set the heat themselves.
  await ev(`addHeat = () => {}; if (P.veh) h.exitVehicle(); G.heat.v = 0; G.heat.level = 0; G.arrest = 0; G.heli = null; P.hp = P.maxHp; clearStreets(); const f = W.districts[W.starter].fronts[3]; P.x = f.rx; P.y = f.ry; P.swim = false; G.cam.x = P.x; G.cam.y = P.y; return 1`);
  // zoom: the wheel moves the player's own zoom factor between its limits, and the camera follows it
  check('zoom', await ev(`S.zoom = 1; for (let i = 0; i < 30; i++) cv.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 })); const lo = S.zoom; for (let i = 0; i < 240; i++) step(1 / 60); const zl = G.cam.zoom; for (let i = 0; i < 60; i++) cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 })); const hi = S.zoom; for (let i = 0; i < 240; i++) step(1 / 60); const zh = G.cam.zoom; S.zoom = 1; for (let i = 0; i < 240; i++) step(1 / 60); const o = { lo, hi, wide: +zl.toFixed(2), close: +zh.toFixed(2) }; if (lo !== 0.7 || hi !== 1.4 || !(zh > zl * 1.8)) throw new Error('zoom: ' + JSON.stringify(o)); return o`));
  // on foot, backing away from where you face is slower than walking at it
  check('backpedal', await ev(`const f = Object.assign({}, edgeAt(W.edges.find(e => e.rural && e.len > 2000), 1000)); const run = key => { clearStreets(); P.veh = null; P.x = f.x; P.y = f.y; P.a = 0; IN.mx = G.vw / 2 + 300; IN.my = G.vh / 2; G.cam.x = P.x; G.cam.y = P.y; IN.k = {}; IN.k[key] = true; P.stepT = -9; let d = 0; for (let i = 0; i < 60; i++) { IN.aimT = G.time; const x = P.x, y = P.y; step(1 / 60); d += Math.hypot(P.x - x, P.y - y); } IN.k = {}; IN.aimT = -99; return Math.round(d); }; const o = { fwd: run('KeyD'), back: run('KeyA') }; if (!(o.back < o.fwd * 0.7 && o.back > o.fwd * 0.4)) throw new Error('backpedal: ' + JSON.stringify(o)); return o`));
  // turning from backing away to walking on gathers pace over about half a second, with no jump
  check('  eases up', await ev(`const f = Object.assign({}, edgeAt(W.edges.find(e => e.rural && e.len > 2000), 1000)); clearStreets(); P.veh = null; P.x = f.x; P.y = f.y; P.a = 0; P.stepT = -9; IN.mx = G.vw / 2 + 300; IN.my = G.vh / 2; G.cam.x = P.x; G.cam.y = P.y; const sp = []; for (let i = 0; i < 90; i++) { IN.k = i < 30 ? { KeyA: true } : { KeyD: true }; IN.aimT = G.time; const x = P.x, y = P.y; step(1 / 60); sp.push(Math.hypot(P.x - x, P.y - y) * 60); } IN.k = {}; IN.aimT = -99;
    const o = { back: Math.round(sp[29]), turn: Math.round(sp[30]), at250ms: Math.round(sp[45]), at600ms: Math.round(sp[66]) }, jump = Math.max(...sp.slice(30).map((s, i) => s - sp[29 + i]));
    if (!(o.turn < o.back + 15 && o.at250ms > o.back + 25 && o.at600ms > 140 && jump < 15)) throw new Error('eases up: ' + JSON.stringify(o) + ' jump ' + jump.toFixed(1)); return o`));
  // (edgeAt hands back one shared object, so these checks copy it)
  // a fast car at people standing in the road: most of them dive clear, a slow car moves nobody, and the dial in the car box is drawn
  check('dive and dial', await ev(`const go = sp => { const at = (e, d) => Object.assign({}, edgeAt(e, d)), e = W.edges.find(e => { if (e.rural || e.len < 760) return false; const a = at(e, 60), b = at(e, 700); return a.tx * b.tx + a.ty * b.ty > 0.9999 && Math.abs((b.x - a.x) * a.ty - (b.y - a.y) * a.tx) < 2; }), q = at(e, 60); clearStreets(); P.veh = null; const v = h.makeVehicle('sedan', q.x, q.y, Math.atan2(q.ty, q.tx), {}); P.x = q.x; P.y = q.y; h.enterVehicle(v); const ps = []; for (let i = 0; i < 8; i++) { const w = at(e, 300 + i * 45), p = h.makePed('civ', w.x, w.y, {}); p.state = 'wait'; ps.push(p); } let dived = 0, dial = 0; for (let i = 0; i < 200; i++) { v.vx = q.tx * sp; v.vy = q.ty * sp; step(1 / 60); for (const p of ps) if (p.diveT > 0 && !p.dv) { p.dv = 1; dived++; } } updateHud(1 / 60); { const d = document.getElementById('dash'); dial = d.width > 10 ? d.getContext('2d').getImageData(d.width >> 1, d.height >> 1, 1, 1).data[3] : 0; } const o = { dived, dead: ps.filter(p => p.dead).length, dial }; h.exitVehicle(); v.gone = true; clearStreets(); return o; }; const fast = go(330), slow = go(80); if (fast.dived < 4 || slow.dived || !fast.dial) throw new Error('dive: ' + JSON.stringify({ fast, slow })); return { fast, slow }`));
  // people on foot step round your car, left across a pavement with a wall at one end, from either side, and round
  // you on foot: all three get by, none of them is pushed out of the car's box, and nobody walks into you
  check('messages', await ev(`const $ = id => document.getElementById(id), box = $('toasts'), o = {}, was = ['carBox', 'arBar', 'brBar', 'wantedFor'].map(id => [$(id), $(id).hidden]), tch = document.body.classList.contains('touching'), word = $('heatTxt').textContent;
    toast('A message as long as the ones that tell you what to do next in a district you want.'); $('arBar').hidden = $('brBar').hidden = false;   // the right column at its tallest
    for (const heat of ['', 'Losing them']) for (const t of [false, true]) for (const car of [false, true]) { $('heatTxt').textContent = heat; document.body.classList.toggle('touching', t); $('carBox').hidden = !car; $('wantedFor').hidden = !heat; toastsClear(); const a = box.getBoundingClientRect(), b = $('hudBtns').getBoundingClientRect(); o[(t ? 'touch' : 'keys') + (car ? ' car' : '') + (heat ? ' heat' : '')] = a.height > 0 && b.height > 0 && (a.right <= b.left || a.top >= b.bottom); }
    for (const [e, h] of was) e.hidden = h; document.body.classList.toggle('touching', tch); $('heatTxt').textContent = word; box.lastElementChild.remove(); toastsClear();
    if (!Object.values(o).every(x => x)) throw new Error('a message under Map and Pause: ' + JSON.stringify(o)); return o`));
  check('step round', await ev(`const run = (() => { for (let y = 2; y < W.TH - 2; y++) for (let x = 2; x < W.TW - 18; x++) { let ok = true; for (let i = 0; i < 16 && ok; i++) { const t = W.tile(x + i, y), a = W.tile(x + i, y - 1), b = W.tile(x + i, y + 1); ok = t === T.WALK && !PEDWALK(a) && !PEDWALK(b) && (a === T.ROAD || b === T.ROAD); } if (ok && (W.tile(x + 3, y - 1) === T.BLDG || W.tile(x + 3, y + 1) === T.BLDG)) return { x, y }; } return null; })();
    if (!run) throw new Error('no straight pavement with a wall by it');
    if (P.veh) h.exitVehicle(); clearStreets(); G.heat.v = 0; G.heat.level = 0; G.arrest = 0; G.spawnT = 1e9;   // nobody else on the street
    const X = i => (run.x + i + 0.5) * TILE, Y = (run.y + 0.5) * TILE, car = h.makeVehicle('sedan', X(3), Y, Math.PI / 2, { parked: true, owned: true });
    P.x = X(10); P.y = Y; G.cam.x = P.x; G.cam.y = P.y; IN.k = {};
    const walk = (i, dir) => { const p = h.makePed('civ', X(i), Y, { speed: 50, dir }); pickWander(p); return p; }, a = walk(0, 0), b = walk(6, 2), c = walk(14, 2);
    let pushed = 0, near = 99; for (let i = 0; i < 480; i++) { step(1 / 60); for (const p of [a, b, c]) if (p.pushed) pushed++; near = Math.min(near, Math.hypot(c.x - P.x, c.y - P.y)); }
    const o = { east: Math.round(a.x - car.x), west: Math.round(b.x - car.x), pastYou: Math.round(c.x - P.x), pushed, near: Math.round(near) }; clearStreets(); G.spawnT = 0;
    if (!(o.east > 40 && o.west < -40 && o.pastYou < -30) || pushed || near < P.r + 7) throw new Error('step round: ' + JSON.stringify(o)); return o`));
  // two heights over the water: swimming in under a bridge keeps you in the water (and out of sight of the
  // helicopter), walking onto it keeps you on the deck, and getting out of a boat under it puts you in the water
  check('under bridge', await ev(`const mid = (x, y) => deckAt((x + 0.5) * TILE, (y + 0.5) * TILE), open = (x, y) => (W.tile(x, y) === T.WATER || W.tile(x, y) === T.BRIDGE) && !mid(x, y);
    let at = null; for (let y = 2; y < W.TH - 3 && !at; y++) for (let x = 2; x < W.TW - 2; x++) if (W.tile(x, y) === T.BRIDGE && mid(x, y) && open(x, y + 1) && open(x, y + 2)) { at = { x, y }; break; }
    if (!at) throw new Error('no bridge over water');
    if (P.veh) h.exitVehicle(); clearStreets(); G.heat.v = 0; G.heat.level = 0; G.spawnT = 1e9; IN.k = {};
    const cx = (at.x + 0.5) * TILE, top = at.y * TILE; P.x = cx; P.y = (at.y + 2.5) * TILE; P.swim = true; P.dead = false;
    const o = { swim: true, reached: false }; IN.k.KeyW = true;
    for (let i = 0; i < 240 && P.y > top + 10; i++) { step(1 / 60); P.x = cx; if (deckAt(P.x, P.y)) { o.reached = true; o.swim = o.swim && P.swim; } }
    IN.k = {}; render(); o.under = P.under; o.hidden = deckAt(P.x, P.y);
    P.x = cx; P.y = top + 20; P.swim = false; for (let i = 0; i < 10; i++) step(1 / 60); o.deck = !P.swim;
    const b = h.makeVehicle('skiff', cx, top + 20, 0, {}); h.enterVehicle(b); h.exitVehicle(); o.boatOut = P.swim || !deckAt(P.x, P.y); b.gone = true;
    clearStreets(); G.spawnT = 0;
    if (!o.reached || !o.swim || !o.under || !o.deck || !o.boatOut) throw new Error('under bridge: ' + JSON.stringify(o)); return o`));
  // the old lift bridge is a jump where a street is cut by the water, never beside another bridge: a car at speed
  // up its leaf lands on the far bank and counts as a jump
  check('bridge jump', await ev(`const o = W.oldBridge; if (!o) return 'no old bridge in this county';
    const r = W.ramps[o.a], ux = Math.cos(r.a), uy = Math.sin(r.a), mx = Math.floor(o.x / TILE), my = Math.floor(o.y / TILE);
    let near = 99; for (let y = my - 8; y <= my + 8; y++) for (let x = mx - 8; x <= mx + 8; x++) if (W.tile(x, y) === T.BRIDGE) near = Math.min(near, Math.max(Math.abs(x - mx), Math.abs(y - my)));
    if (P.veh) h.exitVehicle(); clearStreets(); G.heat.v = 0; G.heat.level = 0; G.spawnT = 1e9; IN.k = {};
    const was = S.jumps[r.id]; S.jumps[r.id] = 0;
    const v = h.makeVehicle('sedan', r.x - ux * 90, r.y - uy * 90, r.a, {}); h.enterVehicle(v); v.vx = ux * 330; v.vy = uy * 330;
    const out = { tier: o.tier, near, air: false }; IN.k.KeyW = true;
    for (let i = 0; i < 240; i++) { step(1 / 60); if (v.z > 0) out.air = true; if (out.air && !v.z) break; }
    IN.k = {}; out.landed = S.jumps[r.id] === 1; out.sunk = !!v.gone; out.across = Math.round(((v.x - r.x) * ux + (v.y - r.y) * uy) / TILE);
    S.jumps[r.id] = was; if (P.veh) h.exitVehicle(); v.gone = true; clearStreets(); G.spawnT = 0;
    if (near <= 8 || !out.air || !out.landed || out.sunk) throw new Error('bridge jump: ' + JSON.stringify(out)); return out`));
  // a country road's bridge is its deck as drawn: off the side of the railing is water, to a car and to a walker,
  // though the road marked the tiles there as bridge
  check('deck edge', await ev(`let e = null, p = null, side = null; const at = (q, k) => ({ x: q.x + q.nx * k, y: q.y + q.ny * k });
    for (const x of W.edges) { for (const d of deckSpans(x)) for (const q of d.pts) { if (q.h < DECK_H - 1) continue; const w = deckWidth(x), s = [w + 14, -w - 14].map(k => at(q, k)).find(r => W.tileAt(r.x, r.y) === T.BRIDGE); if (s) { e = x; p = q; side = s; break; } if (e) break; } if (e) break; }
    if (!e) return 'no country bridge';
    const w = deckWidth(e);
    const o = { middle: surfaceAt(p.x, p.y), rail: surfaceAt(at(p, w - 3).x, at(p, w - 3).y), side: surfaceAt(side.x, side.y), sideTile: W.tileAt(side.x, side.y) === T.BRIDGE, walkerWet: wetAt(side.x, side.y, false), walkerDry: !wetAt(p.x, p.y, false) };
    if (o.middle || o.rail || o.side !== 3 || !o.walkerWet || !o.walkerDry) throw new Error('deck edge: ' + JSON.stringify(o)); return o`));
  // a fountain and a bin stand in the way of someone walking at them
  check('solid props', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.spawnT = 1e9; P.swim = false; IN.k = {};
    let f = null, k = null; for (const list of W.cP) for (const x of list) if (!f && x.k === 'fountain') f = x; for (const list of W.cK) for (const x of list) if (!k && x.k === 'bin' && !x.dead) k = x;
    const walkAt = (o, rad) => { P.x = o.x - rad - P.r - 30; P.y = o.y; IN.k = { KeyD: true }; let near = 99; for (let i = 0; i < 60; i++) { step(1 / 60); near = Math.min(near, Math.hypot(P.x - o.x, P.y - o.y)); } IN.k = {}; return Math.round(near * 10) / 10; };
    const o = { fountain: f ? walkAt(f, 18.5) : 'none', bin: k ? walkAt(k, 5) : 'none' }; G.spawnT = 0;
    if ((f && o.fountain < 18.5 + P.r - 0.5) || (k && o.bin < 5 + P.r - 0.5) || (!f && !k)) throw new Error('solid props: ' + JSON.stringify(o)); return o`));
  // traffic held up by you standing in its lane waits a moment and drives round you, without touching you
  check('drive round', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.heat.v = 0; G.heat.level = 0; G.spawnT = 1e9; IN.k = {}; P.swim = false;
    const e = W.edges.filter(e => !e.rural && e.len > 600).sort((a, b) => b.len - a.len)[0], q = Object.assign({}, lanePoint(e, true, e.len * 0.5, 0));
    const b = lanePoint(e, true, e.len * 0.5 - 260, 0), v = h.makeVehicle('sedan', b.x, b.y, Math.atan2(b.ty, b.tx), {}); h.startTraffic(v, e, true, 0, e.len * 0.5 - 260);
    let passed = -1, stopped = false, touched = false;
    for (let i = 0; i < 1200 && passed < 0; i++) { P.x = q.x; P.y = q.y; step(1 / 60); if (Math.abs(v.speed) < 3) stopped = true; if ((v.x - q.x) * q.tx + (v.y - q.y) * q.ty > 50) passed = i;
      const dx = q.x - v.x, dy = q.y - v.y, c = Math.cos(v.a), s = Math.sin(v.a); if (Math.abs(dx * c + dy * s) < v.t.len / 2 + P.r && Math.abs(-dx * s + dy * c) < v.t.wid / 2 + P.r) touched = true; }
    const o = { stopped, passed: passed >= 0 ? Math.round(passed / 60 * 10) / 10 + ' s' : 'no', touched }; clearStreets(); G.spawnT = 0;
    if (passed < 0 || o.touched) throw new Error('drive round: ' + JSON.stringify(o)); return o`));
  // people on foot walk under the trees, as cars always have
  check('under trees', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.spawnT = 1e9; P.swim = false; IN.k = {};
    const clear = (x, y) => { for (let d = -60; d <= 60; d += 10) if (M_PED[W.tileAt(x + d, y)]) return false; let n = 0; propsNear(x, y, 70, () => n++); return !n; };
    const t = W.trees.find(t => t.k !== 6 && t.r > 20 && clear(t.x, t.y)); if (!t) return 'no tree';
    P.x = t.x - 50; P.y = t.y; IN.k = { KeyD: true }; let near = 99; for (let i = 0; i < 90; i++) { step(1 / 60); P.y = t.y; near = Math.min(near, Math.abs(P.x - t.x)); } IN.k = {};
    const o = { near: Math.round(near * 10) / 10, past: Math.round(P.x - t.x) }; G.spawnT = 0;
    if (o.near > 2 || o.past < 20) throw new Error('under trees: ' + JSON.stringify(o)); return o`));
  // the engine: X switches it off, the throttle cranks it (a moment on the starter) and it runs; it goes off by
  // itself after ENG_OFF_T s standing still, but not during a job. A parked car entered with E stays off, the key
  // out: X turns the key (the radio), X again runs the starter, and the throttle held does both in turn
  check('engine', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.spawnT = 1e9; P.swim = false; IN.k = {};
    const run = n => { for (let i = 0; i < n; i++) { step(1 / 60); IN.hit = {}; } };
    const v = h.makeVehicle('sedan', P.x, P.y, 0, {}); h.enterVehicle(v); const o = { start: v.eng };
    IN.hit = { KeyX: true }; run(1); o.off = v.eng; run(20); o.offStill = Math.round(Math.abs(v.speed));
    IN.k = { KeyW: true }; run(2); o.crank = v.eng; run(Math.ceil(v.crankDur * 60) + 2); o.ran = v.eng; run(40); o.moved = Math.round(v.speed); IN.k = {};
    run(180); v.idleT = ENG_OFF_T - 0.1; run(12); o.auto = v.eng;
    toggleEngine(); run(Math.ceil(v.crankDur * 60) + 2); o.again = v.eng;
    const q0 = G.quest; G.quest = { type: 'test', markers: [] }; v.idleT = ENG_OFF_T - 0.1; stepEngine(v, 0.2); o.inJob = v.eng; G.quest = q0;
    RADIO.on = true; v.idleT = ENG_OFF_T - 0.1; run(12); o.radioAfterOff = v.eng === 0 && RADIO.on; RADIO.on = false;   // switching off by itself leaves the radio on
    const e = h.makeVehicle('esedan', P.x, P.y + 60, 0, {}); h.exitVehicle(); h.enterVehicle(e); toggleEngine(); o.evOff = e.eng; toggleEngine(); o.evOn = e.eng;
    h.exitVehicle(); const p = h.makeVehicle('sedan', P.x, P.y + 120, 0, { parked: true }); h.enterVehicle(p, 'key'); run(30);
    o.in = [p.eng, keyOn(p), RADIO.on]; IN.hit = { KeyX: true }; run(1); o.key = [p.eng, keyOn(p), RADIO.on]; IN.hit = { KeyX: true }; run(1); o.starter = p.eng;
    h.exitVehicle(); run(1); const w = h.makeVehicle('sedan', P.x, P.y + 240, 0, { parked: true }); h.enterVehicle(w, 'key'); o.keyOut = keyOn(p);
    IN.k = { KeyW: true }; run(2); o.wKey = [w.eng, keyOn(w)]; run(Math.ceil(KEY_T * 60) + 2); o.wStarter = w.eng; run(Math.ceil(w.crankDur * 60) + 40); o.wMoved = Math.round(w.speed); IN.k = {};
    const r = h.makeVehicle('sedan', P.x, P.y + 360, 0, { parked: true }); h.exitVehicle(); h.enterVehicle(r, 'key'); nextStation(true); o.rKey = [r.eng, keyOn(r), RADIO.on];
    const bad = JSON.stringify([o.in, o.key, o.starter, o.keyOut, o.wKey, o.wStarter, o.rKey]) !== JSON.stringify([[0, false, false], [0, true, true], 2, true, [0, true], 2, [0, true, true]]) || o.wMoved < 20;
    h.exitVehicle(); clearStreets(); G.spawnT = 0;
    if (bad || o.start !== 1 || o.off !== 0 || o.offStill || o.crank !== 2 || o.ran !== 1 || o.moved < 20 || o.auto !== 0 || o.again !== 1 || o.inJob !== 1 || !o.radioAfterOff || o.evOff !== 0 || o.evOn !== 1) throw new Error('engine: ' + JSON.stringify(o)); return o`));
  // a parked car is locked: each E works the lock a notch, it slips back if you stop, and when it gives you get in
  // and hotwire it; a car you stole earlier (owned) opens at once
  check('lock pick', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.spawnT = 1e9; P.swim = false; IN.k = {};
    const run = n => { for (let i = 0; i < n; i++) { step(1 / 60); IN.hit = {}; } };
    const s = W.spots.find(s => !calmAt(s.x, s.y, s.d) && !s.v); const v = h.makeVehicle('sedan', s.x, s.y, s.a, { parked: true, spot: s.id }); s.v = v; v.ownerRolled = true;
    const sp = sidePos(v, 1); P.x = sp.x; P.y = sp.y; G.cam.x = P.x; G.cam.y = P.y;
    const o = { locked: locked(v), eng: v.eng, need: pickNeed(v) };
    const free = [{ parked: true }, { parked: true, spot: s.id, owned: true }, { parked: true, spot: s.id, q: {} }].map(f => { const u = h.makeVehicle('sedan', s.x, s.y + 400, 0, f), l = locked(u); u.gone = true; return l; });
    o.unlocked = !free.some(Boolean);   // no spot, yours, a job's
    IN.hit = { KeyE: true }; run(1); o.first = G.pick ? +G.pick.k.toFixed(2) : 'none'; run(Math.ceil(PICK_HOLD * 60) + 60); o.slipped = G.pick ? +G.pick.k.toFixed(2) : 'none';
    let n = 0; while (!P.veh && n < 40) { IN.hit = { KeyE: true }; run(8); n++; } o.presses = n; o.inside = P.veh === v; o.crank = v.eng;
    run(150); o.ran = v.eng; h.exitVehicle(); o.owned = v.owned; o.again = locked(v); o.taken = !!v.taken;   // somebody's car: its owner may call Bay Talk
    const b = h.makeVehicle('sedan', s.x, s.y + 400, 0, { parked: true, owned: true }); h.enterVehicle(b); o.mine = !b.taken; h.exitVehicle(); b.gone = true;   // your own car is not
    clearStreets(); G.spawnT = 0;
    if (!o.locked || !o.unlocked || o.eng !== 0 || !(o.first > 0) || !(o.slipped < o.first) || !o.inside || o.presses < o.need || o.presses > o.need + 3 || o.crank !== 2 || o.ran !== 1 || o.again || !o.taken || !o.mine) throw new Error('lock pick: ' + JSON.stringify(o)); return o`));
  // from a vehicle the pistol and the SMG fire; anything else does not, and says once which button gets a gun that does
  check('seat guns', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.spawnT = 1e9; P.swim = false; IN.k = {}; G.heat.v = G.heat.level = 0;
    const keep = [S.weapons, { ...S.ammo }, S.perks.quick, S.perks.backup, IN.pad, IN.touch], box = document.getElementById('toasts'), o = { fires: [], no: [] };
    S.perks.quick = S.perks.backup = 0; IN.pad = IN.touch = false; S.weapons = Object.fromEntries(WORDER.map(w => [w, true])); for (const w in S.ammo) S.ammo[w] = 20;
    const shoot = w => { P.weapon = w; P.cd = 0; G.bullets.length = 0; box.innerHTML = ''; tryFire(0); return G.bullets.length; }, says = w => { P.seatT = -99; shoot(w); return box.textContent; };
    for (const type of ['sedan', 'bike', 'bicycle', 'speedboat']) { const v = makeVehicle(type, P.x, P.y, 0, { owned: true }); P.veh = v; for (const w of WORDER) (shoot(w) ? o.fires : o.no).push(w); P.veh = null; v.gone = true; }
    P.veh = makeVehicle('sedan', P.x, P.y, 0, { owned: true }); o.keys = says('fist'); shoot('fist'); o.once = !box.textContent; S.ammo.smg = 0; o.pistol = says('rifle');
    IN.touch = true; o.touch = says('bat'); IN.touch = false; IN.pad = true; o.pad = says('bat'); IN.pad = false; S.weapons = {}; o.none = says('fist');
    P.veh.gone = true; P.veh = null; [S.weapons, , S.perks.quick, S.perks.backup, IN.pad, IN.touch] = keep; Object.assign(S.ammo, keep[1]); P.weapon = 'fist'; P.cd = 0; G.bullets.length = 0; box.innerHTML = ''; G.heat.v = G.heat.level = 0;
    if ([...new Set(o.fires)].join() !== 'pistol,smg' || o.fires.length !== 8 || o.no.length !== 24 || !o.keys.endsWith('Press 4 for your SMG.') || !o.once || !o.pistol.endsWith('Press 3 for your pistol.') || !o.touch.endsWith('Tap SWAP for your pistol.') || !/Press .+ for your pistol\.$/.test(o.pad) || !o.none.endsWith('seat.')) throw new Error('seat guns: ' + JSON.stringify(o)); return o`));
  // a driver you throw out of their car gets up and comes after it: pulls you out if you sit still, or drives off
  // in it; the owner of a parked car may come running while you pick its lock
  check('owners', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.spawnT = 1e9; P.swim = false; IN.k = {}; G.heat.v = 0; G.heat.level = 0;
    const run = n => { for (let i = 0; i < n; i++) { step(1 / 60); IN.hit = {}; } };
    const mid = e => edgeAt(e, e.len / 2), e = W.edges.filter(e => !e.rural && e.len > 600 && ownersAllowed(mid(e).x, mid(e).y)).sort((a, b) => b.len - a.len)[0], q = lanePoint(e, true, e.len * 0.5, 0);
    const v = h.makeVehicle('sedan', q.x, q.y, Math.atan2(q.ty, q.tx), {}); h.startTraffic(v, e, true, 0, e.len * 0.5); const sp = sidePos(v, 1); P.x = sp.x; P.y = sp.y;
    const c0 = rnd.chance; rnd.chance = p => p === JACK_CHASE || p === OWNER_ODDS ? true : c0(p);
    try { h.enterVehicle(v, 'key'); } finally { rnd.chance = c0; }
    const ow = G.peds.find(p => p.owner && p.car === v), o = { jacked: ow ? ow.state : 'none' }; v.vx = v.vy = 0;
    let t = 0; while (P.veh && t < 600) { run(1); t++; } o.out = P.veh ? 'no' : Math.round(t / 6) / 10 + ' s';
    run(60); o.then = ow && (ow.gone ? (v.npc ? 'drove off' : 'gone') : ow.state);
    if (P.veh) h.exitVehicle(); const r = h.makeVehicle('sedan', q.x, q.y, Math.atan2(q.ty, q.tx), {}); h.startTraffic(r, e, true, 0, e.len * 0.5); r.ai.kind = 'racer';
    rnd.chance = p => p === JACK_CHASE ? true : c0(p); try { h.enterVehicle(r, 'key'); } finally { rnd.chance = c0; }
    o.racer = G.peds.some(p => p.owner && p.car === r) ? 'owner' : 'none'; h.exitVehicle();
    clearStreets(); const s = W.spots.find(s => ownersAllowed(s.x, s.y) && !s.v), w = h.makeVehicle('sedan', s.x, s.y, s.a, { parked: true, spot: s.id }); s.v = w;
    const wp = sidePos(w, 1); P.x = wp.x; P.y = wp.y; P.veh = null;
    rnd.chance = p => p === OWNER_ODDS ? true : c0(p); try { pickLock(w); } finally { rnd.chance = c0; }
    const ow2 = G.peds.find(p => p.owner && p.car === w); o.parked = ow2 ? Math.round(dist(ow2.x, ow2.y, w.x, w.y)) + ' px' : 'none';
    t = 0; while (ow2 && ow2.state === 'reclaim' && t < 900) { run(1); t++; } o.reached = ow2 ? ow2.state + ' after ' + Math.round(t / 6) / 10 + ' s' : 'none';
    // walk off while they come: they get in and drive it away, out of its spot and onto the road
    clearStreets(); G.pick = null; const s3 = W.spots.find(u => ownersAllowed(u.x, u.y) && !u.v && u.id !== s.id), z = h.makeVehicle('sedan', s3.x, s3.y, s3.a, { parked: true, spot: s3.id }); s3.v = z;
    const zp = sidePos(z, 1); P.x = zp.x; P.y = zp.y; P.veh = null;
    rnd.chance = p => p === OWNER_ODDS ? true : c0(p); try { pickLock(z); } finally { rnd.chance = c0; }
    const ow3 = G.peds.find(p => p.owner && p.car === z); G.pick = null; P.x = z.x + 320; P.y = z.y; IN.k = {};
    t = 0; while (ow3 && !ow3.gone && t < 900) { run(1); P.x = z.x + 320; P.y = z.y; t++; } run(240); P.x = z.x + 320; P.y = z.y;
    o.driven = ow3 && ow3.gone ? { npc: z.npc, kind: z.ai && z.ai.kind, spotFree: !s3.v && z.spot === -1, road: !!nearestEdge(z.x, z.y, 30, true), moved: Math.round(dist(z.x, z.y, s3.x, s3.y)) } : 'no';
    // a fight beside their car ends when you get into another one: the owner goes back for their own, and does not
    // stand at the door of yours (it looked as if they took it, when its own driver pulled you out)
    clearStreets(); G.pick = null; G.heat.v = 0; G.heat.level = 0; const f1 = lanePoint(e, true, e.len * 0.3, 0), fa = h.makeVehicle('sedan', f1.x, f1.y, Math.atan2(f1.ty, f1.tx), {}); h.startTraffic(fa, e, true, 0, e.len * 0.3);
    let fp = sidePos(fa, 1); P.x = fp.x; P.y = fp.y; P.veh = null;
    rnd.chance = p => p === JACK_CHASE ? true : c0(p); try { h.enterVehicle(fa, 'key'); } finally { rnd.chance = c0; }
    const ow4 = G.peds.find(p => p.owner && p.car === fa); fa.vx = fa.vy = 0; fa.speed = 0; run(20); h.exitVehicle();
    t = 0; while (ow4 && ow4.state !== 'brawl' && t < 400) { run(1); t++; } o.fight = ow4 ? ow4.state : 'none';
    const f2 = lanePoint(e, true, e.len * 0.3 + 160, 0), fb = h.makeVehicle('sedan', f2.x, f2.y, Math.atan2(f2.ty, f2.tx), {}); h.startTraffic(fb, e, true, 0, e.len * 0.3 + 160);
    fp = sidePos(fb, 1); P.x = fp.x; P.y = fp.y;
    rnd.chance = p => p === JACK_CHASE ? false : c0(p); try { h.enterVehicle(fb, 'key'); } finally { rnd.chance = c0; }
    fb.vx = fb.vy = 0; fb.speed = 0; let near4 = 1e9; t = 0;
    while (ow4 && !ow4.gone && t < 600) { run(1); near4 = Math.min(near4, dist(ow4.x, ow4.y, fb.x, fb.y)); t++; }
    o.fightThen = ow4 && ow4.gone ? (fa.npc ? 'took theirs' : 'gone') + ', ' + Math.round(near4) + ' px from yours' : ow4 ? ow4.state : 'none';
    if (P.veh) h.exitVehicle();
    // a driver thrown out who only wants a fight waits while you sit in their car, is still at it when you get out,
    // and backs off once you are in another one
    clearStreets(); G.heat.v = 0; G.heat.level = 0; const ga = h.makeVehicle('sedan', f1.x, f1.y, Math.atan2(f1.ty, f1.tx), {}); h.startTraffic(ga, e, true, 0, e.len * 0.3);
    fp = sidePos(ga, 1); P.x = fp.x; P.y = fp.y; P.veh = null; const pre = new Set(G.peds);
    rnd.chance = p => p === JACK_CHASE ? false : p === 0.2 ? true : c0(p); try { h.enterVehicle(ga, 'key'); } finally { rnd.chance = c0; }
    const bw = G.peds.find(p => !pre.has(p)); ga.vx = ga.vy = 0; ga.speed = 0; run(30); o.brawler = [bw ? bw.state : 'none']; h.exitVehicle(); run(30); o.brawler.push(bw.state);
    const gb = h.makeVehicle('sedan', f2.x, f2.y, Math.atan2(f2.ty, f2.tx), {}); h.startTraffic(gb, e, true, 0, e.len * 0.3 + 160); fp = sidePos(gb, 1); P.x = fp.x; P.y = fp.y;
    rnd.chance = p => p === JACK_CHASE || p === 0.2 ? false : c0(p); try { h.enterVehicle(gb, 'key'); } finally { rnd.chance = c0; }
    run(5); o.brawler.push(bw.state); if (P.veh) h.exitVehicle();
    G.pick = null; clearStreets(); G.spawnT = 0; P.hp = 100;
    const dv = o.driven; if (!dv.npc || dv.kind !== 'traffic' || !dv.spotFree || dv.moved < 60) throw new Error('owners: ' + JSON.stringify(o));
    if (o.fight !== 'brawl' || !/^took theirs/.test(o.fightThen) || !(near4 > 60) || o.brawler.join() !== 'brawl,brawl,flee') throw new Error('owners: ' + JSON.stringify(o));
    if (o.jacked !== 'reclaim' || o.out === 'no' || !o.then || o.racer !== 'none' || o.parked === 'none' || !/brawl|flee/.test(o.reached)) throw new Error('owners: ' + JSON.stringify(o)); return o`));
  // a knock leaves a dent where it hit, and a car worn down far enough draws all its damage without an error
  // damage stays where it belongs: nothing of the body's over the cabin, and no crack off the windscreen (every car, worn down)
  check('damage in place', await ev(`const o = {}, Z = 6; for (const ty of Object.keys(VTYPES)) { const t = VTYPES[ty], cab = cabinOf(ty); if (!cab) continue; const cv = document.createElement('canvas'); cv.width = (t.len + 40) * Z; cv.height = (t.wid + 40) * Z; const c = cv.getContext('2d'); c.scale(Z, Z); c.translate(t.len / 2 + 20, t.wid / 2 + 20);
      const v = h.makeVehicle(ty, P.x, P.y, 0, { parked: true }); v.gone = true; v.hp = v.maxHp * 0.12; for (let i = 0; i < 6; i++) dentAt(v, P.x + Math.cos(i) * 40, P.y + Math.sin(i) * 40, 30); drawDamage(c, v);
      const px = c.getImageData(0, 0, cv.width, cv.height).data, at = (x, y) => px[((Math.round((y + t.wid / 2 + 20) * Z)) * cv.width + Math.round((x + t.len / 2 + 20) * Z)) * 4 + 3]; let bad = 0, crack = 0;
      for (let x = cab.x0 + 0.6; x < cab.x1 - 0.4; x += 0.4) for (let y = -cab.hy + 0.5; y < cab.hy - 0.4; y += 0.4) { const a = at(x, y); if (cab.w0 != null && x > cab.w0 - 0.4) crack += a > 60; else bad += a > 10; }
      if (bad || (cab.w0 != null && !crack)) o[ty] = [bad, crack]; } if (Object.keys(o).length) throw new Error('damage out of place: ' + JSON.stringify(o)); return 'every car'`));
  // the route is drawn from the road on, not from you: its first point is on the road and the nearest of the line to you
  check('route on the road', await ev(`if (P.veh) h.exitVehicle(); G.heat.v = G.heat.level = 0; const e = W.edges.filter(e => e.kind === 'highway').sort((a, b) => b.len - a.len)[0], q = { ...edgeAt(e, e.len * 0.3) }, far = { ...edgeAt(e, e.len * 0.8) }, o = {}, x = P.x, y = P.y; let k = 0; for (const s of [1, -1]) { P.x = q.x - q.ty * 150 * s; P.y = q.y + q.tx * 150 * s; G.quest = null; G.waypoint = { x: far.x, y: far.y, r: 40 }; G.gpsT = 0; stepGps(1); const l = routeAhead(G.gps.lane), m = routeAhead(G.gps.pts); if (surfaceAt(l[0].x, l[0].y) || surfaceAt(m[0].x, m[0].y) || dist(l[0].x, l[0].y, P.x, P.y) > 200) throw new Error('route starts off the road: ' + JSON.stringify([l[0], m[0], P.x, P.y])); k += l.length; } P.x = x; P.y = y; G.waypoint = null; G.gps = null; return k + ' points'`));
  // a phone rings as you come near, a few times, and then keeps quiet; not on a job; and whoever answers has a voice until you close the panel
  check('rings and voices', await ev(`if (P.veh) h.exitVehicle(); auInit(); clearStreets(); G.spawnT = 1e9; G.heat.v = G.heat.level = 0; G.paused = false; const o = {}, real = ringSound, x = P.x, y = P.y; let n = 0; ringSound = () => { n++; }; const p = W.pois.find(p => p.type === 'phone' && phoneOpen(p) && !W.pois.some(q => q !== p && RING_N[q.type] && dist(p.x, p.y, q.x, q.y) < RING_R * 2)) || W.districts[W.starter].pois.contact[0], count = s => { n = 0; for (let i = 0; i < s * 20; i++) { G.time += 0.05; stepRing(true); } return n; };
    RING.done.clear(); RING.p = null; P.x = p.x + RING_R + 60; P.y = p.y; o.far = ringNear() === p ? 1 : 0; P.x = p.x + 60; o.near = count(40); o.rest = count(20); RING.done.clear(); G.quest = { type: 'courier', markers: [] }; o.job = count(20); G.quest = null; RING.done.clear(); o.again = count(2); ringSound = real;
    openPoi(p); o.voice = !!RING.voice && RING.voice.dur > 0.5 && RING.voice.dur < 6; const others = new Set(W.districts.map(d => { const v = voiceOf(d.pois.contact[0]); return Math.round(v.f) + '/' + v.say.length; })).size; o.same = JSON.stringify(voiceOf(p)) === JSON.stringify(voiceOf(p)); closePanel(); o.quiet = !RING.voice; o.others = others; P.x = x; P.y = y;
    if (o.far || o.near !== RING_N[p.type] || o.rest || o.job || o.again !== 1 || !o.voice || !o.quiet || !o.same || others < W.districts.length - 2) throw new Error('rings: ' + JSON.stringify(o)); return o`));
  // a car parked at a contact is no longer in the way: F is the contact and E the car
  check('place or car', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.spawnT = 1e9; G.quest = null; const p = W.districts[W.starter].pois.contact[0]; G.vehicles = G.vehicles.filter(v => dist(v.x, v.y, p.x, p.y) > 200); const v = h.makeVehicle('sedan', p.x + 30, p.y, 0, { parked: true, owned: true }); P.x = p.x; P.y = p.y; P.dead = false; updateHud(0.1); const o = { says: document.getElementById('prompt').textContent, touch: IN.touch };
    IN.hit = { KeyF: true }; stepPlayer(1 / 60); o.F = UI.panel && UI.panel.kind; if (UI.panel) closePanel(); IN.hit = { KeyE: true }; stepPlayer(1 / 60); o.E = P.veh === v; IN.hit = {}; h.exitVehicle(); v.gone = true; G.vehicles = G.vehicles.filter(u => u !== v); P.x = p.x; P.y = p.y; IN.hit = { KeyE: true }; stepPlayer(1 / 60); o.alone = UI.panel && UI.panel.kind; if (UI.panel) closePanel(); IN.hit = {};
    if (o.F !== 'jobs' || !o.E || o.alone !== 'jobs' || (!IN.touch && !/^F — Talk to .+\\nE — Take the /.test(o.says))) throw new Error('place or car: ' + JSON.stringify(o)); return o`));
  check('dents', await ev(`if (P.veh) h.exitVehicle(); clearStreets(); G.spawnT = 1e9;
    const v = h.makeVehicle('sedan', P.x + 50, P.y, 0, {}); G.vehicles.push(v); v.owned = true;
    damageVehicle(v, 20, null, v.x + v.t.len / 2, v.y); damageVehicle(v, 20, null, v.x + v.t.len / 2 - 1, v.y + 1); damageVehicle(v, 20, null, v.x, v.y + v.t.wid / 2);
    const o = { dents: v.dents ? v.dents.length : 0 }; v.hp = v.maxHp * 0.15; render(); o.drawn = true;
    const b = h.makeVehicle('bike', P.x - 50, P.y, 0, {}); G.vehicles.push(b); b.hp = b.maxHp * 0.2; render();
    clearStreets(); G.spawnT = 0;
    if (o.dents !== 2) throw new Error('dents: ' + JSON.stringify(o)); return o`));
  // How to play and Controls, opened from the pause menu, go back to it however they close: Skip, Done, the close
  // button or Escape. Map and status goes back to the street, as before.
  check('back to menu', await ev(`const q = sel => document.querySelector('#panel ' + sel), esc = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    const go = (open, close) => { h.openPanel('pause'); q(open).click(); const was = UI.panel.kind; close(); const now = UI.panel ? UI.panel.kind : 'street'; if (UI.panel) closePanel(); return was + ' > ' + now; };
    let label = '';
    const o = {
      skip: go('[data-act=tutorial]', () => q('.tutnav [data-act=close]').click()),
      done: go('[data-act=tutorial]', () => { let n = 0; while (q('.go[data-act=tpage]') && n++ < 20) q('.go[data-act=tpage]').click(); label = q('.go').textContent; q('.go').click(); }),
      esc: go('[data-act=tutorial]', esc),
      controls: go('[data-act=status][data-arg=help]', () => q('.x').click()),
      controlsEsc: go('[data-act=status][data-arg=help]', esc),
      map: go('[data-act=status][data-arg=map]', () => q('.x').click()),
    };
    o.label = label;
    if (o.skip !== 'tutorial > pause' || o.done !== 'tutorial > pause' || o.esc !== 'tutorial > pause' || o.controls !== 'status > pause' || o.controlsEsc !== 'status > pause' || o.map !== 'status > street' || o.label !== 'Done') throw new Error('back to menu: ' + JSON.stringify(o)); return o`));
  // behind the pause menu the street stands still, so it is not drawn again
  check('still behind', await ev(`return new Promise(res => { h.openPanel('pause'); setTimeout(() => { let n = 0; const r0 = window.render; window.render = function () { n++; return r0.apply(this, arguments); };
    setTimeout(() => { window.render = r0; closePanel(); res(n <= 2 ? { renders: n } : 'ERR drawn behind the pause menu: ' + n); }, 500); }, 200); })`));
  // the radio, with two test songs on every music station (a tone, tools/radio-test.mp3): each kind of vehicle
  // favours its own stations, R goes round the dial, the garage keeps the station, a recorded song plays and gives
  // way to the next, a musicbox piece picks up where the station is, Bay Talk has a voice for every name in the
  // county and opens the news with the city's, a police chase breaks in with your car (read by the hosts, or by the
  // station computer in a stand-in for the browser's speech), a request plays a song, and a quiet moment or
  // getting out stops it all
  check('radio', await ev(`window.__n0 = TRACKS.length; for (const s of STATIONS) if (!s.talk) for (const k of [1, 2]) TRACKS.push({ st: s.key, id: '../../tools/radio-test', title: s.key + ' ' + k, by: 'Test', d: 3 });
    const air = onAir().map(s => s.key), share = (type, key) => { let c = 0; for (let i = 0; i < 600; i++) if (carStation({ type, radio: '' }).key === key) c++; return +(c / 600).toFixed(2); };
    const o = { air: air.length, truck: share('truck', 'country'), tractor: share('tractor', 'country'), taxi: share('taxi', 'fusion'), superCountry: share('super', 'country') };
    const own = [...Array(10)].map((_, i) => ({ id: 'own' + i })), bl = FROM_BRINELIGHT.slice(0, 3).map(id => ({ id })); let nb = 0, n = 0, rq = 0;   // Brinelight's songs: a bonus, about one in twenty
    for (let i = 0; i < 400; i++) { const r = stationRound(own.concat(bl)); n += r.length; nb += r.filter(isBrine).length; }
    for (let i = 0; i < 2000; i++) if (isBrine(bonusOrOwn(own.concat(bl))[0])) rq++;
    o.brine = +(nb / n).toFixed(3); o.req = +(rq / 2000).toFixed(3); o.onlyBrine = stationRound(bl).length;
    if (P.veh) h.exitVehicle(); clearStreets(); G.heat.v = 0; G.heat.level = 0; G.arrest = 0; const f = W.districts[W.starter].fronts[3]; P.x = f.rx; P.y = f.ry;   // no heat left from the dive test
    const v = h.makeVehicle('sedan', P.x, P.y, 0, {}); v.hp = v.maxHp = 1e6; v.owned = true; h.enterVehicle(v); const s0 = v.radio, seen = []; for (let i = 0; i < air.length; i++) { nextStation(true); seen.push(v.radio); }
    o.dial = new Set(seen).size; o.round = v.radio === s0; o.kept = carRecord(v).radio === v.radio;
    RADIO.sched.hiphop = { order: TRACKS.filter(t => t.st === 'hiphop' && t.by === 'Test'), i: 0, n: 0, t0: radioNow(), g: 'test' }; v.radio = 'hiphop'; o.song = onNow(STATION.hiphop);
    if (o.air !== STATIONS.length || o.truck < 0.4 || o.tractor < 0.6 || o.taxi < 0.3 || o.superCountry > 0.05 || o.dial !== o.air || !o.round || !o.kept || o.song !== 'hiphop 1' || !(o.brine > 0.03 && o.brine < 0.07 && o.req > 0.03 && o.req < 0.075 && o.onlyBrine === 3)) throw new Error('radio: ' + JSON.stringify(o)); return o`));
  await sleep(1200);
  check('  plays', await ev(`const e = RADIO.el, o = { src: (e && e.src || '').split('/').pop(), playing: !!e && !e.paused, at: e ? +e.currentTime.toFixed(1) : 0, song: RADIO.cur && RADIO.cur.title };
    if (!o.playing || o.src !== 'radio-test.mp3' || !(o.at > 0) || o.song !== 'hiphop 1') throw new Error('not playing: ' + JSON.stringify(o)); return o`));
  // a song played from its element (from file://, outside WebAudio) follows the radio's level too
  check('  level', await ev(`const e = RADIO.el, o = { element: !RADIO.out, full: +e.volume.toFixed(3) }; S.radioVol = 2; stepAudio(); o.mid = +e.volume.toFixed(3); S.radioVol = 4; stepAudio(); o.back = +e.volume.toFixed(3);
    if (o.element && (!(o.full > 0) || Math.abs(o.mid - o.full * VOL[2]) > 0.01 || o.back !== o.full)) throw new Error('song level: ' + JSON.stringify(o)); return o`));
  let next = null;
  for (let i = 0; i < 14 && !next; i++) { await sleep(800); next = await evaluate(`(() => { const e = RADIO.el; return RADIO.cur && RADIO.cur.title === 'hiphop 2' && !e.paused ? JSON.stringify({ song: RADIO.cur.title, at: +e.currentTime.toFixed(1), toast: [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).filter(t => t === '♪ hiphop 2 · Test') }) : null; })()`); }
  check('  next song', next && JSON.parse(next).toast.length ? JSON.parse(next) : 'ERR no next song: ' + next);
  await ev(`RADIO.sched.synth = { order: [SCORES.find(p => p.st === 'synth')], i: 0, n: 0, t0: radioNow() - 10, g: 'test' }; P.veh.radio = 'synth'; stepAudio(); return 1`);
  await sleep(1000);
  check('  score', await ev(`const s = RADIO.mb ? RADIO.mb.state : {}, o = { piece: RADIO.cur && RADIO.cur.title, playing: !!s.playing, cue: s.cue, at: +(s.time || 0).toFixed(1), song: RADIO.el.paused, ctx: AU.ctx.state };
    if (!P.veh) o.why = { dead: P.dead && P.deadKind, hp: Math.round(P.hp), heat: G.heat.level, cars: G.vehicles.filter(c => c.wreck && dist(c.x, c.y, P.x, P.y) < 200).length, t: +G.time.toFixed(1) };
    if (o.piece !== SCORES.find(p => p.st === 'synth').title || !o.playing || o.cue !== 'song' || !(o.at > 10 && o.at < 14) || !o.song) throw new Error('score: ' + JSON.stringify(o)); return o`));
  await ev(`window.__said = []; window.__cancels = 0; window.__voices = [];   // a browser with no English voice first: the hosts read the names, cut in
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, writable: true, value: function (text) { this.text = text; } });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => __voices, speak: u => { __said.push(u.text); window.__vol = u.volume; setTimeout(() => u.onend && u.onend(), 60); }, cancel: () => { __cancels++; } } });
    TALK.voice = null; P.veh.radio = 'talk'; TALK.seg = null; TALK.n = 1; TALK.plan = ['news']; TALK.i = 0; TALK.endT = 0; TALK.flash = []; TALK.chase = null; return 1`);   // no news of the heat checks' chase, which waits if one of their cars had Bay Talk on
  let said = null;
  for (let i = 0; i < 40 && !said; i++) { await sleep(250); said = await evaluate(`(() => { const s = TALK.seg && TALK.seg.steps[TALK.cur]; return s && s.say && TALK.srcs.length ? 1 : null; })()`); }
  check('  talk', await ev(`const s = TALK.seg && TALK.seg.steps[TALK.cur], o = { show: onNow(STATION.talk), line: s && s.say + '/' + s.id, voice: TALK.srcs.length, missing: talkMissing(), music: RADIO.el.paused && !RADIO.mb.state.playing };
    if (!P.veh) o.why = { dead: P.dead && P.deadKind, hp: Math.round(P.hp), heat: G.heat.level, t: +G.time.toFixed(1) };
    if (o.show !== 'The news' || !o.voice || !(o.line || '').endsWith('@' + W.towns[0].name) || o.missing.length || !o.music) throw new Error('talk: ' + JSON.stringify(o)); return o`));
  // the long-form pieces, with no station computer: the list loads, the next piece loads ahead with every line, and
  // the serial goes on a part when one is heard to the end. Breaking news cuts in, and the piece goes on after it.
  await ev(`talkLoad(); return 1`);
  for (let i = 0; i < 20; i++) { await sleep(250); if (await evaluate('!!(TALK.next && TALK.pieces[TALK.next])')) break; }
  check('  pieces', await ev(`const id = TALK.next, p = TALK.pieces[id], f = p && SEGMENTS.feature(), says = f ? f.steps.filter(x => x.say).length : 0, lines = p ? p.steps.filter(x => x[0] !== 'comp').length : 0;
    const o = { list: (TALK.list || []).length, id, show: f && f.show, says, lines, secs: p && p.secs };
    if (!o.list || !p || !says || says !== lines || f.steps.some(x => x.speak)) throw new Error('pieces: ' + JSON.stringify(o));
    cutTalk(); TALK.seg = f; TALK.i = 0; TALK.cur = -1; TALK.endT = 0; TALK.song = null; TALK.flash = []; TALK.held = null; window.__piece = f; return o`));
  for (let i = 0; i < 100; i++) { await sleep(250); if (await evaluate('__piece.steps.filter((x, k) => x.say && k <= TALK.cur).length >= 2')) break; }   // it plays: the sting, then line after line (the first runs 11 s)
  check('    plays', await ev(`const f = __piece, id = f.piece, says = f.steps.map((x, k) => x.say ? k : -1).filter(k => k >= 0), o = { show: TALK.show, cur: TALK.cur, voice: TALK.srcs.length, lines: says.filter(k => k <= TALK.cur).length };
    if (TALK.seg !== f || o.lines < 2 || !o.voice) throw new Error('piece plays: ' + JSON.stringify(o));
    const ep0 = Object.assign({}, S.talk.ep), heard0 = S.talk.heard[id] || 0, rest = TALK.list.filter(q => q.id !== id);
    cutTalk(); TALK.i = f.steps.findIndex(x => x.done); TALK.endT = 0; stepTalk(STATION.talk);
    const m = seriesOf(id); o.id = id; o.heard = S.talk.heard[id] - heard0; o.ep = m ? S.talk.ep[m[1]] : null; o.next = TALK.next;
    if (o.heard !== 1 || (m && o.ep !== +m[2]) || (rest.length && (!o.next || o.next === id)) || TALK.pieces[id]) throw new Error('piece heard: ' + JSON.stringify(o));
    S.talk.ep = ep0; S.talk.heard[id] = heard0; return o`));
  // a serial that has begun keeps the slot, part after part, though another piece has been heard less
  check('    in order', await ev(`const list = TALK.list, st = S.talk; TALK.list = [{ id: 'sx.1', show: 'A' }, { id: 'sx.2', show: 'A' }, { id: 'sx.3', show: 'A' }, { id: 'solo', show: 'B' }]; S.talk = { ep: { sx: 1 }, heard: { 'sx.1': 3 } };
    const o = { begun: [...Array(20)].map(() => pieceNext().id).filter(id => id !== 'sx.2').length };
    S.talk.ep.sx = 3; S.talk.heard = {}; o.over = new Set([...Array(40)].map(() => pieceNext().id)).size;   // over: back to part one, among the rest
    const ob = W.oldBridge; TALK.list = [{ id: 'gated', show: 'C', needs: ['bridge'] }]; W.oldBridge = null; o.gated = pieceNext(); W.oldBridge = ob || {}; o.bridge = (pieceNext() || {}).id; W.oldBridge = ob;   // a piece that needs the old bridge
    TALK.list = list; S.talk = st;
    if (o.begun || o.over !== 2 || o.gated || o.bridge !== 'gated') throw new Error('serial in order: ' + JSON.stringify(o)); return o`));
  for (let i = 0; i < 20; i++) { await sleep(250); if (await evaluate('!!(TALK.next && TALK.pieces[TALK.next])')) break; }
  check('    news', await ev(`const f = SEGMENTS.feature(), i = f.steps.findIndex((x, k) => x.say && k > 4), now = AU.ctx.currentTime, line = f.steps[i].id;
    TALK.seg = f; TALK.i = i + 1; TALK.cur = i; TALK.lineEnd = now + 3; TALK.endT = now + 3; TALK.song = null; TALK.brkT = -1e9;
    TALK.chase = { t: G.time, car: carOf(P.veh), pl: talkPlace(P.x, P.y), lv: 2, told: false }; TALK.flash = ['chase']; stepTalk(STATION.talk);
    const o = { cut: TALK.show, held: TALK.held && TALK.held.i === i };
    TALK.i = TALK.seg.steps.length; TALK.endT = 0; TALK.flash = []; TALK.chase = null; stepTalk(STATION.talk);
    const s = TALK.seg.steps; o.back = TALK.seg === f && s[i].say === 'host' && /^back\./.test(s[i].id) && s[i + 1].say === 'host' && /^resume\./.test(s[i + 1].id) && s[i + 2].id === line;
    cutTalk(); TALK.seg = null; TALK.held = null; TALK.n = 1; TALK.plan = []; TALK.i = 0; TALK.endT = 0;
    if (o.cut !== 'Breaking news' || !o.held || !o.back) throw new Error('piece and news: ' + JSON.stringify(o)); return o`));
  // the show's order, shuffled each round: every segment once (the adverts twice), a long-form piece straight after an
  // ad break, nothing again too soon (across rounds too), traffic and sports never side by side, nor the Request Line
  // then Lost and Found; the ad break names what really comes next, and leaves out a piece that has not loaded
  for (let i = 0; i < 20; i++) { if (await evaluate("TALK.got.has('kai')")) break; await sleep(250); }   // Kai's lines, for his tease and Mindful Miles
  check('  round', await ev(`const all = ['ident'], gap = { ads: 4, feature: 6 }, apart = ['traffic>sports', 'sports>traffic', 'request>calls'], want = TALK_ROUND.filter(k => k !== 'numbers' || compVoice()).sort().join();
    const o = { rounds: 2000, contents: 0, feature: 0, soon: 0, apart: 0, orders: 0, teaser: [], gone: null }, seen = new Set();
    for (let r = 0; r < o.rounds; r++) { const p = planRound(all.slice(-8)); if (p.slice().sort().join() !== want) o.contents++; seen.add(p.join()); all.push(...p); }
    for (let i = 1; i < all.length; i++) {
      const k = all[i]; if (k === 'feature' && all[i - 1] !== 'ads') o.feature++;
      for (let j = Math.max(0, i - (gap[k] || 3) + 1); j < i; j++) if (all[j] === k) o.soon++;
      if (apart.includes(all[i - 1] + '>' + k)) o.apart++;
    }
    o.orders = seen.size;
    const keep = { plan: TALK.plan, after: TALK.after, next: TALK.next }, first = a => { const s = a.steps.find(x => x.say); return s && s.id; };
    for (const k of ['news', 'traffic', 'calls', 'sports', 'request', 'mindful']) { TALK.plan = [k, 'chat']; const id = first(SEGMENTS.ads()); if (!id.startsWith('next.' + k + '.') || TALK.after !== k) o.teaser.push(k + ': ' + id); }
    if (TALK.next && TALK.pieces[TALK.next]) { TALK.plan = ['feature', 'chat']; const id = first(SEGMENTS.ads()); if (!id.startsWith('next.' + TALK.next.split('.')[0] + '.')) o.teaser.push('feature: ' + id); }
    TALK.plan = ['feature', 'news']; TALK.next = 'nothing.loaded'; const id = first(SEGMENTS.ads()); o.gone = id.startsWith('next.news.') && TALK.plan[0] === 'news';
    Object.assign(TALK, keep);
    if (o.contents || o.feature || o.soon || o.apart || o.orders < 1500 || o.teaser.length || !o.gone) throw new Error('round: ' + JSON.stringify(o)); return o`));
  // inside a segment, what stands alone is shuffled: tier by tier, and an item that starts "And now" opens it only
  // when nothing else of its tier can; the news opens on the chase, and Lost and Found takes its calls in any order
  check('    in tiers', await ev(`const o = { firsts: {}, tiers: 0, later: 0, chaseFirst: 0, newsOrders: new Set() };
    for (let i = 0; i < 300; i++) {
      const r = inTiers([{ t: 2, l: 'c' }, { t: 1, l: 'a' }, { t: 2, l: 'd', later: true }, { t: 1, l: 'b' }, { t: 3, l: 'z' }]);
      if (r.slice(0, 2).sort().join() !== 'a,b' || r[4] !== 'z') o.tiers++;
      o.firsts[r[0]] = (o.firsts[r[0]] || 0) + 1;
      const s = inTiers([{ t: 2, l: 'd', later: true }, { t: 2, l: 'c' }]); if (s[0] === 'd') o.later++;
    }
    const keep = { chase: TALK.chase, wire: TALK.wire.slice(), recent: TALK.recent.slice() }, st = S.stats, fares = TALK.seen.news.fares;
    for (let i = 0; i < 40; i++) {
      TALK.chase = { t: G.time, car: carOf(P.veh), pl: talkPlace(P.x, P.y), lv: 2, told: true };
      TALK.wire = [{ k: 'heist', t: G.time }, { k: 'won', t: G.time }]; TALK.seen.news.fares = st.fares - 3;
      const n = SEGMENTS.news(), ids = n.steps.filter(x => x.say).map(x => x.id);
      if (/^news\.chase\./.test(ids[1])) o.chaseFirst++;
      o.newsOrders.add(ids.slice(1).filter(id => /^news\.(heist|won|cab)/.test(id)).map(id => id.split('.')[1]).join());
    }
    Object.assign(TALK, { chase: keep.chase, wire: keep.wire }); TALK.recent.length = 0; TALK.recent.push(...keep.recent); TALK.seen.news.fares = fares;
    o.newsOrders = [...o.newsOrders];
    if (o.tiers || o.later || Object.keys(o.firsts).length !== 2 || o.chaseFirst !== 40 || o.newsOrders.length < 2) throw new Error('in tiers: ' + JSON.stringify(o)); return o`));
  // the sat-nav: its pack loads, and has every line the game asks for (navMissing)
  await ev(`navLoad(); return 1`); await sleep(800);
  check('sat-nav', await ev(`const m = navMissing(); if (m.length) throw new Error('sat-nav lines missing: ' + m.join(' ')); return { lines: NAV_LINES.length, on: S.satnav }`));
  check('  bends', await ev(`const out = (n, a) => { const e = a.e, s = Math.min(40, e.len), p = e.a === n.id ? spanPts(e, 0, s) : spanPts(e, e.len, e.len - s), q = p[p.length - 1]; return Math.atan2(q.y - n.y, q.x - n.x); };
    const at = (n, a) => { const e = a.e, s = Math.min(80, e.len / 2), q = edgeAt(e, e.a === n.id ? s : e.len - s); return { x: q.x, y: q.y }; };   // edgeAt hands back one shared point
    const sharp = (n, a, b) => Math.abs(angDiff(out(n, a) + Math.PI, out(n, b))) > 1.1 && a.e.len > 120 && b.e.len > 120 && a.e !== b.e;
    const said = (n, a, b) => { const p = at(n, a), q = at(n, b), r = routePts(p.x, p.y, q.x, q.y); if (!r || !r.nodes.includes(n.id)) return null; return navTurns({ pts: r.pts, nodes: r.nodes }).turns.some(t => t.id === n.id); };
    const o = { bends: 0, saidAtBend: 0, junctions: 0, saidAtJunction: 0 };
    for (const n of W.nodes) {
      const ad = n.adj || [];
      if (ad.length === 2 && sharp(n, ad[0], ad[1]) && o.bends < 12) { const r = said(n, ad[0], ad[1]); if (r !== null) { o.bends++; if (r) o.saidAtBend++; } }
      else if (ad.length >= 3 && o.junctions < 12) for (let i = 1; i < ad.length; i++) if (sharp(n, ad[0], ad[i])) { const r = said(n, ad[0], ad[i]); if (r !== null) { o.junctions++; if (r) o.saidAtJunction++; } break; }
    }
    if (!o.bends || o.saidAtBend || !o.junctions || o.saidAtJunction < o.junctions * 0.8) throw new Error('bends: ' + JSON.stringify(o)); return o`));
  await ev(`G.heat.v = 1.6; TALK.brkT = -1e9; return 1`);
  await sleep(600);
  check('  breaking', await ev(`const s = TALK.seg, o = { show: TALK.show, heat: G.heat.level, frame: !!(TALK.mb && TALK.mb.state.playing), names: s ? s.steps.filter(x => x.say).flatMap(x => x.parts.map(p => p[1]).filter(k => k.includes(':'))) : [] };
    G.heat.v = 0; G.heat.level = 0; for (const c of G.vehicles) if (c.npc && isCop(c)) c.gone = true; for (const p of G.peds) if (isLaw(p)) p.gone = true;
    if (o.show !== 'Breaking news' || !o.frame || !o.names.includes('model:sedan') || !o.names.some(k => k.startsWith('dsuf:') || k.startsWith('where:'))) throw new Error('breaking: ' + JSON.stringify(o)); return o`));
  await sleep(300);
  check('  eSpeak', await ev(`__voices.push({ name: 'English (America) espeak-ng', lang: 'en-US', voiceURI: 'English (America) espeak-ng' }, { name: 'English (Great Britain)', lang: 'en-GB', voiceURI: 'urn:moz-tts:speechd:English%20(Great%20Britain)?en-GB' });
    TALK.voice = null; const o = { computer: !!compVoice(), voices: __voices.length }; if (o.computer) throw new Error('eSpeak: ' + JSON.stringify(o)); return o`));
  check('  computer', await ev(`__voices.push({ name: 'Test', lang: 'en-US', localService: true }); TALK.voice = null; TALK.flash = [];   // with an English voice, the station computer reads the names
    TALK.chase = { t: G.time, car: carOf(P.veh), pl: talkPlace(P.x, P.y), lv: 2, told: false }; TALK.flash = ['chase']; const b = bulletin(); TALK.chase = null; TALK.flash = [];
    const read = b.steps.filter(x => x.speak).map(x => x.speak), o = { read, cut: b.steps.filter(x => x.say).flatMap(x => x.parts.map(p => p[1]).filter(k => k.includes(':'))) };
    TALK.seg = { show: 'Test', steps: [{ speak: 'Testing, one, two.' }, { gap: 5 }] }; TALK.i = 0; TALK.endT = 0; TALK.song = null; S.radioVol = 2;   // at the radio's level
    if (!read.some(t => t.includes('Tern sedan')) || o.cut.length) throw new Error('computer: ' + JSON.stringify(o)); return o`));
  await sleep(500);
  check('    speaks', await ev(`const o = { said: __said.slice(-1)[0], done: !TALK.u, cur: TALK.cur, vol: __vol }; S.radioVol = 4;
    if (o.said !== 'Testing, one, two.' || !o.done || Math.abs(o.vol - COMP_VOL * VOL[2]) > 0.001) throw new Error('speaks: ' + JSON.stringify(o)); return o`));
  // the owner of the car you are in calls Lost and Found, once, with an answer that fits the speed; Hal asks a caller
  // if they are real at the end of a call, and never one who is out of the house
  check('  owner calls', await ev(`const v = P.veh, keep = { taken: v.taken, called: v.called, speed: v.speed, t: v.t, color: v.color, recent: TALK.recent.slice() }, r0 = Math.random;
    const ids = seg => (seg.steps || seg).filter(x => x.say).map(x => x.id), has = (l, p) => l.some(i => i.startsWith(p)), o = { bands: {} }, bad = [];
    try {
      Math.random = () => 0.1; v.color = Object.keys(SAY_COLOR)[0]; v.t = VTYPES.sedan;
      v.taken = false; v.called = false; o.notTaken = has(ids(SEGMENTS.calls()), 'c.mine.');
      v.taken = true; v.speed = 0; const first = ids(SEGMENTS.calls()); o.once = !has(ids(SEGMENTS.calls()), 'c.mine.');
      if (!has(first, 'c.mine.')) bad.push('no owner call: ' + first.join(' '));
      for (const [kph, want] of [[0, ['radio']], [20, ['radio']], [60, ['where', 'radio']], [100, ['fast']]]) {
        const seen = new Set(); v.speed = kph / 0.36;
        for (let i = 0; i < 8; i++) { Math.random = r0; const l = ids(callMine(v, 'caller1')), m = l.find(x => x.startsWith('c.mine.moving.'));
          for (const p of ['c.mine.', 'lf.reg.', 'c.mine.moving.', 'lf.reg.after.', 'c.mine.end.', 'lf.reply.', 'lf.match.end.']) if (!has(l, p)) bad.push(kph + ' km/h: no ' + p);
          if (m) seen.add(m.split('.').pop()); }
        o.bands[kph] = [...seen]; if ([...seen].some(m => !want.includes(m))) bad.push(kph + ' km/h: ' + [...seen]);
      }
      v.t = VTYPES.ecity; v.speed = 0; for (let i = 0; i < 30; i++) { const l = ids(callMine(v, 'caller1')); if (l.includes('c.mine.end.fill') || l.includes('lf.match.end.1')) bad.push('electric: ' + l.join(' ')); }
      v.t = keep.t; Math.random = () => 0.1;
      for (const k of Object.keys(CALLS)) { TALK.recent = TALK.recent.filter(x => x !== 'host/lf.human.1'); const l = ids(callScripted(k, CALLERS.slice())), at = l.indexOf('lf.human.1');
        if (OUT_CALLS.includes(k) ? at >= 0 : at !== l.length - 3 || !l[at + 1].startsWith('c.human.') || l[at + 2] !== 'lf.human.2') bad.push('real person, ' + k + ': ' + l.join(' ')); }
      o.calls = Object.keys(CALLS).length;
    } finally { Math.random = r0; Object.assign(v, { taken: keep.taken, called: keep.called, speed: keep.speed, t: keep.t, color: keep.color }); TALK.recent = keep.recent; }
    if (o.notTaken || !o.once || bad.length) throw new Error('owner calls: ' + JSON.stringify(o) + ' ' + bad.slice(0, 6).join('; ')); return o`));
  // the advert announcer reads the small print at the end of the third ad break, then of every 24th
  check('  small print', await ev(`const keep = { breaks: S.talk.breaks, owe: S.talk.owe, recent: TALK.recent.slice(), plan: TALK.plan.slice(), after: TALK.after, heat: G.heat.level }, o = { legal: [] };
    try {
      const legal = () => SEGMENTS.ads().steps.some(x => x.say === 'ad' && x.id.startsWith('legal.'));
      S.talk.owe = false; G.heat.level = 0; for (const n of [1, 2, 3, 4, 26, 27, 28, 51]) { S.talk.breaks = n - 1; if (legal()) o.legal.push(n); }
      S.talk.breaks = 26; S.talk.owe = false; G.heat.level = 2; o.chase = legal(); G.heat.level = 0; o.after = legal();   // one due in a chase waits for the next break
    } finally { Object.assign(TALK, { recent: keep.recent, plan: keep.plan, after: keep.after }); S.talk.breaks = keep.breaks; S.talk.owe = keep.owe; G.heat.level = keep.heat; }
    if (o.legal.join() !== '3,27,51' || o.chase || !o.after) throw new Error('small print: ' + JSON.stringify(o)); return o`));
  // Mindful Miles: Kai's pack has every line it asks for, its parts are made when they come on air, and a line that
  // only holds in some cases (a car, a boat, a car taken from somebody, a bumper hanging off) is said only then
  check('  mindful', await ev(`const v = P.veh, keep = { t: v.t, speed: v.speed, taken: v.taken, hp: v.hp, eng: v.eng, alarmed: v.alarmed, mmAlarm: v.mmAlarm, heat: G.heat.level, heli: G.heli, rain: G.rain, recent: TALK.recent.slice(), voices: __voices.slice() };
    const o = { missing: mindfulMissing(), runs: 0 }, bad = [], has = (l, p) => l.some(i => i.startsWith(p));
    const made = l => seq(l).flatMap(x => x.later ? made(x.later()) : [x]), run = () => { const seg = SEGMENTS.mindful(), st = made(seg.steps); o.runs++; return { show: seg.show, ids: st.filter(x => x.say).map(x => x.id), read: st.filter(x => x.speak).map(x => x.speak) }; };
    const set = (type, kph, k) => { v.t = VTYPES[type]; v.speed = kph / 0.36; v.hp = v.maxHp * (1 - (k || 0)); };
    const comp = on => { __voices.length = 0; if (on) __voices.push(...keep.voices); TALK.voice = null; };
    const never = (l, re, what) => { const x = l.find(i => re.test(i)); if (x) bad.push(what + ': ' + x); };
    const whole = (r, what) => { for (const p of ['mm.open.', 'mm.breath.', 'mm.close.']) if (!has(r.ids, p)) bad.push(what + ': no ' + p + ' in ' + r.ids.join(' ')); };
    try {
      G.heli = null; G.rain = 0; v.alarmed = false;
      comp(true); set('sedan', 150, 0.2); v.taken = true; v.eng = 1; G.heat.level = 3;   // a car taken from somebody, in a chase
      for (let i = 0; i < 20; i++) { const r = run(), at = r.ids.findIndex(x => /^mm\\.(vfast)\\./.test(x)); whole(r, 'chase');
        if (r.show !== 'Mindful Miles' || at < 0 || !/^mm\\.chase\\./.test(r.ids[at + 1] || '') || !has(r.ids, 'mm.breath.fast.') || !has(r.ids, 'mm.close.chase.') || !has(r.ids, 'mm.cp.in.') || !has(r.ids, 'mm.affirm.in.')) bad.push('chase: ' + r.ids.join(' '));
        if (!/Speed: 150 kilometres an hour/.test(r.read[0]) || !/Registered owner: not you/.test(r.read[0])) bad.push('reading: ' + r.read[0]);
        if (has(r.ids, 'mm.in.taken.') && has(r.ids, 'mm.taken.')) bad.push('taken twice: ' + r.ids.join(' ')); }
      comp(false); set('speedboat', 20); v.taken = false; G.heat.level = 0;   // a boat, no computer
      for (let i = 0; i < 20; i++) { const r = run(); whole(r, 'boat'); never(r.ids, /^mm\\.(open\\.(car|land)|breath\\.out\\.land|affirm\\.land|close\\.land|in\\.(car|taken|off|bike)|still\\.car|slow\\.land|vfast\\.car|chase\\.land|heli\\.land|rain\\.car|taken|hurt|alarm|cp\\.in|affirm\\.(in|after))\\./, 'boat');
        if (!has(r.ids, 'mm.in.boat.') || !has(r.ids, 'mm.notice.') || !r.ids.some(x => /^mm\\.affirm\\.\\d+$/.test(x)) || r.read.length) bad.push('boat: ' + r.ids.join(' ')); }
      comp(true); set('bike', 60); G.rain = 1;   // a motorbike in the rain
      for (let i = 0; i < 20; i++) { const r = run(); whole(r, 'bike'); never(r.ids, /^mm\\.(open\\.car|in\\.(car|taken|off|boat)|still\\.car|vfast\\.(car|boat)|rain\\.car|taken|hurt|alarm)\\./, 'bike'); if (!has(r.ids, 'mm.in.bike.') || !has(r.ids, 'mm.fast.')) bad.push('bike: ' + r.ids.join(' ')); }
      G.rain = 0; set('sedan', 0, 0.55); v.eng = 0;   // a car standing with the key turned, a headlight out
      const seen = new Set(); for (let i = 0; i < 30; i++) { const r = run(); whole(r, 'still'); r.ids.forEach(x => seen.add(x.replace(/\\.\\d+$/, ''))); never(r.ids, /^mm\\.hurt\\.bumper\\./, 'no bumper hanging'); if (!r.ids.some(x => /^mm\\.still\\./.test(x))) bad.push('still: ' + r.ids.join(' ')); }
      if (!seen.has('mm.in.off') || !seen.has('mm.hurt')) bad.push('still, seen: ' + [...seen].join(' '));
      set('sedan', 30, 0.7); v.eng = 1; v.alarmed = true; v.mmAlarm = false; let alarms = 0, bumper = 0;   // a bumper hanging, its alarm gone off
      for (let i = 0; i < 30; i++) { const r = run(); alarms += r.ids.filter(x => x.startsWith('mm.alarm.')).length; if (has(r.ids, 'mm.hurt.bumper.')) bumper++; }
      o.alarms = alarms; o.bumper = bumper; if (alarms !== 1 || !bumper) bad.push('alarm ' + alarms + ', bumper ' + bumper);
      v.alarmed = false; set('sedan', 20); const seg = SEGMENTS.mindful(), parts = seg.steps.filter(x => x.later);   // the reading is made after the arriving, at the speed of then
      parts[0].later(); const lead = seq(parts[1].later()); set('sedan', 130); const n = made(lead); o.read = (n.find(x => x.speak) || {}).speak;
      if (!/^Speed: 130 /.test(o.read || '') || !n.some(x => x.say && x.id.startsWith('mm.vfast'))) bad.push('read late: ' + o.read + ' ' + n.filter(x => x.say).map(x => x.id).join(' '));
    } finally { comp(true); Object.assign(v, { t: keep.t, speed: keep.speed, taken: keep.taken, hp: keep.hp, eng: keep.eng, alarmed: keep.alarmed, mmAlarm: keep.mmAlarm }); Object.assign(G, { heli: keep.heli, rain: keep.rain }); G.heat.level = keep.heat; TALK.recent = keep.recent; }
    if (o.missing.length || bad.length) throw new Error('mindful: ' + JSON.stringify(o) + ' ' + bad.slice(0, 6).join('; ')); return o`));
  // and it plays: each part is made when it comes on air, and the computer reads the speed of that moment
  await ev(`cutTalk(); TALK.song = null; TALK.flash = []; TALK.held = null; window.__mm = SEGMENTS.mindful(); TALK.seg = __mm; TALK.i = 0; TALK.cur = -1; TALK.endT = 0; window.__said0 = __said.length; return 1`);
  for (let i = 0; i < 100; i++) { if (await evaluate('TALK.seg !== __mm || TALK.i >= __mm.steps.length')) break; await evaluate('TALK.endT = 0, TALK.lineEnd = 0, stepTalk(STATION.talk), 1'); await sleep(100); }
  check('    plays', await ev(`const s = __mm.steps, o = { steps: s.length, later: s.filter(x => x.later).length, lines: s.filter(x => x.say).length, done: TALK.i >= s.length, read: __said.slice(__said0) };
    cutTalk(); TALK.seg = null; TALK.i = 0; TALK.endT = 0;
    if (o.later || o.lines < 6 || !o.done || !o.read.some(t => /^Speed: /.test(t))) throw new Error('mindful plays: ' + JSON.stringify(o)); return o`));
  // the ad break decides between The Numbers and the car horoscope, and the segment after it plays the one it teased,
  // whichever way its own roll would go
  check('  numbers tease', await ev(`const v = P.veh, keep = { plan: TALK.plan.slice(), after: TALK.after, recent: TALK.recent.slice(), n: TALK.n, horo: TALK.horo, color: v.color, breaks: S.talk.breaks, owe: S.talk.owe }, r0 = Math.random, o = {};
    try {
      v.color = Object.keys(SAY_COLOR)[0]; S.talk.owe = false; S.talk.breaks = 10;
      for (const [r, tease, show] of [[0.1, 'next.horo.1', 'The car horoscope'], [0.9, 'next.numbers.1', 'The Numbers']]) {
        Math.random = () => r; TALK.plan = ['numbers']; const a = SEGMENTS.ads(); TALK.plan.shift(); TALK.n++;
        Math.random = () => 1 - r; const b = SEGMENTS.numbers(); Math.random = r0;
        const t = a.steps.find(x => x.say === 'host' && x.id.startsWith('next.')); o[r] = [t && t.id, b.show];
        if (o[r][0] !== tease || o[r][1] !== show) throw new Error('numbers tease: ' + JSON.stringify(o));
      }
    } finally { Math.random = r0; Object.assign(TALK, { plan: keep.plan, after: keep.after, recent: keep.recent, n: keep.n, horo: keep.horo }); v.color = keep.color; S.talk.breaks = keep.breaks; S.talk.owe = keep.owe; }
    return o`));
  check('  request', await ev(`const r = SEGMENTS.request(), t = TRACKS.find(x => x.st === 'hiphop' && x.by === 'Test'), o = { song: !!r.steps.find(x => x.song), intro: r.steps.some(x => (x.say && x.id.startsWith('song.in@')) || (x.speak && x.speak.startsWith('Now playing'))) };
    TALK.seg = { show: 'Request Line', steps: [{ song: t }, { gap: 5 }] }; TALK.i = 0; TALK.endT = 0;
    if (!o.song || !o.intro) throw new Error('request: ' + JSON.stringify(o)); return o`));
  // callers ask by name, by artist, or for a Brinelight song by what it is about, and get what they asked for
  check('    by name', await ev(`const key = t => t.st + '/' + t.id, seen = { song: 0, by: 0, brine: 0 }, bad = [], keep = TALK.recent.slice(), seg = TALK.seg, pick = bonusOrOwn;
    for (let i = 0; i < 150; i++) {
      if (i === 60) window.bonusOrOwn = l => { const b = l.filter(isBrine); return b.length ? b : l; };   // Brinelight's are a rare bonus: the last 90 ask for them only
      if (i >= 60) TALK.recent.length = 0;   // there are a dozen, and none comes back while it is remembered
      const r = SEGMENTS.request(), ask = r.steps.find(x => x.say && /^c\.req\.(song@|by@|brine\.)/.test(x.id)), s = r.steps.find(x => x.song);
      if (!ask || !s) continue;
      const t = s.song, k = ask.id.startsWith('c.req.song@') ? 'song' : ask.id.startsWith('c.req.by@') ? 'by' : 'brine'; seen[k]++;
      if (ask.id !== (k === 'song' ? 'c.req.song@' + key(t) : k === 'by' ? 'c.req.by@' + slugOf(t.by) : 'c.req.brine.' + t.id)) bad.push(ask.id + ' got ' + key(t));
    }
    TALK.recent.length = 0; TALK.recent.push(...keep); TALK.seg = seg; window.bonusOrOwn = pick;
    if (!seen.song || !seen.by || !seen.brine || bad.length) throw new Error('by name: ' + JSON.stringify({ seen, bad })); return seen`));
  await sleep(1200);
  check('    plays', await ev(`const e = RADIO.el, o = { src: (e.src || '').split('/').pop(), playing: !e.paused, now: onNow(STATION.talk), song: !!TALK.song };
    if (o.src !== 'radio-test.mp3' || !o.playing || o.now !== 'hiphop 1' || !o.song) throw new Error('request plays: ' + JSON.stringify(o)); return o`));
  await sleep(3200);
  for (let i = 0; i < 30 && await ev('return !!TALK.song'); i++) await sleep(200);   // a busy computer is late with it
  check('    ends', await ev(`const o = { song: !!TALK.song, playing: !RADIO.el.paused };
    if (o.song) throw new Error('request ends: ' + JSON.stringify(o)); return o`));
  // a long request is cut short: Hal comes in over the song as it fades, and the show goes on
  await ev(`const t = TRACKS.find(x => x.st === 'hiphop' && x.by === 'Test'); TALK.seg = { show: 'Request Line', steps: [{ song: t, cut: 0.3 }, { gap: 5 }] }; TALK.i = 0; TALK.endT = 0; return 1`);
  for (let i = 0; i < 40; i++) { await sleep(150); if (await evaluate('!!TALK.tail')) break; }
  await sleep(150);
  check('    fades', await ev(`let whole = 0; for (const t of SCORES.concat(TRACKS)) if (t.by !== 'Test' && reqCut(t) == null) whole++;   // every request is cut short (the test tones are 3 s)
    const o = { tail: !!TALK.tail, song: !!TALK.song, cur: TALK.cur, level: +RADIO.lvl.toFixed(2), short: reqCut({ d: REQ_PLAY + REQ_TAIL - 1 }), cut: reqCut({ d: 175 }), whole, ends: [reqFade(-1), reqFade(REQ_TAIL)] };
    TALK.tail = null;
    if (!o.tail || o.song || o.cur !== 1 || !(o.level < 0.7) || o.short != null || o.cut !== REQ_PLAY || whole || o.ends[0] !== 1 || o.ends[1] !== 0) throw new Error('request fades: ' + JSON.stringify(o)); return o`));
  check('  stops', await ev(`if (!P.veh) throw new Error('out of the car: ' + JSON.stringify({ dead: P.dead && P.deadKind, hp: Math.round(P.hp), heat: G.heat.level, quest: G.quest && G.quest.type, swim: P.swim }));
    TALK.seg = { show: 'Test', steps: [{ speak: 'A long line, cut short.' }, { gap: 5 }] }; TALK.i = 0; TALK.endT = 0; stepAudio();
    const e = RADIO.el, v = P.veh, c0 = __cancels; G.paused = true; stepAudio(); const paused = { talk: TALK.on, speaking: !!TALK.u, cancels: __cancels - c0 }; G.paused = false;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); stepAudio(); const hidden = { talk: TALK.on, speaking: !!TALK.u, cancels: __cancels - c0 }; delete document.hidden;
    v.radio = 'hiphop'; stepAudio(); h.exitVehicle(); stepAudio(); const o = { paused, hidden, out: e.paused, on: RADIO.on };
    TRACKS.length = window.__n0; for (const k in RADIO.sched) delete RADIO.sched[k]; RADIO.slot = ''; RADIO.cur = null; v.gone = true;
    delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; TALK.voice = null; TALK.on = false;
    if (!o.paused.talk || !o.paused.speaking || o.paused.cancels || !o.hidden.talk || !o.hidden.speaking || o.hidden.cancels || !o.out || o.on) throw new Error('radio through a pause: ' + JSON.stringify(o)); return o`));
  // Save and quit in a chase, with Mindful Miles on the air: the title's Bay Talk has neither, and nothing throws there
  await ev(`P.veh && (P.veh.radio = 'talk'); TALK.on = true; TALK.chase = null; G.heat.level = 3; G.heat.v = 3; G.paused = false; talkWatch();
    TALK.seg = { show: 'Mindful Miles', steps: [{ later: () => mmTrue(new Set()) }, { gap: 1 }] }; TALK.i = 0; TALK.endT = 0; window.__chase = !!TALK.chase && TALK.flash.length > 0;
    saveGame(); toTitle(); TR.on = true; TR.key = 'talk'; return 1`);
  await sleep(3000);
  check('quit to title', await ev(`const o = { state: G.state, had: window.__chase, chase: !!TALK.chase, flash: TALK.flash.length, show: TALK.seg && TALK.seg.show, on: TALK.on, errors: (window.__err || []).length };
    if (o.state !== 'title' || !o.had || o.chase || o.flash || o.show === 'Mindful Miles' || o.show === 'Breaking news' || !o.on || o.errors) throw new Error('quit to title: ' + JSON.stringify(o)); return o`));
  const errs = await evaluate('JSON.stringify(window.__err || [])');
  console.log('errors:', errs, fails ? '· ' + fails + ' FAILED' : '');
};
