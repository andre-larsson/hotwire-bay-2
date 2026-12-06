'use strict';
// ---------------------------------------------------------------------------
// Postcards: a picture and a note home for each of the county's landmarks.
//
// The first time you reach a place (stepPostcards), with no job on, no heat and the first day done, you get its
// card. Standing there or rolling under CARD_SLOW, it opens (panel kind `postcard` in 14-ui.js): the picture and
// the note. Driven straight through, it goes to the rack unread, with a toast, when you leave. Either way it is
// kept on the Postcards tab of Map and status. S.cards holds the day each card was got, S.cardNew the unread ones.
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
const CARD_SLOW = 60;     // px/s: under this you have arrived, and the card opens
const CARD_LEAVE = 80;    // px beyond a place: past this you have left it
const CARD_MS = 600;      // a card that opens by itself ignores an answer for this long: it was meant for the street
const CARDS = { auto: true, w: null, list: [], t: 0, near: null };   // auto: false for the test tools, which stand at these places with a job to do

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
// The cards of this county, worked out once for each world.
function cardsHere() {
  if (CARDS.w !== W) { CARDS.w = W; CARDS.near = null; CARDS.list = POSTCARDS.map(c => ({ c, zones: cardZones(c.id) })).filter(e => e.zones); }
  return CARDS.list;
}
const cardsGot = () => cardsHere().filter(e => S.cards[e.c.id]).length;
const cardsUnread = () => cardsHere().some(e => S.cardNew[e.c.id]);

function takeCard(c, show) {
  S.cards[c.id] = S.day;
  if (show) openPostcard(c.id, null, true);
  else { S.cardNew[c.id] = 1; sfx('pick'); toast('A postcard: ' + c.name + '. It is with your map, under Postcards.', true); }
  saveGame();
}

function stepPostcards(dt) {
  if ((CARDS.t -= dt) > 0) return;
  CARDS.t = 0.4;
  if (P.dead || G.quest || G.heat.level || !S.intro || UI.panel) return;   // not now: the place keeps
  const v = P.veh, wet = W.tileAt(P.x, P.y) === T.WATER;
  const at = (e, m) => e.zones.some(z => inZone(z, P.x, P.y, m) && !(z.dry && wet));
  const here = cardsHere().find(e => !S.cards[e.c.id] && at(e, 0)) || null, was = CARDS.near;
  if (was && was !== here && !S.cards[was.c.id]) {
    if (at(was, CARD_LEAVE)) { if (!here) return; }                        // still on its doorstep
    else takeCard(was.c, false);                                            // drove straight through
  }
  CARDS.near = here;
  if (!here) return;
  if (!here.c.pre) { here.c.pre = new Image(); here.c.pre.src = cardSrc(here.c); }   // fetched before the card opens
  if (!v || Math.hypot(v.vx, v.vy) < CARD_SLOW) { CARDS.near = null; takeCard(here.c, CARDS.auto); }
}
