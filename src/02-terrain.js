'use strict';
// ---------------------------------------------------------------------------
// World generation, part 1: the land. A seed makes a coastal region with a
// big bay, a river, beaches, forest, farmland, dry flats and rock ridges, and
// chooses where the metropolis and the four towns stand.
// ---------------------------------------------------------------------------
const T = { WATER: 0, SAND: 1, GRASS: 2, ROAD: 3, WALK: 4, BLDG: 5, PLAZA: 6, PARK: 7, XWALK: 8, BRIDGE: 9, DOCK: 10, YARD: 11, FOREST: 12, FIELD: 13, DIRT: 14, ROCK: 15, TARMAC: 16, LEDGE: 17 };   // LEDGE: wet rock, for people and not for wheels (Saltmere light)
const CH = 16;                 // tiles per render/lookup chunk
const CPX = CH * TILE;
const WORLD_W = 640, WORLD_H = 448;   // tiles

// mn/mx: block size limits between road centrelines. lot*: building lot limits.
const DTYPES = {
  downtown:    { label: 'Downtown',    mn: 11, mx: 21, lotMin: 4, lotMax: 8,  alley: 0.35, kinds: [['bldg', 0.78], ['plaza', 0.12], ['park', 0.10]], peds: 1.4, cars: 1.3, tint: '#7da2c4' },
  residential: { label: 'Residential', mn: 10, mx: 19, lotMin: 3, lotMax: 4,  alley: 0,    kinds: [['bldg', 0.76], ['park', 0.18], ['lot', 0.06]],   peds: 0.8, cars: 0.8, tint: '#d3ba7d' },
  industrial:  { label: 'Industrial',  mn: 14, mx: 27, lotMin: 5, lotMax: 11, alley: 0.5,  kinds: [['bldg', 0.62], ['yard', 0.26], ['lot', 0.12]],   peds: 0.5, cars: 0.9, tint: '#b8af98' },
  commercial:  { label: 'Commercial',  mn: 11, mx: 21, lotMin: 4, lotMax: 7,  alley: 0.3,  kinds: [['bldg', 0.64], ['lot', 0.24], ['park', 0.12]],   peds: 1.2, cars: 1.2, tint: '#e3a84f' },
  oldtown:     { label: 'Old town',    mn: 9,  mx: 17, lotMin: 3, lotMax: 5,  alley: 0.25, kinds: [['bldg', 0.78], ['plaza', 0.14], ['park', 0.08]], peds: 1.1, cars: 0.7, tint: '#c85f45' },
};
// The four towns outside the city. Each one is a single district.
const TOWN_KINDS = [
  { kind: 'village', w: 52, h: 40, coast: true,  dt: 'residential', label: 'Fishing village' },
  { kind: 'resort',  w: 60, h: 40, coast: true,  dt: 'commercial',  label: 'Beach resort' },
  { kind: 'farm',    w: 56, h: 44, coast: false, dt: 'oldtown',     label: 'Market town' },
  { kind: 'mining',  w: 56, h: 44, coast: false, dt: 'industrial',  label: 'Quarry town' },
];
// What each kind of district is about. trades: what its contact does for a living. jobs: the work that
// contact prefers to hand out. big: the job that ends the contact's storyline and opens the takeover
// (the first type that can be generated here is used). story: one line per level of trust.
// perk: what holding the district is worth besides the morning take.
const DKIND = {
  village: { trades: ['sells fish and favors', 'moves boats that were never registered', 'keeps the harbour master’s glass full'], jobs: ['courier', 'fare', 'smuggle'], big: ['smuggle'], bigTitle: 'The night tide',
    bigText: 'A freighter is putting the whole season over the side in one night.', perk: 'Harbour friends', perkText: 'The harbour patrol stays in port until you reach four lights.',
    story: ['is still deciding whether you can find the pier in the dark.', 'has started telling the boat crews your name.', 'says the freighter captains ask for you now. Something big is coming in.'] },
  resort: { trades: ['runs the card tables behind the arcade', 'parks cars for people who tip in chips', 'sells the same beach house twice a summer'], jobs: ['fare', 'sprint', 'race'], big: ['race', 'sprint'], bigTitle: 'The Boardwalk Cup',
    bigText: 'The summer crowd has money on one street race, and all of it is on you.', perk: 'High rollers', perkText: 'Style chains pay double cash.',
    story: ['wants to see you drive before anybody important is watching.', 'has people asking who the new driver is.', 'is taking bets on you. The season ends with one race.'] },
  farm: { trades: ['rents trucks by the hour, no paperwork', 'knows which weigh stations are asleep', 'buys whatever falls off a harvest'], jobs: ['courier', 'haul', 'rounds'], big: ['haul'], bigTitle: 'The harvest run',
    bigText: 'One load, the whole year’s take, and everybody between here and the coast knows it is coming.', perk: 'Barn space', perkText: 'Four more garage bays.',
    story: ['has seen drivers come and go. Show up on time.', 'has stopped counting the crates after you.', 'is loading everything onto one truck. It needs the right driver.'] },
  mining: { trades: ['owns half the tow trucks in town', 'sells blasting caps by the box, cash only', 'keeps the quarry payroll honest, mostly'], jobs: ['haul', 'wreck', 'turf'], big: ['convoy', 'wreck', 'turf'], bigTitle: 'The quarry payroll',
    bigText: 'The payroll goes out once a month, and this month it goes out heavy.', perk: 'Blasting licence', perkText: 'Grenades, launcher rounds and body armour cost half.',
    story: ['does not talk much. The work does.', 'has started paying you before the job, which is new.', 'keeps looking at the payroll schedule when you walk in.'] },
  industrial: { trades: ['fences car stereos', 'keeps the dock foremen paid', 'strips a car faster than it was built'], jobs: ['courier', 'haul', 'boost'], big: ['boost'], bigTitle: 'The showroom car',
    bigText: 'There is a buyer for one particular car, and it is not parked on the street.', perk: 'Friends at the yard', perkText: 'The chop shop takes six cars a day and pays 25% more.',
    story: ['needs cars more than conversation.', 'has stopped checking the cars you bring for scratches.', 'has a buyer for one particular car. It is not an easy one.'] },
  commercial: { trades: ['runs numbers out of a laundromat', 'prints very convincing permits', 'collects for people who dislike collecting'], jobs: ['fare', 'rounds', 'getaway'], big: ['getaway'], bigTitle: 'The Friday job',
    bigText: 'A crew is going in on payday and wants one driver it can trust.', perk: 'Trade discount', perkText: 'Shops, garages and clinics charge 10% less.',
    story: ['keeps a ledger. You are not in it yet.', 'has moved you to the front of the ledger.', 'is planning something for payday and has stopped being subtle about it.'] },
  oldtown: { trades: ['books fights at the cannery', 'settles old arguments for a fee', 'has an uncle on every corner'], jobs: ['courier', 'turf', 'hit'], big: ['hit', 'turf'], bigTitle: 'The old argument',
    bigText: 'One name is left on a very old list, and that name has hired every gun it could find.', perk: 'Back alleys', perkText: 'You lose the police 25% sooner.',
    story: ['trusts family first, and you are not family.', 'introduced you to an uncle. That means something here.', 'has one argument left to settle, and it is the oldest one.'] },
  residential: { trades: ['knows which houses are empty in August', 'runs a car pool with one rule', 'hears everything said over a fence'], jobs: ['fare', 'rounds', 'turf'], big: ['turf'], bigTitle: 'Clean streets',
    bigText: 'The whole crew meets on one block tonight. It will not happen twice.', perk: 'Quiet streets', perkText: 'Crimes with no police near are phoned in a third less often.',
    story: ['waves from the porch and tells you nothing.', 'has started leaving the garage door open for you.', 'says the neighbours are ready, if somebody clears the corner first.'] },
  downtown: { trades: ['launders money through three car parks', 'keeps a floor of lawyers and a floor of drivers', 'buys lunch for judges'], jobs: ['race', 'convoy', 'heist'], big: ['heist'], bigTitle: 'The Exchange job',
    bigText: 'Every bank on the coast clears through one vault.', perk: 'Friends downtown', perkText: 'No fines or clinic bills, and a bust does not cost you your ammo.',
    story: ['has an assistant who has an assistant. You have met neither.', 'took your call personally.', 'has the vault plans on the desk and one chair left at the table.'] },
};
const GANG_COLORS = ['#c2385a', '#7a4fd0', '#d97a1e', '#2a9d8f', '#3b6fd4', '#8a8d21', '#b0452c', '#4f9a3a', '#c24fa6', '#3a8fb0', '#a98a2a', '#6a6fd8'];
const ROOF = {
  tower: ['#3178b7', '#edb547', '#38928b', '#e4763d', '#536da8', '#f2edd3'],
  house: ['#e54a36', '#f6ab26', '#1a84bd', '#f2edd3', '#3562b8', '#e4763d'],
  warehouse: ['#ca6543', '#47998a', '#54799a', '#e1c789', '#8e9da5'],
  container: ['#e54a36', '#1a84bd', '#f6ab26', '#399355', '#f2edd3', '#536da8'],
  shop: ['#f2edd3', '#e54a36', '#38928b', '#1a84bd', '#f6ab26', '#e4763d'],
  oldtown: ['#e54a36', '#e4763d', '#f6ab26', '#f2edd3', '#3562b8'],
  barn: ['#ba4635', '#d99243', '#377193'],
  hangar: ['#719bb3', '#dfcda0', '#4d8b8b'],
};

let W = null;   // the current world

function genTerrain(g) {
  const { R, noise, TW, TH, tiles } = g, N = TW * TH;
  const fbm = (x, y) => 0.5 * noise(x, y) + 0.25 * noise(x * 2 + 31, y * 2 + 17) + 0.125 * noise(x * 4 + 67, y * 4 + 43) + 0.0625 * noise(x * 8 + 11, y * 8 + 93);

  // ---- the metropolis sits on the bay; the bay opens to the south or the north edge
  const bayS = R.chance(0.5), MW = 184, MH = 128;
  const mx0 = R.int(Math.round(TW * 0.3), Math.round(TW * 0.41)), my0 = bayS ? R.int(84, 108) : TH - MH - R.int(84, 108);
  // the city's name comes from a hash of the seed, not from R, so that naming it moved nothing else in a county
  const metro = { id: 0, metro: true, kind: 'metro', dt: null, label: 'City', name: NM.city[thash(g.seed, 5309) % NM.city.length], X0: mx0, Y0: my0, X1: mx0 + MW, Y1: my0 + MH, side: bayS ? 's' : 'n' };
  metro.canalX = Math.round(lerp(metro.X0, metro.X1, R.range(0.38, 0.62)));
  const towns = g.towns = [metro];
  const hy = bayS ? metro.Y1 : metro.Y0, sg = bayS ? 1 : -1;
  const bay = g.bay = { x: (metro.X0 + metro.X1) / 2 + R.range(-26, 26), y: hy + sg * 96, rx: R.range(74, 96), ry: 124, sg };
  const isles = [0, 1].map(() => ({ x: bay.x + R.range(-50, 50), y: hy + sg * R.range(52, 124), r: R.range(9, 15) }));

  const H = new Float32Array(N);
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const e = Math.min(x, y, TW - 1 - x, TH - 1 - y);
    let h = fbm(x * 0.009, y * 0.009) + 0.12 - (1 - smooth(0, 64, e)) * 0.85;
    const bx = (x - bay.x) / bay.rx, by = (y - bay.y) / bay.ry;
    h -= 0.7 * Math.exp(-(bx * bx + by * by) * 1.4);
    for (const s of isles) { const d2 = ((x - s.x) * (x - s.x) + (y - s.y) * (y - s.y)) / (s.r * s.r); if (d2 < 4) h += 0.5 * Math.exp(-d2 * 1.6); }
    H[y * TW + x] = h;
  }
  // sea level by quantile, so every seed has about the same amount of land
  const samp = [];
  for (let y = 0; y < TH; y += 2) for (let x = 0; x < TW; x += 2) samp.push(H[y * TW + x]);
  samp.sort((a, b) => a - b);
  const thr = samp[Math.floor(samp.length * 0.4)];
  const landB = (x, y) => x >= 0 && y >= 0 && x < TW && y < TH && H[y * TW + x] > thr;

  // ---- the river leaves the city on the side away from the bay and runs to the far coast
  const yM = bayS ? metro.Y0 : metro.Y1, n0 = noise(yM * 0.03, 5.5);
  const riverX = y => metro.canalX + (noise(y * 0.03, 5.5) - n0) * 110 * smooth(0, 30, Math.abs(y - yM));
  const ry0 = bayS ? 0 : metro.Y1 + 3, ry1 = bayS ? metro.Y0 - 3 : TH;
  g.river = { x: riverX, y0: ry0, y1: ry1 };

  // ---- towns: spread out, on land, away from the river; two of them on the coast
  const gapTo = (x0, y0, x1, y1) => { let m = 1e9; for (const o of towns) m = Math.min(m, Math.hypot(Math.max(o.X0 - x1, x0 - o.X1, 0), Math.max(o.Y0 - y1, y0 - o.Y1, 0))); return m; };
  const nearRiver = (x0, y0, x1, y1) => { for (let y = y0 - 14; y <= y1 + 14; y += 4) { if (y < ry0 || y >= ry1) continue; const rx = riverX(y); if (rx > x0 - 18 && rx < x1 + 18) return true; } return false; };
  const coast = (x0, y0, x1, y1) => {
    let side = null, bn = 0;
    for (const sd of ['n', 's', 'e', 'w']) {
      let n = 0;
      for (const t of [0.25, 0.5, 0.75]) for (const dd of [9, 15, 22]) {
        const px = sd === 'w' ? x0 - dd : sd === 'e' ? x1 + dd : Math.round(lerp(x0, x1, t)), py = sd === 'n' ? y0 - dd : sd === 's' ? y1 + dd : Math.round(lerp(y0, y1, t));
        if (!landB(px, py)) n++;
      }
      if (n > bn) { bn = n; side = sd; }
    }
    return { side, n: bn };
  };
  for (const K of TOWN_KINDS) {
    let best = null, bs = -1e9;
    for (const pass of [[58, true], [42, true], [42, false], [28, false]]) {
      for (let i = 0; i < 500; i++) {
        const x0 = R.int(30, TW - 30 - K.w), y0 = R.int(30, TH - 30 - K.h), x1 = x0 + K.w, y1 = y0 + K.h, gp = gapTo(x0, y0, x1, y1);
        if (gp < pass[0] || nearRiver(x0, y0, x1, y1)) continue;
        let land = 0;
        for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) if (landB(Math.round(lerp(x0, x1, a / 5)), Math.round(lerp(y0, y1, b / 5)))) land++;
        if (land < 27) continue;
        const c = coast(x0, y0, x1, y1);
        if (pass[1] && (K.coast ? c.n < 5 : c.n > 2)) continue;
        const s = Math.min(gp, 150) + R() * 30 + (K.coast ? c.n * 4 : 0);
        if (s > bs) { bs = s; best = { id: 0, metro: false, kind: K.kind, dt: K.dt, label: K.label, X0: x0, Y0: y0, X1: x1, Y1: y1, side: K.coast && c.n >= 5 ? c.side : null }; }
      }
      if (best) break;
    }
    if (best) { best.id = towns.length; towns.push(best); }
  }

  // ---- make sure every settlement stands on land, with open water off its harbour side
  for (const o of towns) {
    const m = { n: 14, s: 14, e: 14, w: 14 };
    if (o.side) m[o.side] = 5;
    for (let y = Math.max(0, o.Y0 - 15); y < Math.min(TH, o.Y1 + 16); y++) for (let x = Math.max(0, o.X0 - 15); x < Math.min(TW, o.X1 + 16); x++) {
      const k = Math.max((o.Y0 - y) / m.n, (y - o.Y1) / m.s, (o.X0 - x) / m.w, (x - o.X1) / m.e, 0);
      if (k < 1) H[y * TW + x] = Math.max(H[y * TW + x], thr + 0.02 + 0.2 * (1 - k));
    }
    if (o.side) {
      const far = o.metro ? 36 : 24, horiz = o.side === 'n' || o.side === 's', dir = o.side === 'n' || o.side === 'w' ? -1 : 1;
      const base = o.side === 'n' ? o.Y0 : o.side === 's' ? o.Y1 : o.side === 'w' ? o.X0 : o.X1;
      for (let k = 9; k < far; k++) for (let t = (horiz ? o.X0 : o.Y0) + 5; t < (horiz ? o.X1 : o.Y1) - 4; t++) {
        const x = horiz ? t : base + dir * k, y = horiz ? base + dir * k : t;
        if (x >= 0 && y >= 0 && x < TW && y < TH) H[y * TW + x] = Math.min(H[y * TW + x], thr - 0.06);
      }
    }
  }
  for (let i = 0; i < N; i++) tiles[i] = H[i] > thr ? T.GRASS : T.WATER;
  for (let y = ry0; y < ry1; y++) {
    const rx = Math.round(riverX(y)), hw = 2 + Math.round(noise(y * 0.05, 9.1) * 1.4);
    for (let x = rx - hw; x < rx + hw; x++) if (x >= 0 && x < TW) tiles[y * TW + x] = T.WATER;
  }

  // ---- distance fields: land to water (beaches) and water to land (depth)
  const bfs = (isSrc, cap) => {
    const d = new Uint8Array(N).fill(255), q = new Int32Array(N);
    let qh = 0, qt = 0;
    for (let i = 0; i < N; i++) if (isSrc(i)) { d[i] = 0; q[qt++] = i; }
    while (qh < qt) {
      const i = q[qh++], dv = d[i];
      if (dv >= cap) continue;
      const x = i % TW;
      if (x > 0 && d[i - 1] === 255) { d[i - 1] = dv + 1; q[qt++] = i - 1; }
      if (x < TW - 1 && d[i + 1] === 255) { d[i + 1] = dv + 1; q[qt++] = i + 1; }
      if (i >= TW && d[i - TW] === 255) { d[i - TW] = dv + 1; q[qt++] = i - TW; }
      if (i < N - TW && d[i + TW] === 255) { d[i + TW] = dv + 1; q[qt++] = i + TW; }
    }
    return d;
  };
  g.bfs = bfs;
  const dW = g.dW = bfs(i => tiles[i] === T.WATER, 40);
  g.wdep = bfs(i => tiles[i] !== T.WATER, 9);

  // ---- biomes
  const infl = (x, y, kind, rad) => { let m = 0; for (const o of towns) if (o.kind === kind) m = Math.max(m, 1 - Math.hypot(x - (o.X0 + o.X1) / 2, y - (o.Y0 + o.Y1) / 2) / rad); return m > 0 ? m : 0; };
  const nearTown = g.nearTown = (x, y, m) => { for (const o of towns) if (x >= o.X0 - m && x <= o.X1 + m && y >= o.Y0 - m && y <= o.Y1 + m) return true; return false; };
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const i = y * TW + x;
    if (tiles[i] === T.WATER) continue;
    const d = dW[i];
    const m = noise(x * 0.014 + 200, y * 0.014 + 50) - 0.42 * infl(x, y, 'mining', 72);
    const fN = noise(x * 0.021 + 700, y * 0.021 + 800) + 0.36 * infl(x, y, 'farm', 66);
    const beach = 1 + Math.floor(noise(x * 0.07, y * 0.07 + 77) * 2.8) + (infl(x, y, 'resort', 62) > 0.2 ? 2 : 0);
    const ridge = 1 - Math.abs(2 * noise(x * 0.022 + 400, y * 0.022 + 300) - 1);
    let t = T.GRASS;
    if (d <= beach) t = T.SAND;
    else if (ridge > 0.925 && d > 9 && noise(x * 0.006 + 900, y * 0.006) > 0.5 && !nearTown(x, y, 12)) t = T.ROCK;
    else if (m > 0.62) t = T.FOREST;
    else if (m < 0.3) t = T.DIRT;
    else if (fN > 0.62) t = T.FIELD;
    tiles[i] = t;
  }
  g.H = H; g.thr = thr; g.bayS = bayS;
}
