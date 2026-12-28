// node tools/drive.mjs tools/perks.mjs [--w 390 --h 844 --mobile]
// Freeze the game between checks. Run physics on an empty straight with a chosen surface.
export default async ({ evaluate, logs }) => {
  const check = async (label, body) => {
    const ok = await evaluate(`(() => { ${body} })()`);
    if (ok !== true) throw new Error(label + ': ' + JSON.stringify(ok));
    console.log('ok  ', label);
  };
  await evaluate(`frame = () => {}; askLead = () => {}; startGame('harbor'); closePanel(); S.intro = 1;
    window.press = (act, arg) => {
      const b = [...document.querySelectorAll('#panel button:not(:disabled)')].find(e => e.dataset.act === act && (arg == null || arg === e.dataset.arg));
      if (!b) throw new Error('No button ' + act + ' ' + arg); b.click();
    };
    window.fitsPanel = () => [...document.querySelectorAll('#panel, #panel .body, #panel footer, .perks, .trades')].every(e => e.scrollWidth <= e.clientWidth + 1);
    window.house = () => openPanel('safehouse', W.home); 1`);
  await check('old save and collection rewards', `
    const old = readSave(); old.perks.lead = 2; old.perkPts = 1;
    for (const k in old.perks) if (PERKS[k].cost > 1) delete old.perks[k];
    for (const k of ['perkGoals','trained','respecs','windDay','bonuses']) delete old[k];
    for (const {c} of cardsHere().slice(0,3)) old.cards[c.id] = 1;
    old.medals[W.events[0].id] = { medal: 3, best: 1 };
    startGame('harbor', old);
    if (S.perkPts !== 3 || S.perks.lead !== 2 || S.perks.quick !== 0 || S.trained !== 0) return false;
    startGame('harbor', readSave()); if (S.perkPts !== 3) return false;
    const before = S.perkPts; for (const {c} of cardsHere()) S.cards[c.id] = 1;
    for (const e of W.events.slice(0,3)) S.medals[e.id] = { medal: 3, best: 1 };
    awardPerkGoals(); awardPerkGoals(); return S.perkPts === before + 2 && S.perkGoals.length === 4;`);
  await check('training price, limits and cancellation', `
    S.cash = 50000; house(); press('train'); press('close');
    if (S.cash !== 50000 || S.trained || !fitsPanel()) return false;
    G.heat.level = 1; if (trainPoint(W.home)) return false; G.heat.level = 0;
    for (const left of [45000,30000,0]) { press('train'); press('trainpoint'); if (S.cash !== left) return false; }
    closePanel(); S.cash = 50000; return !trainPoint(W.home) && S.perkPts === 8 && readSave().trained === 3;`);
  await check('categories, costs, maximum and prerequisites', `
    openPanel('status', null, 'perks');
    for (const trade of [...TRADES,'Earn']) { press('trade', trade); if (!fitsPanel()) return trade; }
    press('trade','Driver'); if (buyPerk('getaway')) return false;
    press('perk','rally'); press('perk','getaway'); closePanel();
    return S.perkPts === 2 && !buyPerk('rally') && !buyPerk('stunt') && !buyPerk('master') && perkSpent(S.perks) === 8;`);
  await check('draft, undo, cancel and confirm', `
    house(); press('respec'); press('trade','Enforcer'); press('pickperk','tough'); press('pickperk','quick'); press('undoperk');
    if (P.maxHp !== 100 || S.perkPts !== 2 || !fitsPanel()) return false;
    press('reviewperks'); press('close'); if (S.respecs || !S.perks.getaway) return false;
    press('respec'); press('trade','Enforcer'); press('pickperk','tough'); press('pickperk','backup'); press('reviewperks'); press('editperks'); press('reviewperks');
    if (!fitsPanel()) return false; press('applyperks');
    if (P.maxHp !== 125 || S.cash !== 50000 || S.perkPts !== 7 || S.perks.getaway) return false;
    press('respec'); press('reviewperks'); press('applyperks'); closePanel();
    return P.hp === 100 && P.maxHp === 100 && S.cash === 49000 && S.perkPts === 10 && S.respecs === 2 && P.weapon === 'fist';`);
  await check('backup, ammo and quick draw after booking', `
    clearStreets(); buyPerk('backup'); buyPerk('quick'); P.deadKind = 'bust'; respawn(); clearStreets();
    P.cd = 0; tryFire(0); tryFire(0);
    if (P.weapon !== 'pistol' || P.cd !== 1 || G.bullets.length !== 1 || S.ammo.pistol) return false;
    S.weapons.smg = true; S.ammo.smg = 5; S.ammo.pistol = 1; P.cd = 0; tryFire(0);
    if (P.weapon !== 'smg' || S.ammo.pistol !== 0) return false;
    P.weapon = 'pistol'; S.ammo.smg = 0; startQuest(genOffer('hit', W.districts[W.starter].pois.contact[0]));
    P.cd = 0; tryFire(0); if (ammoFor('pistol') !== 35) return false;
    failQuest('', true); return hasWeapon('pistol') && backupReady('pistol') && !S.weapons.pistol;`);
  await check('armour and daily second wind', `
    S.perkPts = 20; buyPerk('wind'); buyPerk('bullet'); G.heat.v = G.heat.level = 0; clearStreets();
    G.time += 11; P.armor = 0; stepPlayer(0.5); if (P.armor !== 1) return P.armor;
    hurtPlayer(999); if (P.hp !== 25 || P.dead || readSave().windDay !== S.day) return false;
    G.time += 2; hurtPlayer(999); if (!P.dead) return false;
    respawn(); S.day++; G.time += 2; hurtPlayer(999); return P.hp === 25 && !P.dead;`);
  await check('hotwire and unseen vehicle swap', `
    clearStreets(); G.god = true; buyPerk('hotwire'); buyPerk('ghost');
    const v = makeVehicle('sedan', P.x, P.y, 0, { parked: true, spot: 0 }); pickLock(v);
    if (P.veh !== v || G.pick) return false;
    G.heat.v = G.heat.level = 0; addHeat(3); exitVehicle(); enterVehicle(v);
    if (G.heat.level !== 3) return false; exitVehicle();
    enterVehicle(makeVehicle('van', P.x, P.y, 0, { owned: true })); exitVehicle();
    enterVehicle(makeVehicle('truck', P.x, P.y, 0, { owned: true })); exitVehicle();
    return G.heat.level === 2;`);
  await check('scrap drops only once per wreck', `
    buyPerk('scrap'); clearStreets(); const chance = rnd.chance; rnd.chance = () => true;
    try { const v = makeVehicle('sedan', P.x, P.y, 0); damageVehicle(v,999,'player'); damageVehicle(v,999,'player');
      return G.pickups.length === 1 && G.pickups[0].k === 'ammo';
    } finally { rnd.chance = chance; }`);
  await check('mastermind deferral and single payout', `
    G.heat.v = G.heat.level = 0; buyPerk('master'); clearStreets();
    const d = W.districts[W.starter]; startQuest(genOffer('courier', d.pois.contact[0], { big: true })); finishQuest();
    const before = S.perkPts; if (readSave().bonuses !== 1) return false;
    G.time += 3; step(1/60); if (UI.panel?.kind !== 'bonus') return false; press('close');
    openPanel('status', null, 'perks'); press('bonus'); press('reward','point'); closePanel();
    return S.perkPts === before + 1 && !claimBonus('cash') && readSave().bonuses === 0;`);
  await check('boost across every vehicle, off-road, repairs and jumps', `
    clearStreets(); S.perks = emptyBuild(); S.perkPts = 30; buyPerk('rally'); buyPerk('repair'); buyPerk('stunt'); buyPerk('getaway');
    const old = [surfaceAt,vehWorld,vehProps,vehRamps]; vehWorld = vehProps = vehRamps = () => {};
    try {
      for (const type of Object.keys(VTYPES)) {
        const v = P.veh = makeVehicle(type,0,0,0); surfaceAt = () => v.t.boat ? 3 : 0;
        v.in.thr = 1; v.in.nos = true; stepVehicle(v,0.05);
        if (!hasBoost(v) || tankLevel(v) >= 1 || v.up.nos || (!v.t.pedal && !v.boost)) return type;
      }
      surfaceAt = () => 1;
      const drive = rally => { S.perks.rally = rally; const v = P.veh = makeVehicle('sedan',0,0,0); v.in.thr = 1; damageVehicle(v,30,'env'); for (let i=0;i<500;i++) stepVehicle(v,1/60); return v; };
      const a = drive(0), b = drive(1);
      if (a.speed >= b.speed || b.hp <= b.maxHp - 30) return false;
      damageVehicle(b,1,'env'); if (b.cleanDrive !== 0) return false;
      b.jump = { x0: 0, y0: 0, r: { need: Infinity } }; stuntLanded(b,true); b.jump = null; stepVehicle(b,0.01);
      if (!b.boost) return false; G.time += 3; stepVehicle(b,0.01); return !b.boost;
    } finally { [surfaceAt,vehWorld,vehProps,vehRamps] = old; }`);
  if (logs.length) throw new Error(logs.join('\n'));
};
