// A controller, stood in for by a fake navigator.getGamepads: the title card, the first day's cards, walking,
// driving, aiming, every panel (each of their buttons has to be within reach of the d-pad), the map's pointer,
// the vibration, unplugging it, and going back to the keyboard. Run it after changing input, panels or hints.
//   node tools/drive.mjs tools/pad.mjs [--out dir] [--w 390 --h 844]      (--out saves screenshots; try it in a small window too)
export default async ({ evaluate, sleep, shot, key }) => {
  const a = process.argv, out = a.includes('--out') ? a[a.indexOf('--out') + 1] : null;
  const ev = s => evaluate(`(() => { try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  let fails = 0;
  const wide = await ev('return innerWidth >= 1000 && innerHeight >= 700');   // what depends on the layout of a desktop window is checked in one
  const check = (name, r, want = x => x === true) => { const err = typeof r === 'string' && r.startsWith('ERR'), bad = err || !want(r); if (bad) fails++; console.log((bad ? 'FAIL ' : 'ok   ') + name.padEnd(24), JSON.stringify(r)); };
  const snap = async name => { if (out) { await sleep(300); await shot(`${out}/pad-${name}.png`); } };
  // the fake: buttons by the names of PB_AT; `tap` is down for one reading and up for the next
  await evaluate(`localStorage.clear(); Object.assign(window, { __err: [], __fx: [], __resets: 0, __pads: [] });
    addEventListener('error', e => __err.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
    navigator.getGamepads = () => __pads;
    window.fakePad = (index, id, mapping) => ({ index, id, mapping, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })),
      vibrationActuator: { effects: ['dual-rumble'], playEffect(k, p) { __fx.push({ k, s: p.strongMagnitude, w: p.weakMagnitude, d: p.duration, t: performance.now() }); return Promise.resolve('complete'); }, reset() { __resets++; return Promise.resolve('complete'); } } });
    window.PD = fakePad(1, 'Sony Interactive Entertainment DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'standard');
    window.hold = (k, v = 1) => { const b = PD.buttons[PB_AT[k]]; b.value = v; b.pressed = v > 0.1; };
    window.tap = k => { hold(k); stepPad(); hold(k, 0); const h = { ...IN.hit }; stepPad(); return h; };
    window.stick = (x, y, rx = 0, ry = 0) => { PD.axes = [x, y, rx, ry]; };
    window.run = s => { for (let i = 0; i < s * 60; i++) { stepPad(); step(1 / 60); IN.hit = {}; } };
    window.foc = () => { const e = document.activeElement; return e ? e.id || (e.dataset && e.dataset.act ? e.dataset.act + ':' + (e.dataset.arg || '') : e.tagName) : ''; };
    window.settle = () => { PAD.panelT -= 1000; if (UI.panel && UI.panel.t0) UI.panel.t0 -= 1000; }; 1`);
  await sleep(100);

  // ---- which controller -------------------------------------------------------------
  // a device with gravity on its axes and no button pressed, as a DualSense's motion sensors would be if a browser listed them; a layout nobody knows
  check('motion sensors', await ev(`const m = fakePad(0, 'Something 054c 0ce6', 'standard'); m.axes = [0.1, 1, 0.9, 0]; m.buttons[6].value = m.buttons[7].value = 0.6; __pads = [m]; stepPad(); const still = !IN.pad; __pads = [m, PD]; return still`));
  check('unknown layout', await ev(`const o = fakePad(2, 'Odd', ''); o.buttons[0] = { pressed: true, value: 1 }; __pads = [o]; stepPad(); const says = !document.getElementById('padHint').hidden && /layout/.test(PAD.hint) && !IN.pad; PAD.odd = -1e9; __pads = [PD]; stepPad(); return says && document.getElementById('padHint').hidden`));
  // one the browser does not know, on the driver of the Xbox controllers: eleven buttons, and the triggers and the d-pad among the axes
  check('xbox layout', await ev(`const o = fakePad(2, '8BitDo (Vendor: 2dc8 Product: 310a)', ''); o.buttons.length = 11; o.axes = [0, 0, 0, 0, 0, 0, 0, 0]; const at = () => padLayout(o), r = { half: at().buttons[7].value };
    o.axes = [0.5, 0, -1, 0, -1, -1, -1, 0]; at(); o.axes[5] = 1; const g = at(); r.rt = g.buttons[7].value; r.lt = g.buttons[6].value; r.left = g.buttons[14].pressed && !g.buttons[15].pressed; r.axes = g.axes; o.buttons[7] = { pressed: true, value: 1 }; __pads = [o]; stepPad(); r.use = IN.pad && PAD.kind === 'xbox' && PAD.was[9]; padOff(); PAD.i = -1; __pads = [PD]; stepPad(); return r`),
    r => r.half === 0 && r.rt === 1 && r.lt === 0 && r.left && r.axes.join() === '0.5,0,0,-1' && r.use);

  // ---- the title card -----------------------------------------------------------------
  check('first press shows', await ev(`tap('S'); return IN.pad && G.state === 'title' && foc() === 'btnNew' && document.body.classList.contains('pad') && !document.getElementById('padHint').hidden`));
  check('title moves', await ev(`const to = []; for (const k of ['up', 'down', 'down', 'left', 'down', 'right']) { tap(k); to.push(foc()); } return to`), r => !wide || r.join() === 'btnDice,btnNew,btnPs5,SUMMARY,btnNews,btnCredits');
  await snap('title');
  // every button of a panel (or the title) is within reach: from the first in focus, all four ways, again and again
  await evaluate(`window.padReach = () => { const root = padRoot(), all = padStops(root), sc = padScroller(root), first = padFocused(root), seen = new Set([first]), todo = [first];
      const y0 = sc ? sc.scrollTop : 0;
      while (todo.length) { const e = todo.pop(); for (const d of ['up', 'down', 'left', 'right']) { for (let i = 0; i < 60; i++) { if (!i) e.focus(); const was = document.activeElement, y = sc ? sc.scrollTop : 0; padMove(root, d); if (document.activeElement !== was || !sc || sc.scrollTop === y) break; }
        const n = document.activeElement; if (!seen.has(n)) { seen.add(n); todo.push(n); } } }
      if (sc) sc.scrollTop = y0;
      return { n: all.length, lost: all.filter(e => !seen.has(e)).map(e => e.id || (e.dataset.act || e.tagName) + ':' + (e.dataset.arg || e.textContent.slice(0, 20))) }; }; 1`);
  const reach = async name => { const r = await ev(`padFocused(padRoot()); const r = padReach(); if (document.body.innerHTML.includes(PB_MARK)) r.raw = 'a button name that is not drawn'; return r`); check('  reach ' + name, r, x => x.n > 0 && !x.lost.length && !x.raw); };
  await reach('title');
  await ev(`document.getElementById('btnNews').focus(); return 1`);
  check('title news', await ev(`tap('S'); const k = UI.panel && UI.panel.kind; settle(); const b = document.querySelector('#panel .body'); b.scrollTop = 0; tap('down'); tap('down'); const y = b.scrollTop; stepPad(); settle(); tap('E'); return { k, scrolls: y > 100, back: !UI.panel && G.state === 'title', foc: foc() }`), r => r.k === 'changelog' && r.scrolls && r.back && r.foc === 'btnNews');

  // ---- the first day ------------------------------------------------------------------
  await ev(`document.getElementById('seedIn').value = 'harbor'; document.getElementById('btnNew').focus(); return 1`);
  check('starts', await ev(`tap('S'); return { state: G.state, kind: UI.panel && UI.panel.kind }`), r => r.state === 'play' && r.kind === 'intro');
  await sleep(700);
  await ev(`__hb.weather(0); G.god = true; stepPad(); return 1`);
  check('opening card', await ev(`const t = document.querySelector('#panel .keys').textContent; settle(); tap('E'); return UI.panel.kind === 'intro' && t.includes('Left stick') && t.includes('△') && t.includes('Options') && !t.includes('W A S D') && foc() === 'introstart:'`));
  await snap('intro'); await reach('intro');
  await ev(`document.querySelector('#panel .go').focus(); return 1`);
  check('to step 1', await ev(`settle(); tap('S'); return UI.panel && UI.panel.kind === 'step' && UI.panel.c.s === 0 && document.querySelector('#panel .stepkeys').textContent.includes('Left stick')`));
  check('too soon', await ev(`stepPad(); tap('S'); return !!UI.panel`));
  check('to the keys and back', await ev(`dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' })); const k = document.querySelector('#panel .stepkeys').textContent, o = !IN.pad && k.includes('W'); stick(1, 0); stepPad(); stick(0, 0); stepPad(); return o && IN.pad && document.querySelector('#panel .stepkeys').textContent.includes('Left stick') && !!UI.panel`));
  await snap('step');
  check('got it', await ev(`settle(); tap('S'); return !UI.panel && !G.paused`));
  check('walks', await ev(`const c = G.quest.car, dx = Math.sign(c.x - P.x) || 1, x0 = P.x, y0 = P.y, go = m => { G.peds.length = 0; for (const v of G.vehicles) if (v !== c && dist(v.x, v.y, x0, y0) < 500) { v.x += 3000; } P.x = x0; P.y = y0; P.spd = 0; P.stepT = -9; stick(0, 0); run(0.3); stick(-dx * m, 0); run(0.5); const d = Math.hypot(P.x - x0, P.y - y0); stick(0, 0); return d; };
    const o = { drift: go(0.12), half: go(0.5), full: go(1) }; hold('S'); o.sprint = go(1); hold('S', 0); P.x = x0; P.y = y0; for (const k in o) o[k] = Math.round(o[k]); return o`), r => r.drift === 0 && r.half > 20 && r.half < r.full * 0.75 && r.sprint > r.full * 1.3);
  check('hud names it', await ev(`updateHud(0.1); return document.getElementById('jobSub').textContent`), r => r === 'The left stick walks');
  check('gets in', await ev(`const c = G.quest.car; P.x = c.x + 40; P.y = c.y; run(0.2); settle(); tap('S'); P.x = c.x; P.y = c.y - 24; updateHud(0.1); const says = document.getElementById('prompt').textContent; tap('N'); IN.hit.tb_act = true; step(1 / 60); IN.hit = {}; run(0.2); return { says, in: !!P.veh, card: UI.panel && UI.panel.c && UI.panel.c.s }`), r => r.says === '△ Take the Pip' && r.in && r.card === 2);
  await snap('engine');
  check('the key', await ev(`settle(); tap('S'); G.time += 1; updateHud(0.1); const says = document.getElementById('prompt').textContent; Object.assign(IN.hit, tap('W')); step(1 / 60); IN.hit = {}; const key = keyOn(P.veh) && P.veh.eng === 0; run(0.5); Object.assign(IN.hit, tap('W')); step(1 / 60); IN.hit = {}; const eng = P.veh.eng; return { says, key, eng }`), r => r.says === '□ Turn the key · R2 Start the engine' && r.key && r.eng === 2);
  await sleep(150);   // real frames, with the starter turning
  check('the starter shakes', await ev(`return __fx.length > 0 && __fx.every(f => f.k === 'dual-rumble' && f.s >= 0 && f.s <= 1 && f.w >= 0 && f.w <= 1)`));
  await ev(`run(2.5); if (UI.panel) { settle(); tap('S'); } if (G.quest) failQuest('', true); askLead = () => {}; G.askLead = 0; S.intro = 1; S.rank = 12; S.cash = 1e6; closeAll = () => { for (let i = 0; i < 5 && UI.panel; i++) { UI.panel.then = null; closePanel(); } }; closeAll(); return 1`);

  // ---- driving ------------------------------------------------------------------------
  check('pedals and wheel', await ev(`const v = P.veh, i = v.in, o = {}, read = () => { run(0.05); return [+i.thr.toFixed(2), +i.steer.toFixed(2), i.hb, i.nos]; };
    hold('R2', 0.5); o.half = read(); hold('R2'); o.full = read(); hold('R2', 0); hold('L2', 0.7); o.brake = read(); hold('L2', 0); stick(0.5, 0); o.ease = read(); stick(-1, 0); o.left = read(); stick(0, 0); hold('R1'); o.hb = read(); hold('R1', 0); hold('S'); o.nos = read(); hold('S', 0); return o`), r => r.half[0] === 0.5 && r.full[0] === 1 && r.brake[0] === -0.7 && r.ease[1] > 0.1 && r.ease[1] < 0.5 && r.left[1] === -1 && r.hb[2] && r.nos[3] && !r.left[2] && !r.left[3]);
  check('no shot on the way out', await ev(`const v = P.veh; v.vx = v.vy = 0; v.speed = 0; P.weapon = 'pistol'; S.weapons.pistol = true; S.ammo.pistol = 50; hold('R2'); run(0.1); v.vx = v.vy = v.speed = 0; exitVehicle(); G.vehicles = G.vehicles.filter(u => u === v || dist(u.x, u.y, P.x, P.y) > 300); run(0.8); const held = S.ammo.pistol; hold('R2', 0); run(0.1); __fx.length = 0; hold('R2'); run(0.1); hold('R2', 0); return { held, then: S.ammo.pistol }`), r => r.held === 50 && r.then === 49);
  check('aims', await ev(`const o = {}; G.peds.length = 0; for (const [n, x, y] of [['right', 1, 0], ['down', 0, 1], ['left', -1, 0]]) { stick(0, 0, x, y); run(0.6); o[n] = +P.a.toFixed(2); } const cop = makePed('cop', P.x - 180, P.y + 26, {}); G.heat.level = 1; G.heat.v = 1; const want = Math.atan2(26, -180); o.pulled = losClear(P.x, P.y, cop.x, cop.y) ? Math.abs(angDiff(padAim(), want)) < 0.05 : 'hidden'; cop.gone = true; G.peds.length = 0; G.heat.level = 0; G.heat.v = 0; stick(0, 0); return o`), r => r.right === 0 && r.down === 1.57 && Math.abs(r.left) === 3.14 && !!r.pulled);
  if (out) { await ev(`stick(0, 0, 1, -0.4); run(0.4); return 1`); await snap('aim'); await ev(`stick(0, 0); return 1`); }
  check('d-pad', await ev(`const o = {}, w0 = P.weapon; tap('right'); o.weapon = P.weapon !== w0; tap('left'); o.back = P.weapon === w0; const z = S.zoom; hold('up'); run(0.3); hold('up', 0); o.closer = S.zoom > z; hold('down'); run(0.6); hold('down', 0); o.wider = S.zoom < z; S.zoom = 1;
    const v = makeVehicle('sedan', P.x, P.y, 0, { owned: true }); enterVehicle(v); S.music = true; const s0 = carStation(v).key; tap('right'); const s1 = carStation(v).key; tap('left'); o.station = s1 !== s0 && carStation(v).key === s0; run(0.1); updateHud(0.1); o.box = document.getElementById('radioKey').textContent; return o`), r => r.weapon && r.back && r.closer && r.wider && r.station && r.box === '▶');
  await snap('drive');
  // rough ground is felt and a panel is not; Light is half of Full and Off is nothing; the jolt of the setting itself is felt
  check('vibration', await ev(`const o = {}, v = P.veh, sample = () => { RUM.list.length = 0; G.shake = 11; rumbleNow(performance.now()); return +RUM.s.toFixed(2); };
    S.rumble = 2; o.full = sample(); S.rumble = 1; o.light = sample(); S.rumble = 0; o.off = sample(); S.rumble = 2; G.paused = true; o.paused = sample(); G.paused = false; G.shake = 0; return o`), r => r.full === 1 && r.light === 0.5 && r.off === 0 && r.paused === 0);

  // getting in, the starter, hard braking and a fast road are felt, each a little; a light foot and a slow road are not
  check('small vibrations', await ev(`const v = P.veh, o = {}, felt = (sp, thr, set) => { let s = 0, w = 0, n = 0; for (let i = 0; i < 80; i++) { RUM.list.length = 0; G.shake = 0; v.speed = sp; v.vx = sp * Math.cos(v.a); v.vy = sp * Math.sin(v.a); v.in.thr = thr; if (set) set(i); rumbleNow(1e6 + i * 50); s = Math.max(s, RUM.s); w = Math.max(w, RUM.w); if (RUM.w > 0.02) n++; } return [+s.toFixed(2), +w.toFixed(2), n]; };
    const e = W.edges.filter(e => e.kind === 'highway').sort((a, b) => b.len - a.len)[0], q = edgeAt(e, e.len / 2), x = v.x, y = v.y, d0 = S.stats.dist, a = v.a; v.x = q.x; v.y = q.y; v.eng = 1; v.slip = 0; v.boost = 0;
    S.stats.dist = 200; o.brake = felt(330, -1); o.ease = felt(330, -0.4); o.slow = felt(120, 0.5); o.fast = felt(400, 0.5, i => { S.stats.dist = i * 20; });
    v.x = x; v.y = y; v.speed = v.vx = v.vy = 0; v.in.thr = 0; S.stats.dist = d0; const jolt = f => { RUM.list.length = 0; f(); return RUM.list.reduce((m, r) => Math.max(m, r.s, r.w), 0); };
    exitVehicle(); o.enter = jolt(() => enterVehicle(v, 'key')); v.eng = 0; v.key = true; o.starter = jolt(() => engineStart(v)); v.eng = 1; RUM.list.length = 0; return o`), r => r.brake[1] > 0.1 && r.brake[1] <= 0.3 && r.brake[0] <= 0.15 && r.ease[2] === 0 && r.slow[2] === 0 && r.fast[1] > 0.05 && r.fast[1] <= 0.12 && r.fast[2] > 2 && r.fast[2] < 20 && r.enter > 0.1 && r.enter <= 0.35 && r.starter > 0.1 && r.starter <= 0.4);

  // ---- the panels -----------------------------------------------------------------------
  check('pause', await ev(`tap('menu'); stepPad(); settle(); return { kind: UI.panel && UI.panel.kind, foc: foc(), vib: !!document.querySelector('#panel [data-arg="rumble:1"]'), scrolls: document.querySelector('#panel .body').scrollHeight > document.querySelector('#panel .body').clientHeight + 1 }`), r => r.kind === 'pause' && r.foc === 'close:' && r.vib && !(wide && r.scrolls));
  await snap('pause'); await reach('pause');
  check('vibration setting', await ev(`document.querySelector('#panel [data-arg="rumble:1"]').focus(); __fx.length = 0; tap('S'); const f = foc(); stepRumble(performance.now() + 60); const o = S.rumble === 1 && f === 'set:rumble:1' && __fx.length > 0; document.querySelector('#panel [data-arg="rumble:2"]').click(); return o`));
  check('back to the street', await ev(`tap('E'); return !UI.panel && !G.paused`));
  check('held stick waits', await ev(`stick(0, 1); run(0.1); tap('menu'); stepPad(); const f0 = foc(); for (let i = 0; i < 5; i++) stepPad(); const f1 = foc(); stick(0, 0); stepPad(); stick(0, 1); stepPad(); const f2 = foc(); stick(0, 0); stepPad(); settle(); tap('E'); return f0 === f1 && f2 !== f1`));
  check('map button', await ev(`tap('map'); return UI.panel && UI.panel.kind === 'status' && UI.panel.tab === 'map'`));
  check('map pointer', await ev(`stepPad(); settle(); G.waypoint = null; stick(0, 0, 0.6, -0.4); for (let i = 0; i < 25; i++) stepPad(); stick(0, 0); const el = document.getElementById('mapPtr'), on = !!el && !el.hidden; tap('S'); const w = G.waypoint, T0 = UI.mapT, o = { on, set: !!w, at: w && Math.abs((w.x - T0.ox) * T0.m - PAD.map.x) < 1.5 && Math.abs((w.y - T0.oy) * T0.m - PAD.map.y) < 1.5, right: w && w.x > P.x && w.y < P.y }; return o`), r => r.on && r.set && r.at && r.right);
  await snap('map');
  check('pointer clears', await ev(`tap('S'); const gone = !G.waypoint; tap('down'); return gone && document.getElementById('mapPtr').hidden && foc() !== 'BODY'`));
  for (const tab of ['city', 'perks', 'record', 'cards', 'help']) {
    check('tab ' + tab, await ev(`tap('R1'); return UI.panel.tab === '${tab}' && foc() === 'tab:${tab}'`));
    if (tab === 'help') { await snap('help'); check('  scrolls', await ev(`const b = document.querySelector('#panel .body'), t = b.textContent; tap('down'); tap('down'); const y = b.scrollTop; stick(0, 0, 0, 1); for (let i = 0; i < 10; i++) stepPad(); stick(0, 0); return y > 0 && b.scrollTop > y && t.includes('Throttle') && !t.includes('W A S D')`)); }
    await reach(tab);
  }
  check('map button closes', await ev(`settle(); tap('map'); return !UI.panel`));
  const poi = t => `W.pois.find(p => p.type === '${t}')`;
  for (const t of ['contact', 'phone', 'hardware', 'garage', 'modshop', 'dealer', 'clinic', 'chop', 'motel', 'safehouse', 'event', 'race']) {
    const there = await ev(`closeAll(); const p = ${poi(t)}; if (!p) return false; openPoi(p); stepPad(); settle(); return !!UI.panel`);
    if (there === false) { console.log('     (none here)'.padEnd(24), t); continue; }
    if (t === 'contact') await snap('jobs');
    await reach(t);
    check('  back from ' + t, await ev(`stepPad(); settle(); tap('E'); return !UI.panel`));
  }
  // at a door in a car: the place is square, and the car is still the triangle
  check('place or car', await ev(`closeAll(); if (P.veh) exitVehicle(); const p = ${poi('garage')}, v = makeVehicle('sedan', p.x, p.y, 0, { owned: true }); G.vehicles = G.vehicles.filter(u => u === v || dist(u.x, u.y, p.x, p.y) > 200); P.x = p.x; P.y = p.y; enterVehicle(v); P.inT = -9; updateHud(0.1); const o = { says: document.getElementById('prompt').textContent }; tap('W'); run(0.05); o.place = UI.panel && UI.panel.kind; stepPad(); settle(); closeAll(); P.inT = -9; tap('N'); run(0.05); o.out = !P.veh; closeAll(); return o`), r => r.says === '□ Paint & Plates\n△ Get out' && r.place === 'garage' && r.out);
  check('leads', await ev(`openPanel('leads'); stepPad(); settle(); return { n: document.querySelectorAll('#panel [data-act=follow]').length, foc: foc() }`), r => r.n >= 1 && r.foc.startsWith('follow:'));
  await reach('leads');
  check('wardrobe', await ev(`openLook(); stepPad(); settle(); const b = document.querySelector('#panel [data-act=look][data-arg="hat:beanie"]'); b.focus(); tap('S'); stepPad(); return S.look.hat === 'beanie' && foc() === 'look:hat:beanie'`));
  await reach('wardrobe'); await snap('look');
  check('guide', await ev(`closeAll(); openTutorial(); stepPad(); settle(); const t = document.querySelector('#panel .keys').textContent; tap('R1'); const p1 = UI.panel.page; for (let i = 0; i < 9; i++) tap('R1'); const last = !!UI.panel && UI.panel.page; tap('L1'); return { pad: t.includes('Right stick'), p1, last, back: UI.panel.page }`), r => r.pad && r.p1 === 1 && r.last === 5 && r.back === 4);
  await reach('guide');
  check('a perk, again', await ev(`closeAll(); S.perkPts = 5; for (const k in S.perks) S.perks[k] = 0; openPanel('status', null, 'perks'); stepPad(); settle(); document.querySelector('#panel [data-act=perk]').focus(); const id = document.activeElement.dataset.arg; tap('S'); tap('S'); const same = S.perks[id] === 2; tap('S'); stepPad(); const on = foc(); closeAll(); return { same, three: S.perks[id], on }`), r => r.same && r.three === 3 && r.on.startsWith('perk:'));
  await ev(`openPanel('respec', W.home, null, { picks: ['lead'] }); stepPad(); settle(); return true`);
  await reach('respec');
  await ev(`panelAct('reviewperks'); stepPad(); settle(); return true`);
  await reach('review');
  await ev(`closeAll(); openPanel('train', W.home); stepPad(); settle(); return true`);
  await reach('training');
  await ev(`closeAll(); openPanel('bonus'); stepPad(); settle(); return true`);
  await reach('bonus');
  await ev('closeAll(); return true');
  // the card a job opens with: any button; then a job that fails, and its retry
  check('job card', await ev(`const c = W.pois.find(p => p.type === 'contact' && !W.districts[p.d].campaign), o = genOffer('courier', c); startQuest(o, true); stepPad(); const k = UI.panel && UI.panel.kind, t = document.querySelector('#panel .brieffoot').textContent; settle(); tap('W'); return { k, t, gone: !UI.panel, job: !!G.quest }`), r => r.k === 'brief' && r.t === 'Any button to start' && r.gone && r.job);
  check('failed job', await ev(`failQuest('Test.'); for (let i = 0; i < 300 && !UI.panel; i++) run(0.05); stepPad(); settle(); const f = foc(), k = UI.panel && UI.panel.kind; tap('S'); const again = !!G.quest; if (G.quest) failQuest('', true); G.retry = null; closeAll(); return { k, f, again }`), r => r.k === 'retry' && r.f === 'retry:' && r.again);

  // ---- every hint in both hands -----------------------------------------------------------
  check('lock', await ev(`if (P.veh) exitVehicle(); let s; for (let i = 0; i < 20 && !s; i++) { if (i) { const w = W.spots[i * 31 % W.spots.length]; P.x = w.x; P.y = w.y; G.cam.x = P.x; G.cam.y = P.y; run(0.5); } s = W.spots.find(q => q.v && !q.v.gone && locked(q.v) && q.v.t.value < 600); } if (!s) return 'no parked car'; const v = s.v; G.peds.length = 0; P.x = v.x + Math.sin(v.a) * 26; P.y = v.y - Math.cos(v.a) * 26; updateHud(0.1); const says = document.getElementById('prompt').textContent; let n = 0; __fx.length = 0;
    while (!P.veh && n < 30) { Object.assign(IN.hit, tap('N')); step(1 / 60); IN.hit = {}; stepRumble(performance.now()); n++; } return { says, n, in: P.veh === v, felt: __fx.length > 2 }`), r => r.says && r.says.startsWith('△ Pick the lock') && r.in && r.felt);
  check('kinds', await ev(`const o = {}; for (const id of ['Xbox 360 Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)', '057e-2009-Pro Controller', '054c-09cc-Wireless Controller', 'DualSense Wireless Controller Extended Gamepad']) { PAD.kind = padKind(id); o[id.slice(0, 14)] = (pb('N') + ' ' + pb('R2') + ' ' + pb('map')).replaceAll(PB_MARK, ''); } PAD.kind = 'ps'; return o`), r => Object.values(r).join() === 'Y RT View,X ZR −,△ R2 Share,△ R2 Create');
  check('back to the keys', await ev(`tap('L3'); stepPad(); const was = IN.pad; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' })); G.time += 1; if (P.veh) { P.veh.vx = P.veh.vy = P.veh.speed = 0; P.veh.eng = 0; } updateHud(0.1); return { was, now: IN.pad, says: document.getElementById('prompt').textContent, cls: document.body.className }`), r => r.was && !r.now && /^(W or X|X) — /.test(r.says) && !r.cls.includes('pad'));
  check('mouse means it', await ev(`tap('L3'); const mv = (x, y) => document.getElementById('cv').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: x, movementY: y })), o = {}; mv(30, 0); o.busy = IN.pad; PAD.t -= 2000; mv(3, 2); o.knock = IN.pad; mv(15, 8); mv(20, 4); o.moved = IN.pad; return o`), r => r.busy && r.knock && !r.moved);
  check('unplugged', await ev(`tap('L3'); __pads = []; stepPad(); const o = { pad: IN.pad, kind: UI.panel && UI.panel.kind, held: IN.pd.thr }; closeAll(); __pads = [PD]; stepPad(); tap('L3'); o.again = IN.pad; return o`), r => !r.pad && r.kind === 'pause' && !r.held && r.again);
  check('quits', await ev(`tap('menu'); stepPad(); settle(); document.querySelector('#panel [data-act=quit]').focus(); tap('S'); stepPad(); return { state: G.state, foc: foc() }`), r => r.state === 'title' && r.foc === 'btnContinue');
  const errs = await evaluate('JSON.stringify(__err)');
  if (errs !== '[]') fails++;
  console.log('errors:', errs, fails ? '· ' + fails + ' FAILED' : '· all checks pass');
};
