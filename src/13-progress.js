'use strict';
// ---------------------------------------------------------------------------
// Progression: cash, reputation and rank, perks, district control and what
// it is worth, the garage, car upgrades, prices, daily income, medals, saving.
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
const DEALER_STOCK = [['scooter', 1], ['compact', 1], ['sedan', 1], ['pickup', 1], ['ecity', 2], ['suv', 2], ['dirtbike', 2], ['buggy', 3], ['muscle', 3], ['epickup', 3], ['cruiser', 4], ['bike', 4], ['sports', 5], ['esedan', 6], ['super', 8]];
const SAFE_PRICE = [0, 2500, 5000, 8000, 12000, 16000, 21000, 27000, 34000, 42000, 50000, 60000];
const GARAGE_MAX = 8;
const FULL_DAY = 900;   // game minutes on the street that earn the whole morning take
const MEDALS = [null, { name: 'Bronze', cash: 500, xp: 30 }, { name: 'Silver', cash: 1500, xp: 60 }, { name: 'Gold', cash: 4000, xp: 120 }];
const SAVE_KEY = 'hotwire-bay-2-save-v1';

// The player's look (see `figure` in 07-scene.js) lives in the save. The last one worn is also kept under
// its own key, so a new county starts with it.
const LOOK_KEY = 'hotwire-bay-2-look-v1';
function lastLook() { try { return JSON.parse(localStorage.getItem(LOOK_KEY)) || {}; } catch (e) { return {}; } }
function keepLook() { try { localStorage.setItem(LOOK_KEY, JSON.stringify(S.look)); } catch (e) { /* storage may be unavailable */ } saveGame(); }
function randomLook() {
  Object.assign(S.look, { build: rnd.pick(Object.keys(BUILDS)), skin: rnd.pick(SKIN), hair: rnd.pick(HAIRS), hairCol: rnd.pick(HAIR), hat: rnd.pick(HATS), hatCol: rnd.pick(CLOTH), top: rnd.pick(TOPS), topCol: rnd.pick(CLOTH), inner: rnd.pick(CLOTH), legs: rnd.pick(LEGS), shoes: rnd.pick(SHOES), beard: rnd.pick(['none', 'none', 'stubble', 'tache', 'full']), specs: rnd.pick(['none', 'none', 'glasses', 'shades']) });
}
function newSave(seedText, grain = 'full') {
  return { v: 1, seed: seedText, cash: 200, xp: 0, rank: 1, perkPts: 0, perks: { tough: 0, lead: 0, gear: 0, sharp: 0, deep: 0, low: 0, run: 0, talk: 0, show: 0 },
    weapons: {}, ammo: { pistol: 0, smg: 0, shotgun: 0, grenade: 0, rifle: 0, launcher: 0 }, hp: 100, armor: 0, weapon: 'fist', districts: [], safe: [], garage: [], tapes: [], jumps: [], medals: {}, champ: false, clock: 480, day: 1, awake: 0,
    stats: { jobs: 0, failed: 0, kills: 0, stolen: 0, jacked: 0, sold: 0, dist: 0, sea: 0, kos: 0, busts: 0, escapes: 0, earned: 0, wrecked: 0, smashed: 0, style: 0, bestChain: 0, air: 0, helis: 0, wins: 0, heists: 0, fares: 0, events: 0 },
    campaign: { rehearsed: false, qualified: false, listed: false, contract: null, focus: null }, tips: {}, intro: 0, look: null, won: false, chopN: 0, sound: true, music: true, radioVol: 4, fxVol: 4, satnav: true, rumble: 2, trig: 2, lights: true, tilt: false, navPad: false, padFx: 0, padVol: 4, depth: true, zoom: 1, grain, fog: '', saltmere: 0, cards: {}, cardNew: {},
    talk: { ep: {}, heard: {}, breaks: 0, owe: false } };   // Bay Talk's long-form pieces: the part of each serial heard last, and how often each piece was heard; the ad breaks heard, and whether the small print is owed
}
let S = newSave('');
function initProgress() {
  const fresh = newSave('');
  if (S.awake == null) S.awake = S.day > 1 ? FULL_DAY : 0;   // a save from before the take depended on it
  S.look = Object.assign(defaultLook(), lastLook(), S.look);   // a new save starts with the look you last wore
  if (S.intro == null) S.intro = 1;                          // a save from before the first day existed has no use for it
  for (const k in fresh) if (S[k] == null) S[k] = fresh[k];
  for (const k in fresh.perks) if (S.perks[k] == null) S.perks[k] = 0;
  for (const k in fresh.stats) if (S.stats[k] == null) S.stats[k] = 0;
  for (const k in fresh.ammo) if (S.ammo[k] == null) S.ammo[k] = 0;
  for (const d of W.districts) { if (!S.districts[d.id]) S.districts[d.id] = { inf: 0, owned: false }; if (S.safe[d.id] == null) S.safe[d.id] = d.id === W.starter; }
  for (let i = 0; i < W.tapes.length; i++) S.tapes[i] = S.tapes[i] ? 1 : 0;
  for (let i = 0; i < W.ramps.length; i++) S.jumps[i] = S.jumps[i] ? 1 : 0;
  P.maxHp = 100 + 25 * S.perks.tough;
  initCampaign(); countHolds(); initFog();
  G.depthK = S.depth ? 1 : 0;
  setPaperGrain(S.grain);
}

// ---- fog on the map ---------------------------------------------------------------
// The county is cut into FOG_CELL px cells. A cell clears for good once the player has been near it: within
// the screen's half-diagonal, or FOG_NEAR px if that is more. FOG.seen holds a byte per cell, and the save
// holds the same as bits in base64 (S.fog). A new game, or a save from before the fog, starts with the home
// district and every district it holds clear. FOG.ver goes up with each cell cleared, so the map and the
// radar know when to draw their fog again (fogLayer in 06-render.js).
const FOG_CELL = 80, FOG_NEAR = 1000;
let FOG = { w: 1, h: 1, seen: new Uint8Array(1), ver: 0, t: 0 };
function initFog() {
  const w = Math.ceil(W.PW / FOG_CELL), h = Math.ceil(W.PH / FOG_CELL), n = w * h;
  FOG = { w, h, seen: new Uint8Array(n), ver: 1, t: 0 };
  let ok = false;
  if (S.fog) try { const b = atob(S.fog); if (b.length === (n + 7) >> 3) { for (let i = 0; i < n; i++) FOG.seen[i] = (b.charCodeAt(i >> 3) >> (i & 7)) & 1; ok = true; } } catch (e) { /* a damaged string: start again */ }
  if (!ok) for (const d of W.districts) if (d.id === W.starter || S.districts[d.id].owned) clearFog((d.x0 + d.x1) / 2 * TILE, (d.y0 + d.y1) / 2 * TILE, Math.hypot(d.x1 - d.x0, d.y1 - d.y0) / 2 * TILE + FOG_CELL);
}
function clearFog(x, y, r) {
  const C = FOG_CELL, x0 = Math.max(0, Math.floor((x - r) / C)), x1 = Math.min(FOG.w - 1, Math.floor((x + r) / C)), y0 = Math.max(0, Math.floor((y - r) / C)), y1 = Math.min(FOG.h - 1, Math.floor((y + r) / C));
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const i = cy * FOG.w + cx;
    if (!FOG.seen[i] && Math.hypot((cx + 0.5) * C - x, (cy + 0.5) * C - y) < r) { FOG.seen[i] = 1; FOG.ver++; }
  }
}
function stepFog(dt) { FOG.t -= dt; if (FOG.t > 0) return; FOG.t = 0.25; clearFog(P.x, P.y, Math.max(FOG_NEAR, G.viewR)); }
const fogSeen = (x, y) => FOG.seen[clamp(Math.floor(y / FOG_CELL), 0, FOG.h - 1) * FOG.w + clamp(Math.floor(x / FOG_CELL), 0, FOG.w - 1)] === 1;
function fogSave() {
  let s = '';
  for (let i = 0; i < FOG.seen.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (FOG.seen[i + k]) b |= 1 << k; s += String.fromCharCode(b); }
  S.fog = btoa(s);
}
// ---- what holding a district is worth: see perk and perkText in DKIND -----------
let HOLD = {};
function countHolds() { HOLD = {}; for (const d of W.districts) if (S.districts[d.id].owned) HOLD[d.key] = (HOLD[d.key] || 0) + 1; }
const holds = key => HOLD[key] || 0;
const garageMax = () => GARAGE_MAX + 4 * holds('farm');
const chopMax = () => 3 + 3 * holds('industrial');
const takeOf = d => 350 + 250 * d.tier;
const price = n => Math.max(0, Math.round(n * Math.max(0.4, 1 - 0.1 * S.perks.talk - 0.1 * holds('commercial')) / 5) * 5);
// Hardware prices: the quarry town sells anything that goes bang, and armour, at half price.
const gearPrice = (id, n) => price(n * ((id === 'grenade' || id === 'launcher' || id === 'armor') && holds('mining') ? 0.5 : 1));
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
  if (v.up[id] >= 3 || v.t.pedal || (id === 'nos' && v.t.ev) || !spend(upPrice(v, id))) return false;
  v.up[id]++;
  if (id === 'arm') { const k = v.hp / v.maxHp; v.maxHp = v.t.hp * (1 + 0.25 * v.up.arm); v.hp = v.maxHp * k; }
  if (id === 'nos') v.nitro = 1;
  return true;
}
const carRecord = v => ({ type: v.type, color: v.color, up: Object.assign({}, v.up), hp: Math.max(1, Math.round(v.hp)), radio: v.radio || '' });
function storeCar(v) {
  if (S.garage.length >= garageMax() || v.t.boat || isCop(v) || v.q) return false;
  S.garage.push(carRecord(v));
  if (P.veh === v) exitVehicle();
  v.gone = true; sfx('door'); saveGame();
  return true;
}
function takeCar(i, poi) {
  const r = S.garage[i];
  if (!r) return null;
  S.garage.splice(i, 1);
  const tx = -poi.ny, ty = poi.nx, v = makeVehicle(r.type, poi.rx + tx * 30, poi.ry + ty * 30, Math.atan2(ty, tx), { color: r.color, up: r.up, hp: r.hp, radio: r.radio || '', parked: true, owned: true });
  saveGame();
  return v;
}

// The morning take is for time spent on the street. S.awake counts played minutes only, so the hours
// skipped by sleeping or by waking up in a clinic earn nothing, and resting twice does not pay twice.
function dailyIncome() {
  const k = clamp(S.awake / FULL_DAY, 0, 1);
  let full = 0;
  for (const d of W.districts) if (S.districts[d.id].owned) full += takeOf(d);
  const sum = Math.round(full * k / 5) * 5;
  S.awake = 0;
  S.chopN = 0; G.hotType = rnd.pick(['sedan', 'compact', 'pickup', 'van', 'sports', 'taxi', 'truck', 'muscle', 'suv', 'bike', 'ecity', 'esedan', 'epickup', 'cruiser', 'scooter']);
  for (const o of G.broken) o.dead = false;
  G.broken.length = 0;
  if (sum) { addCash(sum); toast('Morning take from your districts: ' + fmtCash(sum) + (k < 1 ? '. You were off the street for much of the day, so they paid ' + Math.round(k * 100) + '%.' : ''), k < 1); sfx('cash'); }
  else if (full) toast('No morning take. Your districts pay for days you spend on the street, not in bed.', true);
}
function chopValue(v) { return v.t.value && !v.t.boat ? Math.round(v.t.value * (0.4 + 0.6 * v.hp / v.maxHp) * (v.type === G.hotType ? 2.5 : 1) * (1 + 0.1 * (v.up.eng + v.up.tire + v.up.arm + v.up.nos)) * (1 + 0.25 * holds('industrial')) / 5) * 5 : 0; }

// ---- landmark events: a time, a medal, and a reward the first time each medal is reached ------
const fmtLap = s => { s = Math.round(s * 10) / 10; return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
const medalFor = (ev, secs) => (secs <= ev.par[2] ? 3 : secs <= ev.par[1] ? 2 : secs <= ev.par[0] ? 1 : 0);
const medalOf = ev => S.medals[ev.id] || { best: 0, medal: 0 };
function recordEvent(ev, secs) {
  secs = Math.round(secs * 10) / 10;   // the time on the HUD is the time that counts
  const rec = S.medals[ev.id] = medalOf(ev), medal = medalFor(ev, secs), pb = !rec.best || secs < rec.best;
  let cash = 0, xp = 0;
  for (let m = rec.medal + 1; m <= medal; m++) { cash += MEDALS[m].cash; xp += MEDALS[m].xp; }
  if (pb) rec.best = secs;
  rec.medal = Math.max(rec.medal, medal); S.stats.events++; talkNews('medal', { kind: ev.kind, medal, pb: pb && !!medal, secs });
  addCash(cash);
  banner(medal ? MEDALS[medal].name.toUpperCase() + ' MEDAL' : 'NO MEDAL', fmtLap(secs) + (pb && rec.medal ? ' · personal best' : '') + (cash ? ' · ' + fmtCash(cash) + ' · +' + xp + ' rep' : medal ? '' : ' · bronze is ' + fmtLap(ev.par[0])), medal ? 'caution' : 'stop');
  sfx(medal ? 'win' : 'fail'); addXp(xp);
  if (medal) dsGlow(MEDALS[medal].name);
  if (!S.champ && W.events.every(e => medalOf(e).medal === 3)) { S.champ = true; talkNews('champ'); addCash(10000); setTimeout(() => toast('Gold at every landmark in the county. The organisers sent ' + fmtCash(10000) + '.', true), 3500); }
  saveGame();
}

function saveGame() {
  if (G.state !== 'play') return;
  S.clock = G.clock; S.hp = P.hp; S.armor = P.armor; S.weapon = P.weapon; fogSave();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage may be unavailable */ }
}
function readSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v === 1 && s.seed ? s : null; } catch (e) { return null; }
}
function wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing to remove */ } }
