'use strict';
// Basic perks keep their old save keys and have three ranks. Specialties are learned once.
// The last perk in each trade needs four points in other perks in that trade.
const TRADES = ['Driver', 'Enforcer', 'Hustler'];
const basicPerk = (trade, name, desc) => ({ trade, name, desc, cost: 1, max: 3 });
const specialty = (trade, cost, name, desc) => ({ trade, name, desc, cost, max: 1 });
const PERKS = {
  lead: basicPerk('Driver', 'Lead Foot', '+6% acceleration and top speed in every vehicle'),
  gear: basicPerk('Driver', 'Gearhead', 'Your vehicle takes 15% less damage'),
  show: basicPerk('Driver', 'Showboat', '+20% style points from drifts, jumps and near misses'),
  rally: specialty('Driver', 2, 'Rally Driver', 'Cut the off-road speed penalty in half.'),
  stunt: specialty('Driver', 3, 'Stunt Driver', 'Land a jump for two seconds of extra speed and acceleration.'),
  repair: specialty('Driver', 3, 'Field Repairs', 'Drive for six seconds without damage to start repairing 2% of your vehicle per second.'),
  getaway: specialty('Driver', 4, 'Getaway Artist', 'A two-second boost in every vehicle. Extends fitted nitro and bicycle sprints too.'),

  tough: basicPerk('Enforcer', 'Thick Skin', '+25 maximum health'),
  sharp: basicPerk('Enforcer', 'Sharpshooter', '+12% weapon damage'),
  run: basicPerk('Enforcer', 'Road Legs', 'Move 7% faster on foot and in water. Sprint and hold your breath longer'),
  backup: specialty('Enforcer', 2, 'Always Armed', 'Keep a backup pistol even after a bust. When the ammo runs out it fires one shot per second.'),
  quick: specialty('Enforcer', 2, 'Quick Draw', 'Switch to a loaded gun on the last shot. In a vehicle, draw a gun you can fire from the seat.'),
  wind: specialty('Enforcer', 3, 'Second Wind', 'Survive a fatal hit with 25 health once per day.'),
  bullet: specialty('Enforcer', 4, 'Bulletproof', 'After ten seconds out of combat, recover 2 armour per second.'),

  deep: basicPerk('Hustler', 'Deep Pockets', '+8% job pay and bigger cash and ammo drops'),
  low: basicPerk('Hustler', 'Low Profile', 'Heat fades 20% faster'),
  talk: basicPerk('Hustler', 'Silver Tongue', 'Shops, garages and clinics charge 10% less'),
  hotwire: specialty('Hustler', 2, 'Hotwire', 'Pick any parked car’s lock in one press. Alarms still work.'),
  scrap: specialty('Hustler', 2, 'Scrap Collector', 'One in three vehicles you wreck drops cash or ammo.'),
  ghost: specialty('Hustler', 3, 'Ghost', 'Change vehicles unseen to lose one heat light, once per chase.'),
  master: specialty('Hustler', 4, 'Mastermind', 'Each contact’s big job earns a choice of $3,000 or one perk point.'),
};
const emptyBuild = () => Object.fromEntries(Object.keys(PERKS).map(id => [id, 0]));
const perkSpent = (build, trade) => Object.keys(PERKS).reduce((sum, id) => {
  const p = PERKS[id];
  return sum + (!trade || p.trade === trade ? build[id] * p.cost : 0);
}, 0);
const needsTrade = (build, p) => p.cost === 4 && perkSpent(build, p.trade) < 4;
function canLearn(build, points, id) {
  const p = PERKS[id];
  return !!p && build[id] < p.max && points >= p.cost && !needsTrade(build, p);
}
function equipBuild(build) {
  const max = 100 + 25 * build.tough;
  P.hp = clamp(P.hp + max - P.maxHp, 1, max);
  P.maxHp = max;
  const arm = build.backup && !S.perks.backup;
  S.perks = build;
  if (P.weapon === 'pistol' && !hasWeapon('pistol')) P.weapon = 'fist';
  if (arm && WEAPONS[P.weapon].melee) P.weapon = 'pistol';
}
function buyPerk(id) {
  if (!canLearn(S.perks, S.perkPts, id)) return false;
  S.perkPts -= PERKS[id].cost;
  equipBuild({ ...S.perks, [id]: S.perks[id] + 1 });
  sfx('cash'); saveGame(); return true;
}

// The safehouse edits a draft. Replay the picks at confirmation so the price and prerequisites
// cannot go stale. Backing out of the panel discards the whole draft, including the fee.
const perkPrices = [5000, 15000, 30000];
const respecCost = () => S.respecs ? 1000 : 0;
const perkHome = poi => poi?.type === 'safehouse' && S.safe[poi.d] && !G.quest && !G.retry && !G.heat.v && !G.heat.level && !P.dead;
function trainPoint(poi) {
  const price = perkPrices[S.trained];
  if (!perkHome(poi) || !price || !spend(price)) return false;
  S.trained++; S.perkPts++; saveGame(); return true;
}
function draftBuild(picks) {
  const build = emptyBuild();
  let points = S.perkPts + perkSpent(S.perks);
  for (const id of picks) {
    if (!canLearn(build, points, id)) return null;
    build[id]++; points -= PERKS[id].cost;
  }
  return { build, points, changed: Object.keys(PERKS).some(id => build[id] !== S.perks[id]) };
}
function confirmBuild(poi, picks) {
  const draft = draftBuild(picks);
  if (!perkHome(poi) || !perkSpent(S.perks) || !draft?.changed || !spend(respecCost())) return false;
  S.perkPts = draft.points; S.respecs++; equipBuild(draft.build); saveGame(); return true;
}

// Check the collection itself on load too, so older saves receive their rewards exactly once.
function perkGoals() {
  const gold = W.events.filter(e => medalOf(e).medal === 3).length, cards = cardsGot();
  return [
    ['gold', 'Gold medals', gold, 1], ['triple', 'Gold medals', gold, 3],
    ['photos', 'Postcards', cards, 3], ['rack', 'Postcards', cards, cardsHere().length],
  ];
}
function awardPerkGoals() {
  const earned = [];
  for (const [key, title, count, goal] of perkGoals()) {
    if (goal && count >= goal && !S.perkGoals.includes(key)) { S.perkGoals.push(key); S.perkPts++; earned.push(title); }
  }
  if (earned.length) toastCalm([...new Set(earned)].join(' and ') + ' · +' + earned.length + ' perk point' + (earned.length === 1 ? '' : 's'), true);
}
function claimBonus(kind) {
  if (!S.bonuses || !['cash', 'point'].includes(kind)) return false;
  S.bonuses--;
  if (kind === 'cash') addCash(3000); else S.perkPts++;
  sfx('cash'); saveGame(); return true;
}
