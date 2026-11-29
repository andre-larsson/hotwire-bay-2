'use strict';
// ---------------------------------------------------------------------------
// Progression: cash, reputation and rank, perks, district control, the
// garage, car upgrades, prices, daily income, saving.
// ---------------------------------------------------------------------------
const RANKS = [[0, 'Nobody'], [120, 'Errand Runner'], [300, 'Wheelman'], [550, 'Hustler'], [900, 'Fixer'], [1350, 'Enforcer'], [1900, 'Lieutenant'], [2600, 'Underboss'], [3500, 'Boss'], [4600, 'Kingpin'], [6000, 'County Legend'], [7800, 'Owner of the Coast']];
const PERKS = {
  tough: { name: 'Thick Skin',    desc: '+25 max health' },
  lead:  { name: 'Lead Foot',     desc: '+6% acceleration and top speed' },
  gear:  { name: 'Gearhead',      desc: 'Your car takes 15% less damage' },
  sharp: { name: 'Sharpshooter',  desc: '+12% weapon damage' },
  deep:  { name: 'Deep Pockets',  desc: '+8% job pay, fatter cash and ammo drops' },
  low:   { name: 'Low Profile',   desc: 'Heat fades 20% faster' },
  run:   { name: 'Road Legs',     desc: 'Faster on foot and in the water, longer sprint and breath' },
  talk:  { name: 'Silver Tongue', desc: 'Shops, garages and clinics charge 10% less' },
  show:  { name: 'Showboat',      desc: '+20% style points from drifts, jumps and near misses' },
};
const UPGRADES = {
  eng:  { name: 'Engine',  desc: '+7% top speed and +9% acceleration', price: 900 },
  tire: { name: 'Tires',   desc: '+10% grip', price: 600 },
  arm:  { name: 'Plating', desc: '+25% bodywork', price: 700 },
  nos:  { name: 'Nitro',   desc: 'A boost on Shift. Style chains refill it. More levels, bigger tank', price: 1500 },
};
const DEALER_STOCK = [['compact', 1], ['sedan', 1], ['pickup', 1], ['suv', 2], ['buggy', 3], ['muscle', 3], ['bike', 4], ['sports', 5], ['super', 8]];
const SAFE_PRICE = [0, 2500, 5000, 8000, 12000, 16000, 21000, 27000, 34000, 42000, 50000, 60000];
const GARAGE_MAX = 8;
const SAVE_KEY = 'hotwire-bay-2-save-v1';

function newSave(seedText) {
  return { v: 1, seed: seedText, cash: 200, xp: 0, rank: 1, perkPts: 0, perks: { tough: 0, lead: 0, gear: 0, sharp: 0, deep: 0, low: 0, run: 0, talk: 0, show: 0 },
    weapons: {}, ammo: { pistol: 0, smg: 0, shotgun: 0, grenade: 0, rifle: 0, launcher: 0 }, hp: 100, armor: 0, weapon: 'fist', districts: [], safe: [], garage: [], tapes: [], jumps: [], clock: 480, day: 1,
    stats: { jobs: 0, failed: 0, kills: 0, stolen: 0, jacked: 0, sold: 0, dist: 0, sea: 0, kos: 0, busts: 0, escapes: 0, earned: 0, wrecked: 0, smashed: 0, style: 0, bestChain: 0, air: 0, helis: 0, wins: 0, heists: 0, fares: 0 },
    tips: {}, won: false, chopN: 0, sound: true, music: true, station: 0, depth: true };
}
let S = newSave('');
function initProgress() {
  const fresh = newSave('');
  for (const k in fresh) if (S[k] == null) S[k] = fresh[k];
  for (const k in fresh.perks) if (S.perks[k] == null) S.perks[k] = 0;
  for (const k in fresh.stats) if (S.stats[k] == null) S.stats[k] = 0;
  for (const k in fresh.ammo) if (S.ammo[k] == null) S.ammo[k] = 0;
  for (const d of W.districts) { if (!S.districts[d.id]) S.districts[d.id] = { inf: 0, owned: false }; if (S.safe[d.id] == null) S.safe[d.id] = d.id === W.starter; }
  for (let i = 0; i < W.tapes.length; i++) S.tapes[i] = S.tapes[i] ? 1 : 0;
  for (let i = 0; i < W.ramps.length; i++) S.jumps[i] = S.jumps[i] ? 1 : 0;
  P.maxHp = 100 + 25 * S.perks.tough;
  G.depthK = S.depth ? 1 : 0;
}
const price = n => Math.max(0, Math.round(n * (1 - 0.1 * S.perks.talk) / 5) * 5);
const rankName = () => RANKS[S.rank - 1][1];
function addCash(n) { S.cash += n; if (n > 0) S.stats.earned += n; }
function addXp(n) {
  S.xp += n;
  while (S.rank < RANKS.length && S.xp >= RANKS[S.rank][0]) {
    S.rank++; S.perkPts++;
    const got = Object.keys(QT).filter(t => QT[t].rank === S.rank).map(t => QT[t].label).concat(WORDER.filter(w => WEAPONS[w].rank === S.rank).map(w => WEAPONS[w].name), DEALER_STOCK.filter(d => d[1] === S.rank).map(d => VTYPES[d[0]].name + ' at the dealer'));
    banner('RANK ' + S.rank, rankName() + ' · +1 perk point' + (got.length ? ' · unlocked: ' + got.join(', ') : ''), 'sign');
    sfx('rank');
  }
}
function buyPerk(id) { if (S.perkPts < 1 || S.perks[id] >= 3) return false; S.perkPts--; S.perks[id]++; if (id === 'tough') { P.maxHp += 25; P.hp += 25; } sfx('cash'); saveGame(); return true; }
function spend(cost) { if (S.cash < cost) { sfx('dry'); return false; } S.cash -= cost; sfx('cash'); return true; }

// ---- cars you keep ----------------------------------------------------------
const upPrice = (v, id) => price(UPGRADES[id].price * (v.up[id] + 1) * (v.t.value > 1400 ? 1.5 : 1));
function buyUpgrade(v, id) {
  if (v.up[id] >= 3 || !spend(upPrice(v, id))) return false;
  v.up[id]++;
  if (id === 'arm') { const k = v.hp / v.maxHp; v.maxHp = v.t.hp * (1 + 0.25 * v.up.arm); v.hp = v.maxHp * k; }
  if (id === 'nos') v.nitro = 1;
  return true;
}
const carRecord = v => ({ type: v.type, color: v.color, up: Object.assign({}, v.up), hp: Math.max(1, Math.round(v.hp)) });
function storeCar(v) {
  if (S.garage.length >= GARAGE_MAX || v.t.boat || isCop(v) || v.q) return false;
  S.garage.push(carRecord(v));
  if (P.veh === v) exitVehicle();
  v.gone = true; sfx('door'); saveGame();
  return true;
}
function takeCar(i, poi) {
  const r = S.garage[i];
  if (!r) return null;
  S.garage.splice(i, 1);
  const tx = -poi.ny, ty = poi.nx, v = makeVehicle(r.type, poi.rx + tx * 30, poi.ry + ty * 30, Math.atan2(ty, tx), { color: r.color, up: r.up, hp: r.hp, parked: true, owned: true });
  saveGame();
  return v;
}

function dailyIncome() {
  let sum = 0;
  for (const d of W.districts) if (S.districts[d.id].owned) sum += 350 + 250 * d.tier;
  S.chopN = 0; G.hotType = rnd.pick(['sedan', 'compact', 'pickup', 'van', 'sports', 'taxi', 'truck', 'muscle', 'suv', 'bike']);
  for (const o of G.broken) o.dead = false;
  G.broken.length = 0;
  if (sum) { addCash(sum); toast('Morning take from your districts: ' + fmtCash(sum)); sfx('cash'); }
}
function chopValue(v) { return v.t.value && !v.t.boat ? Math.round(v.t.value * (0.4 + 0.6 * v.hp / v.maxHp) * (v.type === G.hotType ? 2.5 : 1) * (1 + 0.1 * (v.up.eng + v.up.tire + v.up.arm + v.up.nos)) / 5) * 5 : 0; }

function saveGame() {
  if (G.state !== 'play') return;
  S.clock = G.clock; S.hp = P.hp; S.armor = P.armor; S.weapon = P.weapon;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage may be unavailable */ }
}
function readSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v === 1 && s.seed ? s : null; } catch (e) { return null; }
}
function wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing to remove */ } }
