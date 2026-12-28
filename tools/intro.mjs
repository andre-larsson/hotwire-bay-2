// The first day: answers the opening card, then walks the guided mission through every step to the payout.
// Also checks that a knock-out does not end it, that an unfinished one is offered again on Continue, and
// that an older save is left alone.
//   node tools/drive.mjs tools/intro.mjs [--out dir]      (--out saves a screenshot of each step)
export default async ({ evaluate, sleep, shot }) => {
  const a = process.argv, out = a.includes('--out') ? a[a.indexOf('--out') + 1] : null;
  const ev = s => evaluate(`(() => { try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  let fails = 0, n = 0;
  const check = (name, r, want) => { const ok = JSON.stringify(r) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + name.padEnd(22), JSON.stringify(r) + (ok ? '' : '  wanted ' + JSON.stringify(want))); };
  const snap = async name => { if (out) { await sleep(350); await shot(`${out}/intro-${n++}-${name}.png`); } };
  const run = `const run = s => { for (let i = 0; i < s * 60; i++) step(1 / 60); };`;
  const card = `({ stage: G.quest ? G.quest.stage : null, cap: document.getElementById('jobCap').textContent, obj: document.getElementById('jobObj').textContent, sub: document.getElementById('jobSub').textContent })`;
  // the step card that is open (panel kind 'step'): which step, its title, and whether the game waits behind it
  const stepCard = `(UI.panel && UI.panel.kind === 'step' ? { s: UI.panel.c.s, obj: document.querySelector('#panel h2').textContent, paused: G.paused } : null)`;
  const answer = act => `UI.panel.t0 -= 1000; document.querySelector('#panel [data-act=${act}]').click();`;
  await evaluate('localStorage.clear(); document.getElementById("seedIn").value="harbor"; document.getElementById("btnNew").click()');
  await sleep(900);
  await ev(`window.__err = []; addEventListener('error', e => __err.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); return 1`);
  check('card opens', await ev(`return { kind: UI.panel && UI.panel.kind, x: !!document.querySelector('#panel .x'), quest: !!G.quest }`), { kind: 'intro', x: false, quest: false });
  await snap('card');
  check('escape keeps it', await ev(`dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); return UI.panel && UI.panel.kind`), 'intro');
  await ev(`document.querySelector('#panel [data-act=introstart]').click(); return 1`);
  await sleep(200);
  check('step 1 walk', await ev(`return ${card}.stage`), 0);
  console.log('     ', JSON.stringify(await ev(`return ${card}`)));
  check('step 1 card', await ev(`return { card: ${stepCard}, x: !!document.querySelector('#panel .x') }`), { card: { s: 0, obj: 'Walk to the grey Pip by your door', paused: true }, x: false });
  await snap('card-walk');
  check('tap outside keeps it', await ev(`document.getElementById('overlay').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!${stepCard}`), true);
  check('early answer ignored', await ev(`UI.panel.t0 = performance.now(); document.querySelector('#panel [data-act=stepok]').click(); return !!${stepCard}`), true);
  check('got it', await ev(`${answer('stepok')} return { panel: !!UI.panel, paused: G.paused }`), { panel: false, paused: false });
  await snap('walk');
  check('step 2 get in', await ev(`${run} const c = G.quest.car; P.x = c.x + 40; P.y = c.y; run(0.2); return ${card}.stage`), 1);
  check('step 2 card', await ev(`return ${stepCard}`), { s: 1, obj: 'Get in the Pip', paused: true });
  await snap('card-getin');
  check('back and on: no repeat', await ev(`${run} ${answer('stepok')} const c = G.quest.car; P.x = c.x + 400; run(0.2); const away = G.quest.stage; P.x = c.x + 40; run(0.2); return { away, back: G.quest.stage, card: !!UI.panel }`), { away: 0, back: 1, card: false });
  // the Pip stands with its engine off: getting in with E leaves it off, X turns the key (the radio), X again starts it
  check('step 3 engine', await ev(`${run} enterVehicle(G.quest.car, 'key'); run(0.2); return { stage: ${card}.stage, eng: P.veh.eng, key: keyOn(P.veh), radio: RADIO.on }`), { stage: 2, eng: 0, key: false, radio: false });
  check('step 3 card', await ev(`return ${stepCard}`), { s: 2, obj: 'Start the engine', paused: true });
  await snap('card-engine');
  check('out and in: no repeat', await ev(`${run} ${answer('stepok')} const c = G.quest.car; exitVehicle(); run(0.2); const out = G.quest.stage; enterVehicle(c, 'key'); run(0.2); return { out, back: G.quest.stage, card: !!UI.panel }`), { out: 1, back: 2, card: false });
  check('the key', await ev(`${run} toggleEngine(); run(0.1); return { stage: G.quest.stage, eng: P.veh.eng, key: keyOn(P.veh), hud: G.quest.hud }`), { stage: 2, eng: 0, key: true, hud: 'The key is on. Press X again, or W' });
  await snap('key');
  check('the starter', await ev(`${run} toggleEngine(); run(0.1); return { stage: G.quest.stage, eng: P.veh.eng }`), { stage: 2, eng: 2 });
  check('step 4 drive', await ev(`${run} run(2.5); return { stage: ${card}.stage, eng: P.veh.eng }`), { stage: 3, eng: 1 });
  check('step 4 card', await ev(`return ${stepCard}`), { s: 3, obj: 'Drive to ' + await ev('return G.quest.data.name') + ', the yellow diamond', paused: true });
  await snap('card-drive');
  check('escape answers it', await ev(`UI.panel.t0 -= 1000; dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); return { panel: !!UI.panel, quest: !!G.quest }`), { panel: false, quest: true });
  await snap('drive');
  check('step 5 talk', await ev(`${run} const w = G.quest.data.who, v = P.veh; v.x = w.x + 60; v.y = w.y; P.x = v.x; P.y = v.y; run(0.2); return ${card}.stage`), 4);
  check('step 5 card', await ev(`return ${stepCard} && ${stepCard}.s`), 4);
  await snap('talk');
  check('contact shows parcel', await ev(`exitVehicle(); const w = G.quest.data.who; P.x = w.x; P.y = w.y; openPoi(w); return { go: !!document.querySelector('#panel [data-act=introgo]'), take: !!document.querySelector('#panel [data-act=take]') }`), { go: true, take: false });
  await snap('parcel');
  check('step 6 deliver, hot', await ev(`${run} document.querySelector('#panel [data-act=introgo]').click(); run(0.2); return { stage: G.quest.stage, heat: G.heat.level, card: ${stepCard} && ${stepCard}.s }`), { stage: 5, heat: 1, card: 5 });
  await snap('card-hot');
  await ev(`${answer('stepok')} return 1`);
  await snap('hot');
  check('hot parcel waits', await ev(`${run} const d = G.quest.data.drop; P.x = d.x; P.y = d.y; G.heat.unseen = 0; run(0.3); return G.quest.stage`), 5);
  check('knock-out keeps it', await ev(`${run} playerDown('ko'); run(4.5); return { dead: P.dead, quest: G.quest && G.quest.type }`), { dead: false, quest: 'intro' });   // the clinic can be the drop, so the step is not checked
  check('step 7 home', await ev(`${run} const d = G.quest.data.drop; G.heat.v = 0; G.heat.level = 0; P.x = d.x; P.y = d.y; run(0.3); return { stage: ${card}.stage, card: ${stepCard} && ${stepCard}.obj }`), { stage: 6, card: 'Go home and rest' });
  await snap('card-home');
  await ev(`${answer('stepok')} return 1`);
  await snap('home');
  check('rest is open', await ev(`P.x = W.home.x; P.y = W.home.y; openPoi(W.home); const b = document.querySelector('#panel [data-act=rest]'); return !!b && !b.disabled`), true);
  await snap('rest');
  check('payout', await ev(`const c0 = S.cash, x0 = S.xp; document.querySelector('#panel [data-act=rest]').click(); return { quest: !!G.quest, intro: S.intro, cash: S.cash - c0, pull: S.districts[W.starter].inf, banner: document.querySelector('#banner h2').textContent }`), { quest: false, intro: 1, cash: 150, pull: 20, banner: 'FIRST DAY DONE' });
  await snap('done');
  await sleep(3000);
  check('last card', await ev(`return { card: ${stepCard}, end: !!(UI.panel && UI.panel.c && UI.panel.c.end) }`), { card: { s: 7, obj: 'That is the loop', paused: true }, end: true });
  await snap('card-end');
  check('guide from it', await ev(`${answer('steptut')} return UI.panel && UI.panel.kind`), 'tutorial');
  // the leads come next, the easiest first, and the one you follow is your path
  check('leads to choose from', await ev(`${run} closePanel(); run(1); const L = leads(), rows = [...document.querySelectorAll('#panel .drow h3')].map(e => e.textContent), b = document.querySelector('#panel .body'); return { kind: UI.panel && UI.panel.kind, n: rows.length, home: L[0].id === W.starter && rows[0].startsWith(L[0].name), easiest: L.every((d, i) => !i || L[i - 1].diff <= d.diff), hard: L[L.length - 1].diff >= 3, scrolls: b.scrollHeight > b.clientHeight + 1 }`), { kind: 'leads', n: 4, home: true, easiest: true, hard: true, scrolls: false });
  await snap('leads');
  check('none chosen', await ev(`${run} closePanel(); run(0.5); updateHud(0.1); return { lead: G.lead, obj: document.getElementById('jobObj').textContent, again: G.askLead }`), { lead: null, obj: 'Choose your next district', again: 0 });
  check('one chosen', await ev(`${run} openPanel('leads'); const d = leads()[2]; document.querySelector('#panel [data-act=follow][data-arg="' + d.id + '"]').click(); run(0.5); updateHud(0.1); return { path: leadDistrict() === d, cap: document.getElementById('jobCap').textContent === 'Your path · ' + d.name, route: !!G.gps }`), { path: true, cap: true, route: true });
  check('board is back', await ev(`const w = W.districts[W.starter].pois.contact[0]; openPoi(w); const r = !!document.querySelector('#panel [data-act=take]'); closePanel(); return r`), true);
  // left half way: Continue offers it again, and it does not need the Pip
  check('offered again', await ev(`const sv = newSave('harbor'); startGame('harbor', sv); return { kind: UI.panel && UI.panel.kind, intro: S.intro }`), { kind: 'intro', intro: 0 });
  check('runs with no Pip', await ev(`${run} document.querySelector('#panel [data-act=introstart]').click(); run(0.3); return { stage: G.quest.stage, obj: G.quest.obj, card: ${stepCard} && ${stepCard}.obj }`), { stage: 1, obj: 'Take a car', card: 'Take a car' });
  check('skip from a card', await ev(`${answer('stepskip')} return { panel: !!UI.panel, quest: !!G.quest, intro: S.intro, failed: S.stats.failed }`), { panel: false, quest: false, intro: 1, failed: 0 });
  check('old save untouched', await ev(`const sv = newSave('harbor'); delete sv.intro; startGame('harbor', sv); return { panel: !!UI.panel, intro: S.intro }`), { panel: false, intro: 1 });
  check('skip', await ev(`document.getElementById('btnNew') && toTitle(); document.getElementById('btnNew').click(); return 1`), 1);
  await sleep(600);
  check('skip answers the card', await ev(`document.querySelector('#panel [data-act=introskip]').click(); return { panel: !!UI.panel, quest: !!G.quest, intro: S.intro }`), { panel: false, quest: false, intro: 1 });
  check('and the leads', await ev(`${run} run(2.2); return UI.panel && UI.panel.kind`), 'leads');
  console.log('errors:', await evaluate('JSON.stringify(window.__err || [])'), fails ? '· ' + fails + ' check(s) failed' : '· all checks pass');
};
