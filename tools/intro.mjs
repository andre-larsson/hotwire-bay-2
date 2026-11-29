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
  await snap('walk');
  check('step 2 get in', await ev(`${run} const c = G.quest.car; P.x = c.x + 40; P.y = c.y; run(0.2); return ${card}.stage`), 1);
  await snap('getin');
  check('step 3 drive', await ev(`${run} enterVehicle(G.quest.car); run(0.2); return ${card}.stage`), 2);
  await snap('drive');
  check('step 4 talk', await ev(`${run} const w = G.quest.data.who, v = P.veh; v.x = w.x + 60; v.y = w.y; P.x = v.x; P.y = v.y; run(0.2); return ${card}.stage`), 3);
  await snap('talk');
  check('contact shows parcel', await ev(`exitVehicle(); const w = G.quest.data.who; P.x = w.x; P.y = w.y; openPoi(w); return { go: !!document.querySelector('#panel [data-act=introgo]'), take: !!document.querySelector('#panel [data-act=take]') }`), { go: true, take: false });
  await snap('parcel');
  check('step 5 deliver, hot', await ev(`${run} document.querySelector('#panel [data-act=introgo]').click(); run(0.2); return { stage: G.quest.stage, heat: G.heat.level }`), { stage: 4, heat: 1 });
  await snap('hot');
  check('hot parcel waits', await ev(`${run} const d = G.quest.data.drop; P.x = d.x; P.y = d.y; G.heat.unseen = 0; run(0.3); return G.quest.stage`), 4);
  check('knock-out keeps it', await ev(`${run} playerDown('ko'); run(4.5); return { dead: P.dead, quest: G.quest && G.quest.type }`), { dead: false, quest: 'intro' });   // the clinic can be the drop, so the step is not checked
  check('step 6 home', await ev(`${run} const d = G.quest.data.drop; G.heat.v = 0; G.heat.level = 0; P.x = d.x; P.y = d.y; run(0.3); return ${card}.stage`), 5);
  await snap('home');
  check('rest is open', await ev(`P.x = W.home.x; P.y = W.home.y; openPoi(W.home); const b = document.querySelector('#panel [data-act=rest]'); return !!b && !b.disabled`), true);
  await snap('rest');
  check('payout', await ev(`const c0 = S.cash, x0 = S.xp; document.querySelector('#panel [data-act=rest]').click(); return { quest: !!G.quest, intro: S.intro, cash: S.cash - c0, pull: S.districts[W.starter].inf, banner: document.querySelector('#banner h2').textContent }`), { quest: false, intro: 1, cash: 150, pull: 20, banner: 'FIRST DAY DONE' });
  await snap('done');
  check('board is back', await ev(`const w = W.districts[W.starter].pois.contact[0]; openPoi(w); const r = !!document.querySelector('#panel [data-act=take]'); closePanel(); return r`), true);
  // left half way: Continue offers it again, and it does not need the Pip
  check('offered again', await ev(`const sv = newSave('harbor'); startGame('harbor', sv); return { kind: UI.panel && UI.panel.kind, intro: S.intro }`), { kind: 'intro', intro: 0 });
  check('runs with no Pip', await ev(`${run} document.querySelector('#panel [data-act=introstart]').click(); run(0.3); return { stage: G.quest.stage, obj: G.quest.obj }`), { stage: 1, obj: 'Take a car' });
  check('walking away ends it', await ev(`failQuest('You walked away from it.'); return { quest: !!G.quest, intro: S.intro, failed: S.stats.failed }`), { quest: false, intro: 1, failed: 0 });
  check('old save untouched', await ev(`const sv = newSave('harbor'); delete sv.intro; startGame('harbor', sv); return { panel: !!UI.panel, intro: S.intro }`), { panel: false, intro: 1 });
  check('skip', await ev(`document.getElementById('btnNew') && toTitle(); document.getElementById('btnNew').click(); return 1`), 1);
  await sleep(600);
  check('skip answers the card', await ev(`document.querySelector('#panel [data-act=introskip]').click(); return { panel: !!UI.panel, quest: !!G.quest, intro: S.intro }`), { panel: false, quest: false, intro: 1 });
  console.log('errors:', await evaluate('JSON.stringify(window.__err || [])'), fails ? '· ' + fails + ' check(s) failed' : '· all checks pass');
};
