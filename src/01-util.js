'use strict';
// ---------------------------------------------------------------------------
// Shared helpers: math, seeded randomness, a binary heap, colour, name tables.
// The files in src/ are plain scripts that share one global scope. index.html
// loads them in file-name order.
// ---------------------------------------------------------------------------
const TAU = Math.PI * 2;
const TILE = 40;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; };

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.chance = p => r() < p;
  r.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  r.weighted = pairs => { let sum = 0; for (const p of pairs) sum += p[1]; let x = r() * sum; for (const p of pairs) { x -= p[1]; if (x <= 0) return p[0]; } return pairs[pairs.length - 1][0]; };
  return r;
}

// Gameplay randomness (not tied to the world seed).
const rnd = makeRng((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0);

function valueNoise(seed) {
  const h = (x, y) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), tx = sm(x - xi), ty = sm(y - yi);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), tx), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), tx), ty);
  };
}

const thash = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; };

// Min-heap of (key, value) pairs for the path searches.
class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  peekKey() { return this.k[0]; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v, top = v[0], lk = k.pop(), lv = v.pop(), n = k.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = lk; v[i] = lv; }
    return top;
  }
}

// f < 0 darkens, f > 0 lightens.
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { const k = 1 + f; r *= k; g *= k; b *= k; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
function mixHex(a, b, t) {
  const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16);
  const r = lerp(p >> 16, q >> 16, t), g = lerp((p >> 8) & 255, (q >> 8) & 255, t), bl = lerp(p & 255, q & 255, t);
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (bl | 0) + ')';
}

const fmtCash = n => '$' + Math.round(n).toLocaleString('en-US');
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : Math.min(n % 10, 4) % 4] || 'th');

const NM = {
  dPre: ['Salt', 'Copper', 'Gull', 'Tar', 'Anchor', 'Lantern', 'Rust', 'Pelican', 'Cinder', 'Kettle', 'Tallow', 'Brack', 'Harrow', 'Osprey', 'Quill', 'Mallow', 'Sable', 'Wick', 'Heron', 'Clove', 'Ember', 'Flint', 'Marrow', 'Thistle', 'Gannet', 'Pewter'],
  dSuf: {
    downtown: ['Exchange', 'Center', 'Square', 'Plaza'],
    industrial: ['Yards', 'Works', 'Docks', 'Foundry'],
    residential: ['Heights', 'Gardens', 'Terrace', 'Hollow'],
    commercial: ['Strip', 'Market', 'Arcade', 'Row'],
    oldtown: ['Quarter', 'Steps', 'Lanes', 'Cross'],
  },
  tSuf: {
    village: ['Cove', 'Landing', 'Haven', 'Point'],
    resort: ['Sands', 'Shores', 'Boardwalk', 'Beach'],
    farm: ['Fields', 'Mills', 'Crossing', 'Orchard'],
    mining: ['Flats', 'Junction', 'Gulch', 'Diggings'],
  },
  first: ['Marla', 'Dez', 'Otto', 'Priya', 'Sal', 'Ines', 'Tobias', 'Wren', 'Kofi', 'Lucia', 'Bram', 'Nadia', 'Ezra', 'Paloma', 'Viktor', 'June', 'Hank', 'Soraya', 'Milo', 'Greta', 'Anselm', 'Bea', 'Cyrus', 'Dalia'],
  nick: ['Switch', 'Two-Tone', 'Lowbeam', 'Dimes', 'Static', 'Quarter-Tank', 'Clutch', 'Radio', 'Sideways', 'Receipts', 'Longhaul', 'Matches', 'Overdrive', 'Bilge', 'Tollbooth', 'Half-Shaft'],
  last: ['Okafor', 'Marchetti', 'Lindqvist', 'Vega', 'Brandt', 'Nakamura', 'Doyle', 'Castellan', 'Petrov', 'Abara', 'Quince', 'Halloran', 'Reyes', 'Voss', 'Tanaka', 'Mbeki', 'Arkwright', 'Sandoval'],
  gangA: ['Wharf', 'Brass', 'Night', 'Velvet', 'Iron', 'Lucky', 'Hollow', 'Red', 'Paper', 'Static', 'Dust', 'Neon', 'Salt', 'Blind'],
  gangB: ['Rats', 'Hands', 'Owls', 'Jackals', 'Tallymen', 'Magpies', 'Rooks', 'Vipers', 'Lanterns', 'Saints', 'Coyotes', 'Herons', 'Barons', 'Moths'],
  cargo: ['a crate of counterfeit perfume', 'six cases of unlabeled rum', 'a duffel of pager batteries', 'a cooler marked BAIT', 'a box of forged parking permits', 'a trunk of bootleg cassettes', 'a suspiciously heavy birdcage', 'a tray of “imported” watches', 'three unmarked hard drives', 'a wedding cake nobody ordered', 'a pallet of unstamped cigarettes', 'a tuba case that is not holding a tuba'],
  place: ['Bay Savings & Loan', 'the Golden Gull pawnshop', 'Tidewater Credit Union', 'the Lucky Tern casino cage', 'Harbor Mutual', 'the Brine Street jeweler'],
  trade: ['runs numbers out of a laundromat', 'fences car stereos', 'owns half the tow trucks in town', 'books fights at the cannery', 'sells fish and favors', 'keeps the dock foremen paid', 'prints very convincing permits', 'moves boats that were never registered', 'rents trucks by the hour, no paperwork', 'knows which weigh stations are asleep'],
  motel: ['Starlite Motel', 'Sleepy Gull Motor Inn', 'The Vacancy', 'Milepost Motel', 'Dune Rest'],
  farm: ['Old Halloran Farm', 'Brandt Acres', 'Quince Orchard', 'Three Silo Farm', 'Reyes Ranch'],
};
const personName = R => R.pick(NM.first) + ' “' + R.pick(NM.nick) + '” ' + R.pick(NM.last);
