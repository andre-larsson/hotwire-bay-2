'use strict';
// ---------------------------------------------------------------------------
// Postcards: a picture and a note home for each of the county's landmarks.
//
// Each place has a photo spot (cardSpot): a tripod with an instant camera beside the street, and a camera on the
// radar and the big map, drawn over the fog too, until its picture is taken. Inside the place (cardZones) or near
// its tripod, going slower than PHOTO_SLOW, F (PHOTO on a touch screen) takes the picture (takePhoto): a flash, and
// the card opens (panel kind `postcard` in 14-ui.js) with the print developing, the note and the postmark. Not
// before the first day is done, and not while a job's clock runs. It is kept on the Postcards tab of Map and
// status. S.cards holds the day each card was got, S.cardNew the ones that went to the rack unread (before 0.46 a
// card was got by stopping at the place, and driving through put it in the rack).
//
// A county has a card only for the places it has (cardZones). The pictures are art/postcards/<img>.webp, 16:9,
// generated from gemini/art (STYLE.md there says how, and what a picture may show). They show a kind of place,
// never this county's map or names: the names and the notes are text, here.
// ---------------------------------------------------------------------------
const POSTCARDS = [
  { id: 'lantern', img: 'lantern-point', name: 'Lantern Point light',
    note: 'Dear Mum, drove out to the lighthouse at the end of the coast road. Very peaceful. They race jet skis round the point, which I only watched. The car is not mine, but it is being well looked after.' },
  { id: 'toll', img: 'toll-booth', name: 'The Bay Bridge toll booth',
    note: 'Dear Gran, the bridge over the bay has a toll booth with a seagull on its roof. I stopped and paid, like everybody does. The barrier on the other side was already broken when I got here.' },
  { id: 'bridge', img: 'old-lift-bridge', name: 'The old lift bridge',
    note: 'Dear Frank, the old lift bridge went up for a tug and never came down again. The board says closed for repair. A local says you can still get across if you are going fast enough. I took his word for it. You owe me another penny.' },
  { id: 'saltmere', img: 'saltmere-light', name: 'Saltmere light',
    note: 'Dear Elsie, I walked out over the wet rocks to a lighthouse with nobody home. A lantern burning on the bottom step, a bell ringing somewhere out on the water, and a big gold dog who looked me over and went back to sleep. You would have stayed all day.' },
  { id: 'speedway', img: 'speedway', name: 'Hotwire Speedway',
    note: 'Dad, there is a speedway out here. Three classes, five laps, and they let anybody enter. I came second, in a car I had only just met. Do not tell Mum about the car.' },
  { id: 'scrapyard', img: 'scrapyard-derby', name: 'The scrapyard',
    note: 'Dear Bea, the scrapyard buys cars, three a day, and asks nothing about them. Round the back they hold a derby: six cars go in and the last one moving wins. I have never been so proud of a dent.' },
  { id: 'airstrip', img: 'airstrip', name: 'Gull Field airstrip',
    note: 'Uncle Len, Gull Field is the longest straight in the county, and the locals use it for exactly what you would think. I have not seen one aeroplane. There is a ramp at the far end. Nobody could tell me what it is for, so I found out.' },
  { id: 'diggings', img: 'the-diggings', name: 'The Diggings',
    note: 'Dear Gran, they have turned the old quarry into a rally course, with a pond in the middle and a ramp on either side of it. You are meant to jump it. The car is drying out nicely.' },
  { id: 'harbour', img: 'city-harbour', name: 'The harbour',
    note: 'Dear Mum, {city} has a proper harbour, with boats tied up along the piers and nobody minding them. I borrowed a jet ski for an hour. I am almost sure that is how it works here.' },
];
const PHOTO_SLOW = 120;    // px/s: under this you can take the picture (about 43 km/h)
const PHOTO_R = 110;       // px round a tripod where it can be taken, besides the place itself
const PHOTO_CLEAR = 80;    // px from the ring of a shop, a contact or an event, which the tripod keeps off
const CARD_MS = 600;      // a card that opens by itself ignores an answer for this long: it was meant for the street
const CARDS = { w: null, list: [], t: 0, near: null };

const cardSrc = c => 'art/postcards/' + c.img + '.webp';
const cardNote = c => c.note.replace('{city}', W.towns[0].name);
const cardById = id => POSTCARDS.find(c => c.id === id);

// Where a card is found in this county, in px: circles (x, y, r) and boxes (x0, y0, x1, y1). Null where the
// county lacks the place. `dry` is for the islet: on the rock, not in a boat beside it.
function cardZones(id) {
  const site = k => W.sites.find(s => s.kind === k && !s.beams);   // beams: Saltmere, the second lighthouse
  const box = (s, m) => (s ? [{ x0: (s.x0 - m) * TILE, y0: (s.y0 - m) * TILE, x1: (s.x1 + m) * TILE, y1: (s.y1 + m) * TILE }] : null);
  switch (id) {
    case 'lantern': return box(site('lighthouse'), 2);
    case 'toll': return W.toll ? [{ x: W.toll.x, y: W.toll.y, r: 190 }] : null;
    case 'bridge': return W.oldBridge ? W.oldBridge.banks.map(b => ({ x: b.x, y: b.y, r: 170 })) : null;
    case 'saltmere': return W.saltmere ? [{ x: W.saltmere.x, y: W.saltmere.y, r: 4.6 * TILE, dry: true }] : null;
    case 'speedway': return box(site('speedway'), 0);
    case 'scrapyard': return box(site('scrapyard'), 2);
    case 'airstrip': return box(site('airstrip'), 1);
    case 'diggings': return box(site('quarry'), 1);
    case 'harbour': { const ms = W.moor.filter(m => m.town === W.towns[0].id); return ms.length ? ms.map(m => ({ x: m.x, y: m.y, r: 4.5 * TILE })) : null; }
  }
  return null;
}
const inZone = (z, x, y, m) => (z.r ? dist(x, y, z.x, z.y) < z.r + m : x > z.x0 - m && x < z.x1 + m && y > z.y0 - m && y < z.y1 + m);

// Where the tripod stands: a point the place's picture could be taken from, worked out from the world with no
// random number, so it changes nothing else. Each place names the point to start from (the end of a site's track,
// the verge beside the toll booth, the pavement before the old bridge, the step below Saltmere's tower, the pier
// at the city's first mooring), and the tripod goes on the nearest tile inside the place that a person can stand
// on, off the road where there is one. `foot`: the wet rock of Saltmere's islet counts.
function cardSpot(id, zones) {
  const site = k => W.sites.find(s => s.kind === k && !s.beams);
  const gate = s => { if (!s) return null; const p = s.edge && s.edge.pts, a = p && p[0], b = p && p[p.length - 1]; return !a ? { x: s.x, y: s.y } : dist(a.x, a.y, s.x, s.y) < dist(b.x, b.y, s.x, s.y) ? a : b; };
  let at = null, foot = false;
  switch (id) {
    case 'lantern': at = gate(site('lighthouse')); break;
    case 'toll': { const t = W.toll; at = { x: t.x + t.nx * (t.hw + 60), y: t.y + t.ny * (t.hw + 60) }; break; }
    case 'bridge': { const b = W.oldBridge.banks[0], ux = Math.cos(b.a), uy = Math.sin(b.a); at = { x: b.x - ux * 70 - uy * 60, y: b.y - uy * 70 + ux * 60 }; break; }
    case 'saltmere': { const s = W.saltmere; at = { x: (s.x + 2 * s.lantern.x) / 3, y: (s.y + 2 * s.lantern.y) / 3 }; foot = true; break; }
    case 'speedway': at = gate(site('speedway')); break;
    case 'scrapyard': at = gate(site('scrapyard')); break;
    case 'airstrip': at = gate(site('airstrip')); break;
    case 'diggings': at = gate(site('quarry')); break;
    case 'harbour': { const z = zones[0]; at = { x: z.x, y: z.y }; break; }
  }
  if (!at) return null;
  const tx = Math.floor(at.x / TILE), ty = Math.floor(at.y / TILE), tile = (x, y) => W.tiles[y * W.TW + x];
  const solid = t => t === T.BLDG || t === T.ROCK || t === T.WATER || t === T.BRIDGE || (!foot && t === T.LEDGE);
  const stand = (x, y, verge) => {
    const t = tile(x, y);
    if (solid(t) || (verge && (t === T.ROAD || t === T.XWALK || W.rmap[y * W.TW + x] > 0))) return false;
    return foot || ![tile(x - 1, y), tile(x + 1, y), tile(x, y - 1), tile(x, y + 1)].some(n => n === T.BLDG || n === T.ROCK || n === T.WATER);
  };
  const clear = (px, py) => W.pois.every(p => dist(px, py, p.x, p.y) > PHOTO_CLEAR);   // not on a place's ring
  for (const [verge, apart] of [[true, true], [false, true], [false, false]]) {
    let best = null, bd = 1e9;
    for (let y = Math.max(1, ty - 16); y <= Math.min(W.TH - 2, ty + 16); y++) for (let x = Math.max(1, tx - 16); x <= Math.min(W.TW - 2, tx + 16); x++) {
      const px = (x + 0.5) * TILE, py = (y + 0.5) * TILE, d = dist(px, py, at.x, at.y);
      if (d < bd && zones.some(z => inZone(z, px, py, 0)) && stand(x, y, verge) && (!apart || clear(px, py))) { bd = d; best = { x: px, y: py }; }
    }
    if (best) {   // turned to the place: the middle of its zones
      const mid = zones.map(z => (z.r ? { x: z.x, y: z.y } : { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 })), mx = mid.reduce((a, m) => a + m.x, 0) / mid.length, my = mid.reduce((a, m) => a + m.y, 0) / mid.length;
      best.a = Math.atan2(my - best.y, mx - best.x);
      return best;
    }
  }
  return null;
}
// The cards of this county, worked out once for each world.
function cardsHere() {
  if (CARDS.w !== W) { CARDS.w = W; CARDS.near = null; CARDS.list = POSTCARDS.map(c => { const zones = cardZones(c.id); return { c, zones, spot: zones && cardSpot(c.id, zones) }; }).filter(e => e.zones); }
  return CARDS.list;
}
const cardsGot = () => cardsHere().filter(e => S.cards[e.c.id]).length;
const cardsUnread = () => cardsHere().some(e => S.cardNew[e.c.id]);
const spotsOn = () => !!S.intro;   // the tripods and the cameras on the map: after the first day

// The place whose picture you can take now, or null: inside it or near its tripod, slow enough, with the first day
// done and no job's clock running. Not from the water at Saltmere: its picture is taken on the rock.
function photoSpot() {
  if (!spotsOn() || P.dead || G.state !== 'play' || (G.quest && G.quest.timed) || UI.panel) return null;
  const v = P.veh;
  if (v && Math.hypot(v.vx, v.vy) >= PHOTO_SLOW) return null;
  return CARDS.near && !S.cards[CARDS.near.c.id] ? CARDS.near : null;
}
function stepPostcards(dt) {
  if ((CARDS.t -= dt) > 0) return;
  CARDS.t = 0.25;
  const wet = P.swim || W.tileAt(P.x, P.y) === T.WATER || (P.veh && P.veh.t.boat);
  CARDS.near = spotsOn() && !P.dead ? cardsHere().find(e => !S.cards[e.c.id] && (e.zones.some(z => inZone(z, P.x, P.y, 0) && !(z.dry && wet)) || (e.spot && !(e.zones[0].dry && wet) && dist(P.x, P.y, e.spot.x, e.spot.y) < PHOTO_R))) || null : null;
  const e = CARDS.near;
  if (!e) return;
  if (!e.c.pre) { e.c.pre = new Image(); e.c.pre.src = cardSrc(e.c); }   // fetched before the picture is taken
  if (photoSpot()) tip('photo', 'A photo spot. ' + sayFor('Tap PHOTO', 'Press F', 'Press ' + pb('W')) + ' to take its picture with your instant camera, and it goes home as a postcard.');
}
// F at a photo spot: the shutter and a flash over the street, then the card opens with the print developing. If a
// panel has opened meanwhile, the card waits in the rack.
function takePhoto(e) {
  const c = e.c;
  S.cards[c.id] = S.day; CARDS.near = null; awardPerkGoals();
  sfx('shutter'); rumble(0.15, 0.5, 90);
  const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  saveGame();
  setTimeout(() => {
    if (G.state !== 'play') return;
    if (!UI.panel) openPostcard(c.id, null, true);
    else { S.cardNew[c.id] = 1; toast('A postcard: ' + c.name + '. It is with your map, under Postcards.', true); }
  }, 420);
}
