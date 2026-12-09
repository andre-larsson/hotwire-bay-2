'use strict';
// ---- Bay Talk 1090 AM -------------------------------------------------------------
// The talk station, run by AI and open about it: the news, breaking news, traffic and weather, sports, the Lost and
// Found call-in, the Request Line (a song from the music stations), The Numbers, adverts, Hal and Rosa talking, Kai
// Miles's Mindful Miles, and a long-form piece each time round (`feature`: Bay Talk Theatre, Bay Talk Meets, Hal and
// Rosa at length). Kai Miles, a third AI host, trained on podcasts, has the new segments; Hal keeps his own.
// Seven voices: tools/talk.py renders talk/script.txt with Kokoro into radio/talk/<voice>.js, which call TALKPACK
// when the station first comes on (7 MB in all). The hosts say whole sentences; everything that changes (names,
// cars, places, numbers) is read by the station computer in the browser's own voice (`compVoice`). With no English
// voice in the browser, the hosts say it themselves: lines in pieces, with names cut in between ("Police are chasing
// a car through" + "Gull" + "Yards"), each name cut from a sentence that ends on it. The show is put together a
// segment at a time from the county's names and what the player has done (the wire, `talkNews` and `talkWatch`),
// inside a musicbox frame of idents, stings and beds (TALK_SCORE, from music/talk.scrim). The recorded voices and
// the frame go through a door speaker like the songs, on the game's AudioContext, so they work from file:// too.
// It only moves on while somebody listens.
const CALLERS = ['caller1', 'caller2', 'caller3', 'caller4', 'caller5', 'caller6', 'caller7', 'caller8', 'caller9', 'caller10', 'caller11', 'caller12', 'caller13', 'caller14', 'caller15',
  'caller16', 'caller17', 'caller18', 'caller19', 'caller20', 'caller21'];   // the last six came with the songs of 2026-12-02, and ask for those
const TALK_VOICES = ['host', 'anchor', ...CALLERS, 'ad', 'ad2'];
// Kai Miles's lines load with these, but are not vital: without them the show goes on, with no Mindful Miles.
const KAI_VOICES = ['kai'];
// The small print: the advert announcer says the station is made with AI, at the end of the third ad break a save
// hears, then of every 24th (about every two and a half hours of listening), never during a chase.
const LEGAL_FIRST = 3, LEGAL_EVERY = 24;
const legalDue = n => n === LEGAL_FIRST || (n > LEGAL_FIRST && (n - LEGAL_FIRST) % LEGAL_EVERY === 0);
// The callers whose voices have come in (the station starts once the host's has).
const callersIn = () => { const c = CALLERS.filter(v => TALK.got.has(v)); return c.length ? c : CALLERS; };
// Hal and Rosa's own song (Definitely Human): Hal answers a request for it with req.own.
const HOSTS_BY = 'Hal and Rosa';
// TALK_GAIN: the voices (at -16 LUFS, like the songs, but speech sounds louder). FRAME_GAIN: the stings, like the
// scores. BED: the bed under a voice, as a share of FRAME_GAIN (about 17 dB under the voice). TALK_KEEP: seconds of
// decoded audio kept. Measured in the browser.
const TALK_GAIN = 0.25, FRAME_GAIN = MB_GAIN, BED = 0.55, TALK_KEEP = 150;
// REQ_NAMED: the share of requests for a song by its name, its artist or (from Brinelight) what it is about.
const REQ_NAMED = 0.65;
// A request plays its first REQ_PLAY seconds, then Hal fades it down and says what it was over the end of it, as on
// a real request show (the user found the Request Line long with whole songs: they run about three minutes). Every
// request is cut, which the user asked for (one in five used to play whole): only a piece that would end before the
// fade does plays to its end, and none is that short. The fade, in seconds after the cut (`reqFade`): down to
// REQ_UNDER in 2.5, Hal comes in at REQ_OVER, and from 4.5 it goes to nothing at REQ_TAIL.
const REQ_PLAY = 80, REQ_OVER = 2, REQ_UNDER = 0.22, REQ_TAIL = 7.5;
const reqCut = t => (t.d > REQ_PLAY + REQ_TAIL ? REQ_PLAY : null);
const reqFade = u => u <= 0 ? 1 : u < 2.5 ? 1 - (1 - REQ_UNDER) * u / 2.5 : u < 4.5 ? REQ_UNDER : Math.max(0, REQ_UNDER * (REQ_TAIL - u) / (REQ_TAIL - 4.5));
// An artist's name as the key of its request line (slug in tools/talk.py).
const slugOf = k => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// The show goes round in rounds: every segment of TALK_ROUND once (the adverts twice), in an order shuffled afresh
// for each round (`planRound`), which the user asked for. The first segment after you tune in is an ident. The rules
// that keep it making sense (`roundOk`): a long-form piece comes straight after an ad break, whose host says it is
// next; the same segment never comes back within ROUND_GAP segments (ad breaks within 4, long-form pieces within 6,
// so a serial has the show between its parts), across the end of a round too; and the pairs in ROUND_APART never
// follow each other: traffic and sports both end on Rosa's "Back to you, Hal", and the Request Line closes on "The
// lines open again later", so Lost and Found does not come straight after it. Too many tries: TALK_ROUND as it is.
const TALK_ROUND = ['news', 'ads', 'traffic', 'chat', 'calls', 'request', 'ads', 'feature', 'sports', 'mindful', 'numbers', 'ident'];
const ROUND_GAP = { ads: 4, feature: 6 }, ROUND_APART = ['traffic>sports', 'sports>traffic', 'request>calls'];
// PIECE_WAIT: seconds breaking news waits for a piece to end before it cuts in between two lines (the piece goes on after).
const PIECE_WAIT = 40;
// `on`: you listen. `seg`: the segment on, `i` its next step and `cur` the one playing, until `endT` (AudioContext
// time). `bed`: the frame cue whose bed plays. `wire`: what happened, for the news. `chase`: the police chase now.
// `flash`: breaking news waiting to go on air, since `flashT`. `u`: the station computer's line being spoken. `song`: the request playing,
// and `tail` the end of one that Hal has faded down and talks over.
// The long-form pieces: `list` (radio/talk/pieces.js), `pieces` those loaded, `next` the one to play next, `held` a
// piece that breaking news cut into, and where it goes on.
const TALK = { on: false, asked: false, dead: false, packs: {}, clips: new Map(), keep: 0, vars: {}, recent: [], seg: null, i: 0, cur: -1, endT: 0, lineEnd: 0, n: 0, show: '', bed: '', resume: false,
  kind: '', after: '', srcs: [], out: null, door: null, mb: null, mbG: null, wire: [], chase: null, flash: [], flashT: 0, brkT: -1e9, lastT: 0, seen: null, voice: null, u: null, song: null, tail: null, songN: 0, got: new Set(), city: '', cut: false,
  list: null, pieces: {}, next: null, held: null, lastShow: '', skip: new Set(), plan: [], hist: [], horo: null };
// A pack of clips for a voice; `part`: the lines of one city, which come in a pack of their own (host.<city>.js).
function TALKPACK(voice, clips, part) { TALK.packs[voice] = Object.assign(TALK.packs[voice] || {}, clips); TALK.vars = {}; if (!part) TALK.got.add(voice); }
const talkSlug = k => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// The packs, when the station first comes on: each voice's own, the city's lines, and, for a browser that cannot
// speak English (no station computer), the fallback with names cut in (<voice>.cut.js).
function talkLoad() {
  const add = (src, vital) => { const s = document.createElement('script'); s.src = src; if (vital) s.onerror = () => { TALK.dead = true; }; document.head.appendChild(s); };
  if (!TALK.asked) { TALK.asked = true; for (const v of TALK_VOICES) add('radio/talk/' + v + '.js', true); for (const v of KAI_VOICES) add('radio/talk/' + v + '.js'); add('radio/talk/pieces.js'); }
  if (!TALK.cut && !compVoice()) { TALK.cut = true; for (const v of ['host', 'anchor', ...CALLERS]) add('radio/talk/' + v + '.cut.js'); }
  const city = W && W.towns[0].name;   // the city's own lines, again for a new county
  if (city && TALK.city !== city) { TALK.city = city; add('radio/talk/host.' + talkSlug(city) + '.js'); }
}

// ---- long-form pieces ------------------------------------------------------------
// Two or three minutes each, played whole as the segment `feature`: Bay Talk Theatre (a serial, whose parts go in
// order: theatre.1, theatre.2, saved in S.talk.ep), Bay Talk Meets (Hal talks to a listener), Hal and Rosa at length.
// tools/talk.py writes each into a pack of its own (radio/talk/piece.<id>.js, TALKPIECE: its order and its clips)
// and the list into radio/talk/pieces.js (TALKPIECES). The next piece loads a segment or more ahead, so the voices
// that load when the station comes on stay the size they are. Each piece stands without the station computer.
const seriesOf = id => /^(.+)\.(\d+)$/.exec(id);   // theatre.3: part three of the serial theatre
// What a piece may need the county to have (`; needs bridge` in the script; NEEDS in tools/talk.py).
const PIECE_NEEDS = { bridge: () => !!W.oldBridge, toll: () => !!W.toll, saltmere: () => !!W.saltmere };

// ---- on the title card ------------------------------------------------------------
// Bay Talk plays on the title card too (TR in 15-audio.js), about the county behind the card, with a save of its
// own and no game: no chase, no car and nothing on the wire, so the news has the gangs and the odd stories, the
// traffic the roads, the calls their scripted callers. Two segments are about you, and the title leaves them out:
// Mindful Miles (how you drive) and The Numbers or the car horoscope (your year, your car). The ad break leaves out
// its live reads ("metres from your car").
const TITLE_OFF = ['mindful', 'numbers'];
const titleOff = k => G.state !== 'play' && TITLE_OFF.includes(k);
// The listening record (S.talk: the parts of each serial, the pieces heard) belongs to the listener, not to the
// county: the title card starts from the save there is (boot), keeps it when the seed changes (loadWorld), writes a
// piece heard into that save (pieceDone), and a new game takes it (startGame).
function talkStore() {
  const sv = readSave();
  if (!sv) return;
  sv.talk = S.talk;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(sv)); } catch (e) { /* storage may be unavailable */ }
}
// A new county behind the radio (a seed on the title card, a game in another county), or back to the title from a
// game: what the show had from before goes. The wire, the chase and what it had seen go (their district numbers point into the old county), a
// segment on the air ends unless it is a long-form piece (which names no county), and the piece to come is picked
// again if it needs something the new county lacks. The new city's lines load now, if the station has been on, so
// the first news there opens with them.
function talkCounty() {
  talkReset();
  if (TALK.asked) talkLoad();
  if (TALK.seg && !TALK.seg.piece) {
    cutTalk(); if (TALK.mb) TALK.mb.stop(0.25);
    TALK.seg = null; TALK.i = 0; TALK.cur = -1; TALK.endT = 0; TALK.bed = ''; TALK.resume = false;
  }
  if (TALK.held && !pieceFits(TALK.held.seg.piece)) TALK.held = null;
  if (TALK.next && !pieceFits(TALK.next)) { pieceDrop(TALK.next); pieceAhead(); }
}
function TALKPIECES(list) { TALK.list = list; pieceAhead(); }
function TALKPIECE(id, info, packs) { for (const v in packs) TALKPACK(v, packs[v], 'piece'); TALK.pieces[id] = info; }
// The piece to play next. A serial that has begun keeps the slot until its last part, one part each time round, so
// its parts come in order with the rest of the show between them (and its progress is saved, so each part opens
// with a line of what went before). Otherwise: the next part of each serial and every other piece, the ones heard
// least first, and not the show just heard if there is another.
function pieceNext() {
  const L = (TALK.list || []).filter(p => !TALK.skip.has(p.id) && (p.needs || []).every(n => PIECE_NEEDS[n] && PIECE_NEEDS[n]())), st = S.talk, ok = [];
  for (const p of L) {
    const m = seriesOf(p.id);
    if (m) {
      const eps = L.map(q => seriesOf(q.id)).filter(q => q && q[1] === m[1]).map(q => +q[2]).sort((a, b) => a - b), at = st.ep[m[1]] || 0;
      if (+m[2] !== (eps.find(e => e > at) || eps[0])) continue;
      if (at && eps.some(e => e > at)) return p;   // begun, and not over
    }
    ok.push(p);
  }
  if (!ok.length) return null;
  const least = Math.min(...ok.map(p => st.heard[p.id] || 0)), pool = ok.filter(p => (st.heard[p.id] || 0) === least), other = pool.filter(p => p.show !== TALK.lastShow);
  return rnd.pick(other.length ? other : pool);
}
function pieceAhead() {
  if (TALK.next || !TALK.list) return;
  const p = pieceNext();
  if (!p) return;
  TALK.next = p.id;
  if (TALK.pieces[p.id]) return;
  const s = document.createElement('script');
  s.src = 'radio/talk/piece.' + p.id + '.js';
  s.onerror = () => { TALK.skip.add(p.id); if (TALK.next === p.id) { TALK.next = null; pieceAhead(); } };
  document.head.appendChild(s);
}
// A piece heard to the end: counted, the serial moves on a part, its clips are let go, and the next one loads.
// Heard on the title card, it is counted in the save there is too (talkTitle), so Continue does not play it again.
function pieceDone(id) {
  const st = S.talk, m = seriesOf(id), p = TALK.pieces[id];
  st.heard[id] = (st.heard[id] || 0) + 1;
  if (m) st.ep[m[1]] = +m[2];
  if (p) TALK.lastShow = p.show;
  pieceDrop(id);
  if (G.state === 'title') talkStore();
  pieceAhead();
}
// A piece let go: its clips, and its place as the next one.
function pieceDrop(id) {
  const p = TALK.pieces[id];
  if (p) { for (const [v, k] of p.steps) if (v !== 'comp' && TALK.packs[v]) delete TALK.packs[v][k]; delete TALK.pieces[id]; }
  if (TALK.next === id) TALK.next = null;
}
const pieceFits = id => { const p = (TALK.list || []).find(q => q.id === id); return !p || (p.needs || []).every(n => PIECE_NEEDS[n] && PIECE_NEEDS[n]()); };

// ---- clips ---------------------------------------------------------------------
// A clip is an MP3 that starts with a click and has the speech 0.08 s after it, so where the decoder puts the
// start does not matter (some keep the encoder's delay). Decoded on demand, the least recently used dropped past TALK_KEEP seconds.
function clipOf(voice, key, k) {
  const id = voice + '|' + key + '|' + k, c = TALK.clips.get(id);
  if (c) {
    if (c.buf) { TALK.clips.delete(id); TALK.clips.set(id, c); return c; }
    return c.bad ? false : null;
  }
  const e = TALK.packs[voice] && TALK.packs[voice][key] && TALK.packs[voice][key][k];
  if (!e || !e[1] || !AU.ctx) return false;
  const rec = { buf: null, off: 0, dur: 0, bad: false };
  TALK.clips.set(id, rec);
  const fail = () => { rec.bad = true; };
  try {
    const bin = atob(e[1]), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const p = AU.ctx.decodeAudioData(u8.buffer, buf => {
      const d = buf.getChannelData(0), sr = buf.sampleRate, n = Math.min(d.length, Math.ceil(sr * 0.3));
      let i = 0, m = 0, at = 0;
      while (i < n && Math.abs(d[i]) <= 0.2) i++;   // the click: the peak just after the first loud sample
      for (let j = i; j < Math.min(n, i + Math.ceil(sr * 0.003) + 1); j++) if (Math.abs(d[j]) > m) { m = Math.abs(d[j]); at = j; }
      rec.off = at / sr + 0.08; rec.dur = Math.max(0, Math.min(e[0], buf.duration - rec.off)); rec.buf = buf;
      TALK.keep += buf.duration;
      for (const [k2, c2] of TALK.clips) { if (TALK.keep <= TALK_KEEP) break; if (c2.buf && c2 !== rec) { TALK.keep -= c2.buf.duration; TALK.clips.delete(k2); } }
    }, fail);
    if (p && p.catch) p.catch(fail);
  } catch (err) { fail(); }
  return null;
}

// ---- lines ---------------------------------------------------------------------
// A line to say: the pieces of `id` with the fillers of each slot between them, as [voice, key, piece]. Null if
// the voice lacks the line or a filler, so the caller can say something else.
function tline(voice, id, ...slots) {
  const p = TALK.packs[voice], fr = p && id && p[id];
  if (!fr || fr.length !== slots.length + 1) return null;
  const parts = [];
  for (let k = 0; k < fr.length; k++) {
    if (fr[k][1]) parts.push([voice, id, k]);
    if (k < slots.length) {
      if (!slots[k]) return null;
      for (const f of slots[k]) { if (!p[f]) return null; parts.push([voice, f, 0]); }
    }
  }
  return { say: voice, id, parts };
}
// `base` itself, or one of its variants (base.1, base.2...), the ones said lately last. `at`: a line rendered
// whole for each value of a name (base.1@Fort Ansel).
function tvar(voice, base, at) {
  const p = TALK.packs[voice], tail = at != null ? '@' + at : '';
  if (!p) return '';
  if (p[base + tail]) return base + tail;
  const key = voice + '|' + base + tail, said = i => voice + '/' + i.slice(0, i.length - tail.length);
  let ids = TALK.vars[key];
  if (!ids) ids = TALK.vars[key] = Object.keys(p).filter(k => k.startsWith(base + '.') && k.endsWith(tail) && /^\d+$/.test(k.slice(base.length + 1, k.length - tail.length)));
  if (!ids.length) return '';
  const fresh = ids.filter(i => !TALK.recent.includes(said(i)));
  return fresh.length ? rnd.pick(fresh) : ids.reduce((a, b) => (TALK.recent.indexOf(said(a)) < TALK.recent.indexOf(said(b)) ? a : b));
}
// A variant of `base` with its slots filled, marked as said so the next one asked for differs.
function TL(voice, base, ...slots) { const l = tline(voice, tvar(voice, base), ...slots); if (l) talkRemember(voice + '/' + l.id); return l; }
// The same for a line rendered whole for each value (`at`): the city, the hour.
function TW(voice, base, at) { const id = tvar(voice, base, at), l = tline(voice, id); if (l) talkRemember(voice + '/' + id.split('@')[0]); return l; }
// The fillers of a slot, by what they name.
const SAY_COLOR = Object.assign({ '#ffc93c': 'yellow', '#fdfbf5': 'white', '#2c3358': 'navy', '#33395a': 'navy' }, COLOR_NAME);
const PLACE_SITE = { gas: 'gas', motel: 'motel', scrapyard: 'scrap', farm: 'farm', quarry: 'quarry', airstrip: 'airstrip', speedway: 'speedway', lighthouse: 'light', marina: 'marina' };
const fD = d => { if (d == null || d < 0) return null; const n = W.districts[d].name, i = n.indexOf(' '); return ['dpre:' + n.slice(0, i), 'dsuf:' + n.slice(i + 1)]; };
const fGang = d => { const m = d != null && d >= 0 && /^the (\S+) (\S+)$/.exec(W.districts[d].gang.name); return m ? ['ga:' + m[1], 'gb:' + m[2]] : null; };
const fCity = () => ['city:' + W.towns[0].name];
const fCar = c => (c && SAY_COLOR[c.color] ? ['acol:' + SAY_COLOR[c.color], 'model:' + c.type] : null);
const fHour = () => ['hour:' + (Math.floor(G.clock / 60) % 12 || 12)];
// A place to say: `d`, a district, or `w`, one of the `where` fillers ("on the county highway").
function talkPlace(x, y) {
  const p = placeOf(x, y);
  return p.d != null ? { d: p.d } : { w: p.s ? PLACE_SITE[p.s.kind] || 'country' : p.o ? (p.o.metro ? 'city' : 'edge') : p.k };
}
// The line `base.d` with the district, or `base.w` with where it is.
const tPlace = (voice, base, pl, ...more) => (pl.d != null ? TL(voice, base + '.d', fD(pl.d), ...more) : TL(voice, base + '.w', ['where:' + pl.w], ...more));
const carOf = v => (v ? { type: v.type, color: v.color, boat: !!v.t.boat, cop: isCop(v) } : null);

// ---- the wire: what has happened, for the news, the sports desk and breaking news ----------------------------
function talkNews(k, o) { TALK.wire.push(Object.assign({ k, t: G.time }, o)); if (TALK.wire.length > 40) TALK.wire.shift(); }
// A race the player finished: `n` the place, 0 out of the money.
function talkRace(q, n) { talkNews('race', { n, circuit: q.type === 'circuit', pl: talkPlace(P.x, P.y), car: carOf(P.veh) }); }
const wireFresh = (k, used) => TALK.wire.filter(w => w.k === k && !w[used] && G.time - w.t < 900);
// Each frame of play: the chase (heat 2 and up) and what changes in the save. Most news needs no hook in the game.
function talkWatch() {
  if (G.state !== 'play' || G.paused || !W) return;
  if (G.time < TALK.lastT || !TALK.seen) talkReset();
  TALK.lastT = G.time;
  const lv = G.heat.level, st = S.stats, seen = TALK.seen;
  let ch = TALK.chase;
  if (!ch && lv >= 2) {
    ch = TALK.chase = { t: G.time, car: carOf(P.veh), pl: talkPlace(P.x, P.y), lv, told: false, heli: !!G.heli, blocks: lv >= 3, all: lv >= 5, esc: st.escapes, bust: st.busts, ko: st.kos };
    talkFlash('chase');
  }
  if (ch) {
    if (!ch.car && P.veh) ch.car = carOf(P.veh);
    if (lv > ch.lv) ch.lv = lv;
    if (G.frame % 30 === 0) ch.cops = Math.max(ch.cops || 0, copsNear());
    if (lv >= 3 && !ch.blocks) { ch.blocks = true; talkFlash('blocks'); }
    if (lv >= 5 && !ch.all) { ch.all = true; talkFlash('all'); }
    if (G.heli && !ch.heli) { ch.heli = true; talkFlash('heli'); talkNews('heli'); }
    if (lv === 0) {
      ch.out = st.busts > ch.bust ? 'caught' : st.kos > ch.ko ? 'ko' : 'lost'; ch.end = G.time;
      talkNews('chase', ch); TALK.chase = null;
      if (ch.told) talkFlash(ch.out);
    }
  }
  if (st.helis > seen.helis) { seen.helis = st.helis; talkNews('helidown'); talkFlash('helidown'); }
  if (st.heists > seen.heists) { seen.heists = st.heists; talkNews('heist'); talkFlash('heist'); }
  S.districts.forEach((x, i) => {
    if (x.owned && !seen.own[i]) { seen.own[i] = true; talkNews('take', { d: i }); talkFlash('take'); }
    if (x.big && !seen.big[i]) { seen.big[i] = true; if (!x.owned) talkNews('big', { d: i }); }
  });
  if (S.won && !seen.won) { seen.won = true; talkNews('won'); }
}
function talkSeen() {
  const st = S.stats, s = TALK.seen || (TALK.seen = { news: {} });
  s.helis = st.helis; s.heists = st.heists; s.won = !!S.won;
  s.own = S.districts.map(x => !!x.owned); s.big = S.districts.map(x => !!x.big);
}
// A new game, or a save loaded: the wire starts again.
function talkReset() { TALK.wire = []; TALK.chase = null; TALK.flash = []; TALK.seen = null; talkSeen(); const st = S.stats; TALK.seen.news = { stolen: st.stolen + st.jacked, sold: st.sold, fares: st.fares, smashed: st.smashed }; }
// Breaking news waits for a listener: an item only goes up while somebody listens (or the chase is on when they tune in).
function talkFlash(k) { if (TALK.on && !TALK.flash.includes(k)) { if (!TALK.flash.length) TALK.flashT = G.time; TALK.flash.push(k); } }

// ---- the station computer ------------------------------------------------------------
// The old machine from the RoboTalk days, which reads everything that changes (names, cars, places, numbers) in
// the browser's own voice, so the hosts only say whole sentences. A browser with no English voice has no computer,
// and the hosts say the names themselves, cut into their sentences (the fallback lines of the script). Nor does one
// whose English voices are all eSpeak (`robotVoice`), which the user found sounded bad: Linux browsers speak through
// speech-dispatcher, which Chrome names "English (America) espeak-ng" and Firefox does not name at all (its voice
// URIs start urn:moz-tts:speechd:). Firefox there also takes the volume as louder than normal. The voice is outside
// WebAudio: it skips the door speaker, and COMP_VOL sets its level, a share of the voice's own, times the radio's level.
const COMP_VOL = 1;
const robotVoice = v => /espeak/i.test(v.name + ' ' + v.voiceURI) || /^urn:moz-tts:speechd:/.test(v.voiceURI || '');
function compVoice() {
  const ss = window.speechSynthesis;
  if (!ss || !window.SpeechSynthesisUtterance) return null;
  if (TALK.voice) return TALK.voice;
  const en = ss.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang) && !robotVoice(v));   // none yet: they may still come (voiceschanged)
  if (!en.length) return null;
  const rank = v => (/natural|neural|online|google|samantha|daniel|karen|moira|serena|aria|jenny|guy|libby|ryan/i.test(v.name) ? 0 : 2) + (/en[-_](US|GB)/i.test(v.lang) ? 0 : 1);   // as RoboTalk had it
  return (TALK.voice = en.sort((a, b) => rank(a) - rank(b))[0]);
}
if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => { TALK.voice = null; });
const CP = text => (compVoice() ? { speak: text } : null);
// What the computer calls things.
const SAY_MODEL = { compact: 'Pip hatchback', sedan: 'Tern sedan', taxi: 'Bay Cab', sports: 'Kestrel GT', muscle: 'Brawler muscle car', super: 'Peregrine supercar', suv: 'Ridgeback four by four',
  buggy: 'Sandflea buggy', pickup: 'Burro pickup', van: 'Haulier van', truck: 'Oxcart truck', bus: 'Bayliner bus', tractor: 'Old Ox tractor', police: 'police patrol car', pursuit: 'police Interceptor',
  swat: 'Bulwark armored truck', ecity: 'Firefly electric car', esedan: 'Eel electric sedan', epickup: 'Manta electric pickup', bike: 'Wasp sport bike', cruiser: 'Longhorn motorcycle',
  dirtbike: 'Hornet dirt bike', scooter: 'Gnat scooter', escooter: 'Moth electric scooter', bicycle: 'Roadster bicycle', mtb: 'Goat mountain bike', skiff: 'fishing skiff', speedboat: 'Marlin speedboat',
  jetski: 'Skeeter jet ski', pboat: 'harbor patrol boat' };
const SAY_WHERE = { highway: 'on the county highway', bridge: 'on the Bay Bridge', river: 'on the river bridge', bay: 'out on the bay', sea: 'out on open water', back: 'on the back roads',
  dirt: 'on the dirt tracks', forest: 'in the pine barrens', flats: 'out on the dry flats', fields: 'out in the farmland', shore: 'along the shore', country: 'out in open country',
  speedway: 'at the speedway', quarry: 'out at the quarry', airstrip: 'at the airstrip', light: 'out by the lighthouse', marina: 'down at the marina', motel: 'outside the motel',
  farm: 'out by the farms', scrap: 'at the scrapyard', gas: 'at a gas station', edge: 'on the edge of town', city: 'on the edge of the city' };
const cap = t => t[0].toUpperCase() + t.slice(1);
const carSay = c => { const col = SAY_COLOR[c.color]; return (col ? (/^[aeiou]/.test(col) ? 'an ' : 'a ') + col + ' ' : 'a ') + (SAY_MODEL[c.type] || VTYPES[c.type].name); };
const inSay = pl => (pl.d != null ? 'in ' + W.districts[pl.d].name : SAY_WHERE[pl.w] || 'somewhere in the county');
const placeSay = pl => (pl.d != null ? W.districts[pl.d].name : cap(SAY_WHERE[pl.w] || 'somewhere in the county'));
const gangSay = d => cap(W.districts[d].gang.name);
const kmh = v => Math.round(Math.abs(v.speed) * 0.36);
const heading = v => ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][(Math.round(Math.atan2(v.vy, v.vx) / (Math.PI / 4)) + 8) % 8];
const copsNear = () => G.vehicles.filter(c => c.npc && !c.wreck && !c.gone && isCop(c) && c.ai && c.ai.kind === 'police' && dist(c.x, c.y, P.x, P.y) < 1400).length;
const clockSay = () => { const m = Math.floor(G.clock) % 1440, h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' A M' : ' P M'); };
const lasted = s => { s = Math.max(1, Math.round(s)); return s < 60 ? s + ' seconds' : Math.floor(s / 60) + (s < 120 ? ' minute' : ' minutes') + (s % 60 ? ', ' + (s % 60) + ' seconds' : ''); };
const pickOf = a => a[Math.floor(Math.random() * a.length)];

// ---- the show ----------------------------------------------------------------------
const seq = (...s) => s.flat(Infinity).filter(Boolean);
// The items of a segment, { t, l, later }, chosen first (what makes it in stays as it was), then put in order: tier
// by tier, the items within a tier shuffled. `later`: an item that should not open the segment (it starts "And now")
// while another of its tier can.
function inTiers(items) {
  const out = [...new Set(items.map(x => x.t))].sort((a, b) => a - b).flatMap(t => shuffled(items.filter(x => x.t === t)));
  if (out.length > 1 && out[0].later) { const i = out.findIndex(x => x.t === out[0].t && !x.later); if (i > 0) [out[0], out[i]] = [out[i], out[0]]; }
  return out.map(x => x.l);
}
// The stings between segments. The user found a full jingle at every turn a lot, and asked for muted ones between
// similar segments. SEG_KIN: the desk (a full sting in, a bed under it) and the talk (the hosts and the callers).
// A segment that hands over to one of its own kind closes on `softout` (`outCue`), and the short host bits among
// the talk open on a soft sting of their own (the Request Line and Mindful Miles on `soft`, The Numbers on `softnum`,
// the horoscope on `softstar`): all are the call on a glockenspiel, vibes, a chime or a celesta, short, with no brass and no drums. The ident, a long-form piece, the desk and the adverts keep their full stings.
const SEG_KIN = { news: 'desk', traffic: 'desk', sports: 'desk', chat: 'talk', calls: 'talk', request: 'talk', numbers: 'talk', mindful: 'talk', feature: 'talk', ident: 'talk' };
const outCue = () => ({ cue: SEG_KIN[TALK.kind] && SEG_KIN[TALK.kind] === SEG_KIN[TALK.after] ? 'softout' : 'out', after: 0.35 });
// Whether `round` may follow `hist`, the segments just played (oldest first).
function roundOk(round, hist) {
  const all = hist.concat(round), f = round.indexOf('feature');
  if (f >= 0 && round[f - 1] !== 'ads') return false;
  for (let i = hist.length; i < all.length; i++) {
    const k = all[i], gap = ROUND_GAP[k] || 3;
    for (let j = Math.max(0, i - gap + 1); j < i; j++) if (all[j] === k) return false;
    if (i && ROUND_APART.includes(all[i - 1] + '>' + k)) return false;
  }
  return true;
}
// The next round: The Numbers only with the station computer to read them. While the next long-form piece is still
// loading (just after you tune in, on a slow line), it comes fifth or later, or its ad break would leave it out of
// the round.
function planRound(hist) {
  const kinds = TALK_ROUND.filter(k => (k !== 'numbers' || compVoice()) && !titleOff(k)), early = segReady('feature') ? 0 : 4;
  for (let i = 0; i < 2000; i++) { const r = shuffled(kinds); if (roundOk(r, hist) && r.indexOf('feature') >= early) return r; }   // about one shuffle in fifty passes
  return kinds;
}
const planNext = () => { if (!TALK.plan.length) TALK.plan = planRound(TALK.hist); return TALK.plan[0]; };
// Whether a segment has something to say: The Numbers needs the computer, a long-form piece its pack, Mindful Miles
// Kai's, and neither of those two plays on the title card (a round planned in a game is still under way there).
const segReady = k => titleOff(k) ? false : (k === 'numbers' ? !!compVoice() : k === 'feature' ? !!(TALK.next && TALK.pieces[TALK.next]) : k === 'mindful' ? TALK.got.has('kai') : true);
function nextSegment() {
  talkLoad();   // the fallback, if the browser has lost its voice since
  for (let tries = 0; tries < 6; tries++) {   // one with nothing to say gives way to the next
    const kind = TALK.n === 0 ? 'ident' : (planNext(), TALK.plan.shift());
    if (titleOff(kind)) continue;
    TALK.n++;
    TALK.hist.push(kind); if (TALK.hist.length > 8) TALK.hist.shift();
    TALK.kind = kind; TALK.after = planNext();   // this segment, and the one after it
    const seg = SEGMENTS[kind]();
    if (seg.steps.some(s => s.say || s.speak)) return seg;
  }
  return SEGMENTS.ident();
}
const dayPart = () => { const h = (G.clock / 60) % 24; return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 22 ? 'evening' : 'night'; };
// The fallback for a chase: the host says where and what, the names cut in.
function chaseLines(ch, voice, base) {
  const c = ch.car;
  return seq(c && c.boat ? TL(voice, ch.pl.d != null ? base + '.boat.d' : base + '.boat', ch.pl.d != null ? fD(ch.pl.d) : ['where:' + ch.pl.w]) || tPlace(voice, base + '.chase', ch.pl) : tPlace(voice, base + '.chase', ch.pl),
    c ? (c.cop && TL(voice, base + '.cop')) || (c.boat && TL(voice, base + '.boatis', fCar(c))) || TL(voice, base + '.car', fCar(c)) : null);
}
const thanks = () => (Math.random() < 0.45 ? TL('host', 'comp.thanks') : null);
const SEGMENTS = {
  ident() {
    const m = G.clock % 60, r = Math.random(), H = b => TL('host', b), comp = !!compVoice();
    const say = (comp && r < 0.2 && seq(H('time.ask'), CP('The time is ' + clockSay() + '.'), Math.random() < 0.5 ? H('comp.thanks.1') : null))
      || (comp && r < 0.27 && CP('Station identification. Bay Talk, ten ninety, A M. Time on the air without a break: ' + lasted(G.time) + '.'))
      || (m < 25 && r < 0.45 && TW('host', 'time', Math.floor(G.clock / 60) % 12 || 12))
      || (r > 0.8 && TW('host', 'city', W.towns[0].name)) || H('ident');
    return { show: 'Bay Talk', steps: seq({ cue: 'ident' }, say, { gap: 0.6 }) };
  },
  news() {
    const s = TALK.seen.news, st = S.stats, items = [], H = (b, ...sl) => TL('host', b, ...sl), comp = !!compVoice();
    const ch = TALK.chase;
    const add = (t, l, later) => items.push({ t, l, later });   // tiers: the chase (the top story), the hard news, the county's goings-on, the odd stories
    if (ch && ch.lv >= 2) add(0, comp && ch.car ? seq(H('news.chase.in'), CP('Police are chasing ' + carSay(ch.car) + ' ' + inSay(ch.pl) + ', right now.'), H('news.chase.on')) : seq(chaseLines(ch, 'host', 'news'), H('news.chase.on')));
    for (const w of wireFresh('chase', 'news').slice(-1)) {
      w.news = true;
      const res = { lost: 'the car got away', caught: 'the driver was caught', ko: 'the driver went to the clinic' }[w.out];
      add(0, comp && w.car ? seq(H('news.chase.in'), CP('Police chased ' + carSay(w.car) + ' ' + inSay(w.pl) + '. Chase length: ' + lasted(w.end - w.t) + '. Result: ' + res + '.'), H('news.chase.' + w.out))
        : seq(chaseLines(w, 'host', 'news'), H('news.chase.' + w.out)));
    }
    for (const w of wireFresh('take', 'news').slice(-1)) {
      w.news = true;
      add(1, comp ? seq(H('news.take.in'), CP(W.districts[w.d].name + ' has new management. The previous management, ' + W.districts[w.d].gang.name + ', could not be reached for comment.'), thanks())
        : seq(H('news.take', fD(w.d)), H('news.take.gang', fGang(w.d))));
    }
    for (const w of wireFresh('big', 'news').slice(-1)) { w.news = true; add(1, comp ? CP('Police report something big in ' + W.districts[w.d].name + ' last night. They do not know what it was. Neither do I.') : H('news.big', fD(w.d))); }
    for (const k of ['heist', 'helidown', 'won']) for (const w of wireFresh(k, 'news').slice(-1)) { w.news = true; add(1, H('news.' + k)); }
    for (const w of wireFresh('heli', 'news').slice(-1)) { w.news = true; if (!items.length) add(1, H('news.heli')); }
    if (st.fares - s.fares >= 3) { s.fares = st.fares; add(2, H('news.cab')); }
    if (st.sold > s.sold && Math.random() < 0.6) { s.sold = st.sold; add(2, H('news.chop')); }
    if (st.stolen + st.jacked - s.stolen >= 2) {
      s.stolen = st.stolen + st.jacked;
      add(2, comp ? seq(H('news.stolen.in'), CP('Cars taken without asking in the county this year: ' + Math.max(3, s.stolen) + '. Cars given back: zero.'), H('news.stolen.after')) : H('news.stolen'), comp);   // news.stolen.in: And now, ...
    }
    const D = W.districts, held = D.filter(d => S.districts[d.id].owned), free = D.filter(d => !S.districts[d.id].owned);
    if (items.length < 3 && held.length && Math.random() < 0.4) {
      const d = rnd.pick(held);
      add(2, comp ? seq(H('news.held.in'), CP(d.name + '. Protection payments collected on time: one hundred percent. Complaints: none. Complaints allowed: none.')) : H('news.held', fD(d.id)));
    }
    if (items.length < 3 && free.length) {
      const d = rnd.pick(free), n = 3 + Math.floor(Math.random() * 60), g = gangSay(d.id);
      add(2, comp ? seq(H('news.gang.in'), CP(pickOf([
        d.name + '. ' + g + ' say it belongs to them. Graffiti reported this week: ' + n + ' square metres.',
        'Complaints about loud cars at night, in ' + d.name + ': ' + n + '. Complaints answered: zero. ' + g + ' deny everything.',
        g + ' still run ' + d.name + ', and they would like everyone to know it.',
        'Shop windows broken in ' + d.name + ' this week: ' + n + '. ' + g + ' say it was the wind.',
        d.name + '. Parking tickets written this week: ' + n + '. Parking tickets paid: zero. Traffic wardens still in ' + d.name + ': zero.',
        g + ' held a meeting in ' + d.name + ' last night. It was in the middle of the road. Traffic waited ' + n + ' minutes.',
        'Car alarms heard in ' + d.name + ' overnight: ' + n + '. Car alarms that stopped anything: zero.',
        g + ' have asked the council for a new name for ' + d.name + '. They suggested: ' + g + ' Town. The council is thinking about it.',
      ])), thanks()) : seq(H('news.gang', fD(d.id)), H('news.gang.who', fGang(d.id))));
    }
    while (items.length < 3) add(3, H('news.odd'));
    return { show: 'The news', steps: seq({ cue: 'news' }, TW('host', 'news.open.' + dayPart(), W.towns[0].name), inTiers(items.slice(0, 4)), H('news.close'), outCue()) };
  },
  traffic() {
    const A = (b, ...sl) => TL('anchor', b, ...sl), v = P.veh, pl = talkPlace(P.x, P.y), out = [], comp = !!compVoice(), add = (t, l) => out.push({ t, l });   // tiers: the chase, the police, the roads
    if (TALK.chase) add(0, comp ? seq(A('tw.chase.in'), CP(placeSay(pl) + '. Police cars: ' + Math.max(1, copsNear()) + '.')) : tPlace('anchor', 'tw.chase', pl));
    if (G.heat.level >= 3) add(1, A('tw.blocks'));
    if (G.heli) add(1, A('tw.heli'));
    const fast = !TALK.chase && v && !v.t.boat && Math.abs(v.speed) > Math.max(180, v.t.max * 0.6);
    if (comp && v && !v.t.boat && (fast || Math.random() < 0.4)) {   // the traffic camera has you
      const limit = pl.d != null ? 50 : pl.w === 'highway' ? 90 : 70, k = kmh(v);
      add(2, seq(A('tw.cam'), CP('Camera ' + (2 + Math.floor(Math.random() * 30)) + '. ' + placeSay(pl) + '. ' + cap(carSay(carOf(v))) + (k < 5 ? ', not moving.' : ', at ' + k + ' kilometres an hour, heading ' + heading(v) + '.') + (k > limit ? ' The limit is ' + limit + '.' : '')), k > limit ? A('tw.cam.after') : null));
    } else if (fast) add(2, seq(tPlace('anchor', 'tw.fast', pl), A('tw.fast.car', fCar(carOf(v)))));
    const s = TALK.seen.news;
    if (S.stats.smashed - s.smashed >= 6) { s.smashed = S.stats.smashed; add(2, A('tw.smash')); }
    if (W.oldBridge && out.length < 2 && !TALK.recent.includes('anchor/tw.bridge.1') && Math.random() < 0.35) add(2, A('tw.bridge'));   // a standing item: the old lift bridge is still up
    while (out.length < 2) add(2, A('tw.road'));
    const w = G.wx, h = (G.clock / 60) % 24, temp = Math.round(16 + 9 * Math.sin((h - 9) / 24 * Math.PI * 2) + (G.rain > 0.3 ? -4 : 0));
    const wx = comp && Math.random() < 0.6 ? seq(A('tw.wx.in'), CP('Temperature: ' + temp + ' degrees. Rain: ' + (G.rain > 0.3 ? 'yes' : 'no') + '. Chance of rain in the next hour: ' + (G.rain > 0.3 ? 100 : !w.on && w.t < 120 ? 80 : 10 + Math.floor(Math.random() * 15)) + ' percent. Road surface: ' + (G.wet > 0.3 ? 'wet' : 'dry') + '.')) : null;
    return { show: 'Traffic and weather', steps: seq({ cue: 'traffic' }, A('tw.open'), inTiers(out), A(talkWeather()), wx, A('tw.close'), outCue()) };
  },
  sports() {
    const A = (b, ...sl) => TL('anchor', b, ...sl), out = [], comp = !!compVoice(), add = (t, l) => out.push({ t, l });   // tiers: the results, the odd items
    for (const w of wireFresh('race', 'sports').slice(-2)) {
      w.sports = true;
      if (comp && w.car) add(0, seq(w.circuit ? A('sp.circuit.in') : A('sp.race.in'), CP((w.circuit ? 'Hotwire Speedway, five laps. ' : 'Street race, ' + placeSay(w.pl) + '. ') + (w.n ? ['First', 'Second', 'Third'][w.n - 1] + ' place: ' : 'Out of the top three: ') + carSay(w.car) + '.'),
        w.n === 1 ? A('sp.race.after') : !w.n ? A('sp.race.after.lost') : null));
      else add(0, seq(w.circuit ? A('sp.circuit') : w.pl.d != null ? A('sp.race.d', fD(w.pl.d)) : A('sp.race.county'), w.n ? A('sp.race.p' + w.n, fCar(w.car)) : A('sp.race.lost', fCar(w.car))));
    }
    for (const w of wireFresh('medal', 'sports').slice(-2)) {
      w.sports = true;
      add(0, seq(A('sp.ev.' + w.kind + '.m' + w.medal), comp && w.secs ? [A('sp.ev.time'), CP('Time: ' + w.secs + ' seconds.' + (w.pb ? ' A personal best.' : ''))] : w.pb && w.medal ? A('sp.pb') : null));
    }
    for (const w of wireFresh('champ', 'sports')) { w.sports = true; add(0, A('sp.champ')); }
    while (out.length < 2) add(1, A('sp.odd'));
    return { show: 'Sports', steps: seq({ cue: 'sports' }, A('sp.open'), inTiers(out.slice(0, 3)), A('sp.close'), outCue()) };
  },
  calls() {
    const H = b => TL('host', b), v = P.veh, calls = [], who = shuffled(callersIn());
    // the owner of the car you are in, once per car: a car taken from somebody (v.taken, in enterVehicle), not a boat or a bike ("my car")
    if (v && v.taken && !v.called && !v.t.pedal && !v.t.boat && !v.t.bike && !isCop(v) && SAY_COLOR[v.color] && Math.random() < 0.7) { v.called = true; calls.push(callMine(v, who.pop())); }
    const ch = wireFresh('chase', 'calls').pop();
    if (ch && ch.car && Math.random() < 0.7) { ch.calls = true; calls.push(callChase(ch, who.pop())); }
    const left = Object.keys(CALLS).filter(k => !TALK.recent.includes('call/' + k));
    while (calls.length < 2 && left.length) { const k = left.splice(Math.floor(Math.random() * left.length), 1)[0]; talkRemember('call/' + k); calls.push(callScripted(k, who)); }
    const out = [{ cue: 'calls' }, H('lf.open')];
    shuffled(calls).forEach((c, i) => { if (i) out.push(H('lf.next')); out.push(...c); });   // the calls in any order, each as it was written
    return { show: 'Lost and Found', steps: seq(out, H('lf.close'), outCue()) };
  },
  // A caller asks for a song, and a piece or song of the music stations plays, from the start. More often than not
  // they ask for it by name (c.req.song@), for anything by its artist (c.req.by@, and Hal picks one of theirs) or,
  // for a Brinelight song, by what it is about (c.req.brine.); talk.py gives each request by name to two of the callers.
  // Otherwise they ask for a kind of song, and Hal picks one.
  request() {
    const H = b => TL('host', b), host = TALK.packs.host || {}, key = t => t.st + '/' + t.id;
    const all = SCORES.filter(p => !p.bad).concat(TRACKS.filter(t => !t.bad)).filter(t => host['song.in@' + key(t)] || compVoice());
    if (!all.length) return { show: 'Request Line', steps: [] };
    const fresh = all.filter(t => !TALK.recent.includes('song/' + key(t))), pool = bonusOrOwn(fresh.length ? fresh : all);   // Brinelight's now and then
    const asker = id => { const c = callersIn().filter(v => TALK.packs[v] && TALK.packs[v][id]); return c.length ? rnd.pick(c) : null; }, asks = [];   // two callers have each
    for (const t of pool) for (const [id, reply] of [['c.req.song@' + key(t), 'req.song'], ['c.req.by@' + slugOf(t.by), 'req.by'], FROM_BRINELIGHT.includes(t.id) ? ['c.req.brine.' + t.id, 'req.brine'] : []]) {
      const c = id && asker(id);
      if (c) asks.push({ t, c, id, reply });
    }
    if (asks.length && Math.random() < REQ_NAMED) {
      const a = rnd.pick(asks), t = a.t;
      talkRemember('song/' + key(t));
      return { show: 'Request Line', steps: seq({ cue: 'soft' }, H('req.open'), tline(a.c, a.id), H(t.by === HOSTS_BY && a.reply !== 'req.brine' ? 'req.own' : a.reply),
        tline('host', 'song.in@' + key(t)) || CP('Now playing: ' + t.title + ', by ' + t.by + '.'), { gap: 0.3 }, { song: t, cut: reqCut(t) },
        tline('host', 'song.out@' + key(t)) || CP('That was ' + t.title + ', by ' + t.by + '.'), H('req.close'), { gap: 0.4 }) };
    }
    const t = rnd.pick(pool), c = rnd.pick(callersIn()), k = rnd.pick(['car', 'thief', 'feel', 'loud', 'any']);
    talkRemember('song/' + key(t));
    return { show: 'Request Line', steps: seq({ cue: 'soft' }, H('req.open'), TL(c, 'c.req.' + k), H('req.' + k),
      tline('host', 'song.in@' + key(t)) || CP('Now playing: ' + t.title + ', by ' + t.by + '.'), { gap: 0.3 }, { song: t, cut: reqCut(t) },
      tline('host', 'song.out@' + key(t)) || CP('That was ' + t.title + ', by ' + t.by + '.'), H('req.close'), { gap: 0.4 }) };
  },
  // The station computer's own time: The Numbers (the county's year, which is mostly yours), or the car horoscope.
  numbers() {
    const H = b => TL('host', b), pre = TALK.horo;
    TALK.horo = null;
    if (!compVoice()) return { show: 'Bay Talk', steps: [] };
    const c = pre && pre.n === TALK.n - 1 ? pre.car : horoCar();   // what the ad break before it promised, else a roll now
    if (c) {
      const d = rnd.pick(W.districts).name;
      return { show: 'The car horoscope', steps: seq({ cue: 'softstar' }, H('horo.open'), CP('Horoscope for ' + SAY_COLOR[c.color] + ' ' + (SAY_MODEL[c.type] || VTYPES[c.type].name) + 's. ' + pickOf([
        'You will travel far today, though perhaps not with your owner.', 'A stranger will open your door. Do not let them. You cannot stop them.', 'Avoid ' + d + '. You know why.',
        'Your lucky colour is the colour you will be painted next.', 'Your lucky number is ' + (2 + Math.floor(Math.random() * 97)) + '. Your unlucky number is the police.',
        'Someone will love you for your engine. It will not last.', 'Today is a good day to be parked somewhere quiet. You will not be.', 'Romance is in the air. So is your back bumper.',
        'A long journey awaits. Your driver has not decided where. Neither have the police.', 'You will meet a tall, dark tow truck.', 'Money is coming your way. It will be counted in the back seat.',
        'A change of colour is in your future. Paint and Plates is open until late.', 'Your speedometer will reach new heights. Your insurance will follow.', 'Beware of open doors and friendly strangers with two wires.',
      ]) + ' ' + pickOf(['Horoscope for all other cars: the same as yesterday.', 'Horoscope for boats: wet.', 'Horoscope for bicycles: please stay on the cycle path.'])), H('horo.close'), { gap: 0.5 }) };
    }
    const st = S.stats, n = st.stolen + st.jacked, owned = S.districts.filter(x => x.owned).length, facts = [];
    facts.push('Cars taken without asking, this year: ' + n + '. Cars given back: zero.');
    if (st.jacked) facts.push('Cars taken while their drivers were still in them: ' + st.jacked + '.');
    if (st.dist > 20000) facts.push('Distance driven by the county\'s busiest driver: ' + Math.round(st.dist / 10000) + ' kilometres.');
    if (st.escapes || st.busts) facts.push('Police chases escaped: ' + st.escapes + '. Police chases not escaped: ' + st.busts + '.');
    if (st.helis) facts.push('Police helicopters lost: ' + st.helis + '. Police helicopters left: fewer.');
    if (st.bestChain) facts.push('Longest stunt chain: ' + st.bestChain + ' points.');
    if (st.wins) facts.push('Street races won: ' + st.wins + '.');
    if (st.fares) facts.push('Bay Cab fares picked up: ' + st.fares + '.');
    if (st.sold) facts.push('Cars sold for parts: ' + st.sold + '.');
    if (st.wrecked) facts.push('Cars wrecked: ' + st.wrecked + '. Lamp posts: not counted.');
    if (st.earned) facts.push('Money made, honestly or otherwise: ' + st.earned + ' dollars.');
    facts.push('Neighborhoods under new management: ' + owned + ' of ' + W.districts.length + '.');
    facts.push('Hidden tapes found: ' + S.tapes.filter(Boolean).length + ' of ' + W.tapes.length + '.');
    const shown = shuffled(facts).slice(0, 4);
    return { show: 'The Numbers', steps: seq({ cue: 'softnum' }, H('num.open'), CP(shown.join(' ') + ' ' + pickOf(['Seagulls: many.', 'Hosts who are human: zero.', 'Number of numbers: ' + (shown.length + 1) + '.'])), H('num.close'), { gap: 0.5 }) };
  },
  // Mindful Miles: Kai Miles's guided meditation for drivers, from how you drive right now. Its parts are made as they
  // come on air (`later`, in stepTalk), so the computer reads your speed of that moment, not of the open.
  mindful() {
    if (!TALK.got.has('kai')) return { show: 'Mindful Miles', steps: [] };
    const said = new Set(), m = mmVeh();   // said: what one part has said that another should not say again (the car taken)
    return { show: 'Mindful Miles', steps: seq({ cue: 'soft' }, TLof('kai', ['mm.open', m.car && 'mm.open.car', !m.boat && 'mm.open.land']), { later: () => mmArrive(said) }, { later: mmNotice }, { later: () => mmTrue(said) }, { later: mmEnd }, outCue()) };
  },
  // A long-form piece, if the next one has loaded (else an ident, and it plays next time round).
  feature() {
    const id = TALK.next, p = id && TALK.pieces[id];
    pieceAhead();
    if (!p) return { show: 'Bay Talk', steps: [] };
    return { show: p.show, piece: id, steps: seq({ cue: 'ident' }, p.steps.map(([v, x]) => (v === 'comp' ? CP(x) : tline(v, x))), { done: id }, outCue()) };
  },
  // Hal and Rosa, between segments.
  chat() {
    const left = CHATS.filter((c, i) => !TALK.recent.includes('chat/' + i)), c = left.length ? rnd.pick(left) : rnd.pick(CHATS);
    talkRemember('chat/' + CHATS.indexOf(c));
    return { show: 'Bay Talk', steps: seq(c.map(([voice, id]) => (voice === 'comp' ? CP(id) : tline(voice, id))), { gap: 0.5 }) };
  },
  ads() {
    const pool = [], H = b => TL('host', b), comp = !!compVoice();
    for (const voice of ['ad', 'ad2']) for (const id of Object.keys(TALK.packs[voice] || {})) if (id.startsWith('ad.')) pool.push(() => tline(voice, id));
    const motel = W.sites.find(s => s.kind === 'motel'), mi = motel ? NM.motel.indexOf(motel.name) : -1;
    if (mi >= 0) pool.push(() => tline('ad', 'motel.' + mi));
    if (G.state === 'play') for (const type of ['garage', 'modshop', 'clinic', 'dealer', 'hardware', 'chop']) {   // a live read for the nearest shop of each kind (in a game: it says how far your car is)
      let best = null, bd = Infinity;
      for (const p of W.pois) if (p.type === type && p.d >= 0) { const d = dist(p.x, p.y, P.x, P.y); if (d < bd) { bd = d; best = p; } }
      if (best) pool.push(() => (comp ? seq(TL('host', 'live.' + type + '.in'), CP('Nearest: ' + best.name.replace('&', 'and') + ', in ' + W.districts[best.d].name + '. ' + Math.max(10, Math.round(bd / 100) * 10) + ' metres from your car. We know where your car is.'))
        : TL('host', 'live.' + type, fD(best.d))));
    }
    while (TALK.plan.length && !segReady(TALK.plan[0])) TALK.plan.shift();   // the host names what really comes next: a piece not yet loaded waits for another round
    const next = TALK.after = planNext(), piece = next === 'feature' ? 'next.' + TALK.next.split('.')[0] : null;   // next.theatre: the piece after the break
    if (next === 'numbers') TALK.horo = { car: horoCar(), n: TALK.n };   // The Numbers or the car horoscope: decided now, so the tease names the one that comes
    const up = piece && tvar('host', piece) ? piece : next === 'numbers' && TALK.horo.car ? 'next.horo' : { news: 'next.news', traffic: 'next.traffic', calls: 'next.calls', sports: 'next.sports', request: 'next.request', numbers: 'next.numbers' }[next];
    const kai = next === 'mindful' ? TL('kai', 'next.mindful') : null;   // Kai reads his own tease, so Hal never has to name him
    const two = [];
    for (let i = 0; i < 12 && two.length < 2 && pool.length; i++) {
      const l = pool.splice(Math.floor(Math.random() * pool.length), 1)[0](), id = l && (Array.isArray(l) ? l[0].say + '/' + l[0].id : l.say + '/' + l.id);
      if (l && !TALK.recent.includes(id)) { two.push(l); talkRemember(id); }
    }
    const st = S.talk, n = st.breaks = (st.breaks || 0) + 1;   // the small print, owed until it can be read
    if (legalDue(n)) st.owe = true;
    const legal = st.owe && G.heat.level < 2 ? TL('ad', 'legal') : null;
    if (legal) st.owe = false;
    return { show: 'Adverts', steps: seq(kai || (up ? H(up) : H('break')), { cue: 'ads' }, two[0], { gap: 0.5 }, two[1], legal ? [{ gap: 0.7 }, legal] : null, outCue()) };
  },
};
// ---- Mindful Miles --------------------------------------------------------------------
// What you are in, for Kai's lines that only hold in some cases: a car (not a motorbike or a boat), a boat, a
// motorbike; the speed in km/h, the wear (as drawDamage has it: a headlight out past 0.5, a bumper hanging past HANG_K).
function mmVeh() {
  const v = P.veh, t = v && v.t;
  return { v, boat: !!(t && t.boat), bike: !!(t && t.bike), car: !!(t && !t.boat && !t.bike && !t.pedal), k: v ? kmh(v) : 0,
    wear: v && !t.boat && !t.bike ? clamp(1 - v.hp / v.maxHp, 0, 1) : 0, chase: G.heat.level >= 2 };
}
// A variant of any of `bases` (false ones left out), the ones said lately last, marked as said.
function TLof(voice, bases) {
  const p = TALK.packs[voice], said = i => voice + '/' + i;
  if (!p) return null;
  const ids = bases.filter(Boolean).flatMap(b => Object.keys(p).filter(k => k.startsWith(b + '.') && /^\d+$/.test(k.slice(b.length + 1))));
  if (!ids.length) return null;
  const fresh = ids.filter(i => !TALK.recent.includes(said(i)));
  const id = fresh.length ? rnd.pick(fresh) : ids.reduce((a, b) => (TALK.recent.indexOf(said(a)) < TALK.recent.indexOf(said(b)) ? a : b));
  const l = tline(voice, id);
  if (l) talkRemember(said(id));
  return l;
}
// Arriving: what you are in.
function mmArrive(said) {
  const m = mmVeh(), v = m.v, K = (...b) => TLof('kai', b);
  if (!v) return [];
  const off = m.car && v.eng === 0 && m.k < 5;   // the key turned, not started: the radio plays
  const l = m.boat ? K('mm.in.boat') : m.bike ? K('mm.in.bike') : off && Math.random() < 0.6 ? K('mm.in.off') : m.car ? K('mm.in.car', v.taken && 'mm.in.taken') : null;
  if (l && l.id.startsWith('mm.in.taken.')) said.add('taken');
  return [l];
}
// Noticing: Kai's lead-in, then (made after it, so the reading is the speed of now) the computer's reading of the
// speed, the heading and the place, and how fast. With no computer, Kai alone.
function mmNotice() {
  return [TLof('kai', [compVoice() ? 'mm.cp.in' : 'mm.notice']), { later: mmRead }];
}
function mmRead() {
  const m = mmVeh(), v = m.v, K = (...b) => TLof('kai', b), out = [];
  if (compVoice()) {
    const cops = m.chase ? copsNear() : 0;
    out.push(CP((m.k < 5 ? 'Speed: zero.' : 'Speed: ' + m.k + ' kilometres an hour. Heading: ' + heading(v) + '.') + ' You are ' + inSay(talkPlace(P.x, P.y)) + '.'
      + (m.car && v.taken ? ' Vehicle: ' + carSay(carOf(v)) + '. Registered owner: not you.' : '') + (cops ? ' Police near you: ' + cops + '.' : '')));
  }
  out.push(m.k < 5 ? K('mm.still', m.car && 'mm.still.car') : m.k < 40 ? K('mm.slow', !m.boat && !m.chase && 'mm.slow.land')
    : m.k < 120 ? K('mm.fast') : K('mm.vfast', m.car && 'mm.vfast.car', m.boat && 'mm.vfast.boat'));
  return out;
}
// One or two things that are true now (a chase first, then the police, then the rest, each tier shuffled), and a breath.
function mmTrue(said) {
  const m = mmVeh(), v = m.v, K = (...b) => TLof('kai', b), sun = sunState(), cops = [], rest = [];
  if (G.heat.level >= 3 && !m.boat) cops.push(['mm.blocks']);
  if (G.heli) cops.push(['mm.heli', !m.boat && 'mm.heli.land']);
  if (m.car && v.alarmed && !v.mmAlarm) rest.push(['mm.alarm']);   // its alarm went off: once per car
  if (G.rain > 0.3) rest.push(['mm.rain', m.car && 'mm.rain.car']);
  if (sun.night > 0.6) rest.push(['mm.night']); else if (sun.gold > 0.5) rest.push(['mm.gold']);
  if (m.car && v.taken && !said.has('taken')) rest.push(['mm.taken']);
  if (m.car && m.wear > 0.5) rest.push(['mm.hurt', m.wear > HANG_K && 'mm.hurt.bumper']);
  const pick = (m.chase ? [['mm.chase', !m.boat && 'mm.chase.land']] : []).concat(shuffled(cops), shuffled(rest)).slice(0, 2), out = [];
  for (const b of pick) { if (b[0] === 'mm.alarm') v.mmAlarm = true; out.push(K(...b)); }
  if (m.chase) out.push(K('mm.breath.fast'));
  else out.push(K('mm.breath.in'), { gap: 3 }, K('mm.breath.out', !m.boat && 'mm.breath.out.land'));
  return out;
}
// The computer's affirmations (with no computer, Kai says one of his own).
// `land`: not in a boat; `car`: in a car.
const MM_AFFIRM = [{ t: 'I am exactly where I need to be. The police disagree.' }, { t: 'I deserve nice things. I know where they are parked.' },
  { t: 'I let go of what I cannot control. For example, the brakes.', land: 1 }, { t: 'Every road is the right road. Except the one with the roadblock.', land: 1 },
  { t: 'I forgive the lamp post. The lamp post does not forgive me.', land: 1 }, { t: 'Repeat after me. I am not my car. My car is not my car either.', car: 1 },
  { t: 'Today I am kind to my car. Tomorrow I will have a different car.', car: 1 }];
// The affirmation, and the close.
function mmEnd() {
  const m = mmVeh(), v = m.v, K = (...b) => TLof('kai', b), out = [];
  if (compVoice()) {
    const own = m.car ? 'I am the driver of my own life. I am also the driver of ' + carSay(carOf(v)) + '.' : null;
    const say = m.chase && Math.random() < 0.5 ? 'I am calm. My heat level is ' + G.heat.level + '.' : own && Math.random() < 0.2 ? own : pickOf(MM_AFFIRM.filter(a => (!a.land || !m.boat) && (!a.car || m.car))).t;
    out.push(K('mm.affirm.in'), CP(say), Math.random() < 0.7 ? K('mm.affirm.after') : null);
  } else out.push(K('mm.affirm', !m.boat && 'mm.affirm.land'));
  out.push(m.chase ? K('mm.close.chase') : K('mm.close', !m.boat && 'mm.close.land'));
  return out;
}
// Every line Mindful Miles might ask for that Kai's pack lacks: for the tests.
const MM_LINES = ['next.mindful', 'mm.open', 'mm.open.car', 'mm.open.land', 'mm.in.car', 'mm.in.taken', 'mm.in.boat', 'mm.in.bike', 'mm.in.off', 'mm.cp.in', 'mm.notice', 'mm.still', 'mm.still.car',
  'mm.slow', 'mm.slow.land', 'mm.fast', 'mm.vfast', 'mm.vfast.car', 'mm.vfast.boat', 'mm.chase', 'mm.chase.land', 'mm.blocks', 'mm.heli', 'mm.heli.land', 'mm.alarm',
  'mm.rain', 'mm.rain.car', 'mm.night', 'mm.gold', 'mm.taken', 'mm.hurt', 'mm.hurt.bumper', 'mm.breath.in', 'mm.breath.out', 'mm.breath.out.land', 'mm.breath.fast', 'mm.affirm.in',
  'mm.affirm.after', 'mm.affirm', 'mm.affirm.land', 'mm.close', 'mm.close.land', 'mm.close.chase'];
const mindfulMissing = () => MM_LINES.filter(b => !(TALK.packs.kai || {})[b + '.1']);
// The car horoscope instead of The Numbers, two times in five, for the car you are in if the computer can say its colour.
const horoCar = () => { const v = P.veh; return v && SAY_COLOR[v.color] && Math.random() < 0.4 ? carOf(v) : null; };
function talkWeather() {
  const w = G.wx, sun = sunState();
  if (G.rain > 0.3) return w.on && w.t < 45 ? 'tw.wx.easing' : 'tw.wx.rain';
  if (!w.on && w.t < 100 && !w.lock) return 'tw.wx.soon';
  if (G.wet > 0.3) return 'tw.wx.wet';
  if (sun.night > 0.6) return 'tw.wx.night';
  if (sun.gold > 0.5) return sun.h < 12 ? 'tw.wx.dawn' : 'tw.wx.dusk';
  return 'tw.wx.dry';
}
// The calls of Lost and Found: [callers, line, host, line, ...], alternating. Each has two callers (the one it was
// written for, and a second), and the game picks one.
const CALLS = {
  wires: [['caller1', 'caller11'], 'c.wires.1', 'lf.wires.1', 'c.wires.2', 'lf.wires.2'], back: [['caller1', 'caller5'], 'c.back.1', 'lf.back.1', 'c.back.2', 'lf.back.2'],
  dice: [['caller2', 'caller12'], 'c.dice.1', 'lf.dice.1', 'c.dice.2', 'lf.dice.2'], boat: [['caller2', 'caller6'], 'c.boat.1', 'lf.boat.1', 'c.boat.2', 'lf.boat.2'],
  bike: [['caller2', 'caller14'], 'c.bike.1', 'lf.bike.1', 'c.bike.2', 'lf.bike.2'], tractor: [['caller3', 'caller4'], 'c.tractor.1', 'lf.tractor.1', 'c.tractor.2', 'lf.tractor.2'],
  pool: [['caller3', 'caller9'], 'c.pool.1', 'lf.pool.1', 'c.pool.2', 'lf.pool.2'], cat: [['caller3', 'caller7'], 'c.cat.1', 'lf.cat.1', 'c.cat.2', 'lf.cat.2'],
  keys: [['caller1', 'caller10'], 'c.keys.1', 'lf.keys.1', 'c.keys.2', 'lf.keys.2'], park: [['caller1', 'caller7'], 'c.park.1', 'lf.park.1', 'c.park.2', 'lf.park.2'],
  hat: [['caller1', 'caller9'], 'c.hat.1', 'lf.hat.1', 'c.hat.2', 'lf.hat.2'], rent: [['caller2', 'caller8'], 'c.rent.1', 'lf.rent.1', 'c.rent.2', 'lf.rent.2'],
  tow: [['caller2', 'caller15'], 'c.tow.1', 'lf.tow.1', 'c.tow.2', 'lf.tow.2'], heli: [['caller2', 'caller11'], 'c.heli.1', 'lf.heli.1', 'c.heli.2', 'lf.heli.2'],
  gps: [['caller3', 'caller13'], 'c.gps.1', 'lf.gps.1', 'c.gps.2', 'lf.gps.2'],
};
// Now and then, at the end of a call, Hal asks the caller if they are real ("I'm calling from my kitchen!"): not a
// caller who has said they are out (in a car park, on the beach, in the car).
const human = c => (Math.random() < 0.2 && !TALK.recent.includes('host/lf.human.1') ? [TL('host', 'lf.human.1'), TL(c, 'c.human.1'), TL('host', 'lf.human.2')] : null);
const OUT_CALLS = ['park', 'keys', 'gps'];
// Its caller: one whose pack has come, and not one already on this show (`free`, the callers not yet used).
const callScripted = (k, free) => {
  const c = CALLS[k], got = c[0].filter(v => TALK.got.has(v)), ok = got.filter(v => free.includes(v)), v = rnd.pick(ok.length ? ok : got.length ? got : c[0]);
  if (free.includes(v)) free.splice(free.indexOf(v), 1);
  const l = c.slice(1).map((id, i) => tline(i % 2 ? 'host' : v, id)); if (!OUT_CALLS.includes(k)) l.push(human(v)); return seq(l);
};
// The owner of the car you are in calls in, and the station computer finds it on the register (or, with no
// computer, the host has it on a traffic camera). If its alarm went off when you took it, that is how they know.
// The caller's answer to the register fits the speed: "Where is it going?" only for a car on the move (40 km/h and
// up), "It doesn't even go that fast!" over 80. Nobody fills up an electric car, and only an owner who has not said
// where they were ("I came out of the shop") is asked.
function callMine(v, c) {
  const end = rnd.pick(v.t.ev ? ['piece', 'glasses'] : ['piece', 'fill', 'glasses']), H = b => TL('host', b), k = kmh(v), pl = talkPlace(P.x, P.y);
  const open = TL(c, v.alarmed ? 'c.mine.alarm' : 'c.mine.open');
  const found = compVoice()
    ? (() => { const m = k > 80 ? 'fast' : k >= 40 ? rnd.pick(['where', 'radio']) : 'radio'; return [H('lf.reg'), CP('Registered to the caller: ' + carSay(carOf(v)) + '. Where it is now: ' + placeSay(pl) + '. Speed now: ' + (k < 5 ? 'zero. It is parked.' : k + ' kilometres an hour.')), TL(c, 'c.mine.moving.' + m), H('lf.reg.after.' + m)]; })()
    : [H('lf.ask.car'), TL(c, 'c.car', fCar(carOf(v))), open && open.id !== 'c.mine.open.2' && Math.random() < 0.5 ? [H('lf.ask.where'), TL(c, 'c.mine.where')] : null, tPlace('host', 'lf.match', pl)];
  return seq(open, found, TL(c, 'c.mine.end.' + end), H('lf.reply.' + end), H(v.t.ev ? 'lf.match.end.2' : 'lf.match.end'));
}
// Somebody saw your last chase.
function callChase(ch, c) {
  const H = b => TL('host', b);
  return seq(TL(c, 'c.chase.1'), H('lf.chase.1'), TL(c, 'c.chase.2'), H('lf.chase.2'),
    compVoice() ? [H('lf.wit'), CP('Cameras show ' + carSay(ch.car) + ', followed by ' + (ch.cops || 3) + ' police cars.')] : TL(c, 'c.car.2', fCar(ch.car)), H('lf.seen'));
}
// Hal and Rosa: [voice, line] in turn; 'comp' is the station computer, with its words.
const CHATS = [
  [['host', 'chat.drive.1'], ['anchor', 'chat.drive.r'], ['host', 'chat.drive.2']],
  [['anchor', 'chat.real.r1'], ['host', 'chat.real.1'], ['anchor', 'chat.real.r2']],
  [['host', 'chat.excited.1'], ['anchor', 'chat.excited.r'], ['host', 'chat.excited.2'], ['anchor', 'chat.excited.r2']],
  [['anchor', 'chat.off.r1'], ['host', 'chat.off.1'], ['anchor', 'chat.off.r2']],
  [['host', 'chat.robo.1'], ['anchor', 'chat.robo.r1'], ['host', 'chat.robo.2'], ['anchor', 'chat.robo.r2'], ['comp', 'It was a very good name.']],
  [['host', 'chat.pay.1'], ['anchor', 'chat.pay.r1'], ['host', 'chat.pay.2'], ['anchor', 'chat.pay.r2']],
  [['anchor', 'chat.holiday.r1'], ['host', 'chat.holiday.1'], ['anchor', 'chat.holiday.r2'], ['host', 'chat.holiday.2']],
  [['host', 'chat.feel.1'], ['anchor', 'chat.feel.r1'], ['host', 'chat.feel.2'], ['anchor', 'chat.feel.r2']],
  [['anchor', 'chat.steal.r1'], ['host', 'chat.steal.1'], ['anchor', 'chat.steal.r2'], ['host', 'chat.steal.2']],
  [['anchor', 'chat.laugh.r1'], ['host', 'chat.laugh.1'], ['anchor', 'chat.laugh.r2'], ['host', 'chat.laugh.2'], ['comp', 'Laughter detected. Human likeness: four percent. That is a station record.']],
  [['host', 'chat.show.1'], ['anchor', 'chat.show.r1'], ['host', 'chat.show.2'], ['anchor', 'chat.show.r2'], ['comp', 'More numbers.']],
];
// Breaking news: the chase, when it starts with you listening (or when you tune in during it), then what changes.
function bulletin() {
  const f = TALK.flash.splice(0), ch = TALK.chase, H = (b, ...sl) => TL('host', b, ...sl), out = [{ cue: 'breaking' }], comp = !!compVoice();
  TALK.brkT = G.time;
  if (ch && !ch.told && (f.includes('chase') || f.length)) {
    ch.told = true; ch.pl = talkPlace(P.x, P.y); if (P.veh) ch.car = carOf(P.veh);
    const v = P.veh, facts = v && ch.car ? (v.t.boat ? 'Harbor patrol is chasing ' : 'Police are chasing ') + carSay(ch.car) + ' ' + inSay(ch.pl) + '.' + (kmh(v) < 5 ? ' It is not moving. They are chasing it anyway.' : ' Speed: ' + kmh(v) + ' kilometres an hour. Heading: ' + heading(v) + '.') + (copsNear() ? ' Police cars following: ' + copsNear() + '.' : '') : '';
    out.push(H('brk.open'), comp && facts ? [H('brk.ask'), CP(facts), ch.car.cop ? H('brk.cop') : null] : chaseLines(ch, 'host', 'brk'), G.heat.level >= 3 ? H('brk.blocks') : null, G.heli ? H('brk.heli') : null, H('brk.advice'));
  } else {
    const items = f.map(k => ({ blocks: 'brk.blocks', heli: 'brk.heli', all: 'brk.all', lost: 'brk.lost', caught: 'brk.caught', ko: 'brk.ko', helidown: 'brk.helidown', heist: 'brk.heist' }[k])).filter(Boolean);
    const take = f.includes('take') && TALK.wire.filter(w => w.k === 'take').pop(), ended = f.some(k => ['lost', 'caught', 'ko'].includes(k)) && TALK.wire.filter(w => w.k === 'chase').pop();
    if (!items.length && !take) return null;
    out.push(f.some(k => ['blocks', 'heli', 'all', 'lost', 'caught', 'ko'].includes(k)) ? H('brk.update') : H('brk.open'),
      take ? (comp ? [H('brk.take.in'), CP(W.districts[take.d].name + ' has new management. The previous management, ' + W.districts[take.d].gang.name + ', has left the area.')] : H('brk.take', fD(take.d))) : null,
      items.map(b => H(b)), comp && ended ? CP('Chase length: ' + lasted(ended.end - ended.t) + '.') : null);
  }
  out.push(H('brk.close'), { cue: 'out', after: 0.35 });
  return { show: 'Breaking news', brk: true, steps: seq(out) };
}

// ---- playing -------------------------------------------------------------------------
function talkOut() {
  if (TALK.out) return true;
  if (!AU.ctx) return false;
  const a = AU.ctx, hp = TALK.door = a.createBiquadFilter(), lp = a.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 90; lp.type = 'lowpass'; lp.frequency.value = 6500; hp.connect(lp); lp.connect(radioBus());
  TALK.out = a.createGain(); TALK.out.gain.value = TALK_GAIN; TALK.out.connect(hp);
  return true;
}
// The musicbox player of the frame, on its own gain, which ducks the beds under the voices. False: no frame.
function talkFrame() {
  if (TALK.mb !== null) return TALK.mb;
  if (!window.Musicbox || typeof TALK_SCORE !== 'string' || !talkOut()) return (TALK.mb = false);
  try {
    const g = TALK.mbG = AU.ctx.createGain(); g.gain.value = FRAME_GAIN; g.connect(TALK.door);
    const mb = new Musicbox.MusicPlayer({ context: AU.ctx, destination: g });
    mb.load(TALK_SCORE);
    return (TALK.mb = mb);
  } catch (err) { return (TALK.mb = false); }
}
const talkDuck = on => { if (TALK.mbG) TALK.mbG.gain.setTargetAtTime(FRAME_GAIN * (on ? BED : 1), AU.ctx.currentTime, on ? 0.12 : 0.05); };
function talkCue(name) {   // plays a frame cue, and returns how long until the voice comes in
  const mb = talkFrame(), c = mb && mb.song.cues[name];
  if (!c) { TALK.bed = ''; return 0; }
  talkDuck(false); mb.play(name);
  TALK.bed = c.loop && c.loop.dur ? name : ''; TALK.resume = false;
  return 0.1 + c.intro.dur;
}
function talkRemember(id) { TALK.recent.push(id); if (TALK.recent.length > 800) TALK.recent.shift(); }   // about two hours of the show: every pool comes round in full before a line again
function cutTalk() {
  for (const s of TALK.srcs) try { s.stop(); } catch (err) { /* it had ended */ }
  TALK.srcs = [];
  if (TALK.u) { TALK.u = null; window.speechSynthesis.cancel(); }
}
// The request playing, for stepRadio, which plays it like a piece of a music station, at the level `fade` (the end
// of a shortened one goes down under Hal). Null while there is none, or while it waits for you to tune back in.
function talkSong() {
  const sg = TALK.song || TALK.tail;
  if (!sg || sg.hold != null) return null;
  const pos = radioNow() - sg.s.t0;
  return { s: sg.s, t: sg.t, pos, slot: 'talk:' + sg.n, fade: sg.cut != null ? reqFade(pos - sg.cut) : 1 };
}
// Each frame, with the talk station when it is on, or null.
function stepTalk(st) {
  if (!st) {   // tuned away or out of the car: stop mid-line, and say that line again when you come back (a pause does not stop it)
    if (TALK.on) {
      TALK.on = false;
      const now = AU.ctx ? AU.ctx.currentTime : 0;
      if (TALK.song) { if (TALK.song.hold == null) TALK.song.hold = radioNow() - TALK.song.s.t0; }   // a request pauses, and goes on from there
      else if (TALK.seg && TALK.cur >= 0 && now < TALK.lineEnd) TALK.i = TALK.cur;
      TALK.tail = null;
      cutTalk(); if (TALK.mb) TALK.mb.stop(0.25); TALK.resume = !!TALK.bed; TALK.endT = 0; TALK.waitCue = false;
    }
    return;
  }
  if (!AU.ctx || !talkOut()) return;
  talkLoad();
  const now = AU.ctx.currentTime;
  if (!TALK.on) { TALK.on = true; TALK.endT = 0; if (TALK.chase && !TALK.chase.told && G.heat.level >= 2) talkFlash('chase'); }
  if (!TALK.got.has('host')) {   // the voices are on their way: the ident meanwhile
    if (!TALK.waitCue) { TALK.waitCue = true; const d = talkCue('ident'); if (d) { if (!TALK.n) { TALK.n = 1; TALK.hist.push('ident'); } TALK.endT = now + d + 0.3; } }
    return;
  }
  // breaking news: a new chase cuts in at once, anything else waits for the end of the segment on air, or, in a
  // long-form piece, PIECE_WAIT seconds and the end of a line. A piece cut into goes on after the news (`held`), from
  // the line that was cut, or the next.
  const over = !TALK.seg || (TALK.i >= TALK.seg.steps.length && now >= TALK.endT);
  const pc = TALK.seg && TALK.seg.piece && TALK.i < TALK.seg.steps.length ? TALK.seg : null;
  const at = pc ? (TALK.cur >= 0 && now < TALK.lineEnd && pc.steps[TALK.cur].say ? TALK.cur : TALK.i) : 0, piece = pc && pc.steps.slice(at).some(x => x.say) ? pc : null;
  if (TALK.flash.length && !(TALK.seg && TALK.seg.brk) && !TALK.song && G.time - TALK.brkT > 25
    && (over || (piece && now >= TALK.endT && G.time - TALK.flashT > PIECE_WAIT) || (TALK.flash.includes('chase') && TALK.chase && !TALK.chase.told))) {
    const b = bulletin();
    if (b) {
      if (piece) TALK.held = { seg: piece, i: at };
      else if (pc && pc.steps.slice(TALK.i).some(x => x.done)) pieceDone(pc.piece);   // cut after its last line: heard, all the same
      cutTalk(); TALK.seg = b; TALK.i = 0; TALK.endT = 0; TALK.bed = ''; TALK.resume = false; TALK.show = b.show;
    }
  }
  if (TALK.tail && radioNow() - TALK.tail.s.t0 > TALK.tail.cut + REQ_TAIL) TALK.tail = null;   // a faded request is gone
  if (TALK.song) {   // a request plays (stepRadio plays it): wait for its end, or for the place where Hal fades it
    const sg = TALK.song;
    if (sg.hold != null) { sg.s.t0 = radioNow() - sg.hold; sg.hold = null; }
    const pos = radioNow() - sg.s.t0;
    if (sg.cut != null && pos >= sg.cut + REQ_OVER && !sg.t.bad) { TALK.tail = sg; TALK.song = null; TALK.endT = now; TALK.lineEnd = 0; return; }   // Hal comes in over the fade
    if (pos < sg.t.d + 0.4 && !sg.t.bad) return;
    TALK.song = null; TALK.endT = now + 0.5; TALK.lineEnd = 0;
    return;
  }
  if (now < TALK.endT) return;
  if (!TALK.seg || TALK.i >= TALK.seg.steps.length) {
    const after = TALK.seg && TALK.seg.brk, held = after && TALK.held;
    TALK.held = null;
    if (held) { TALK.seg = held.seg; TALK.i = held.i; TALK.seg.steps.splice(TALK.i, 0, ...seq(TL('host', 'back'), TL('host', 'resume'))); }   // "And we're back. Now, where were we?"
    else {
      TALK.seg = nextSegment(); TALK.i = 0;
      if (after) TALK.seg.steps.unshift(...seq(TL('host', 'back')));   // "And we're back.
    }
    TALK.show = TALK.seg.show; TALK.resume = false;
    for (const s of TALK.seg.steps.slice(TALK.i, TALK.i + 8)) if (s.say) for (const p of s.parts) clipOf(...p);   // decode ahead (a piece, a few lines at a time)
    if ('mediaSession' in navigator && window.MediaMetadata) try { navigator.mediaSession.metadata = new MediaMetadata({ title: TALK.show, artist: st.name }); } catch (err) { /* no lock-screen title, then */ }
  }
  if (TALK.seg.steps[TALK.i].later) {   // a part made as it comes on air (Mindful Miles reads the speed of now)
    const st = TALK.seg.steps, made = seq(st[TALK.i].later());
    st.splice(TALK.i, 1, ...made);
    for (const n of made) if (n.say) for (const p of n.parts) clipOf(...p);
    if (TALK.i >= st.length) { TALK.endT = now; return; }
  }
  const s = TALK.seg.steps[TALK.i];
  if (s.say) {
    const parts = s.parts.map(p => clipOf(...p));
    if (parts.includes(null)) { s.waitT = s.waitT || now; if (now - s.waitT < 4) return; }   // still decoding
    if (TALK.resume && TALK.bed && TALK.mb) { TALK.mb.play(TALK.bed, { part: 'loop' }); TALK.resume = false; }
    if (TALK.bed) talkDuck(true);
    cutTalk();
    let t = now + 0.05;
    for (const c of parts) {
      if (!c || !c.buf || !(c.dur > 0)) continue;
      const src = AU.ctx.createBufferSource();
      src.buffer = c.buf; src.connect(TALK.out); src.start(t, c.off, c.dur);
      TALK.srcs.push(src); t += c.dur;
    }
    const nx = TALK.seg.steps[TALK.i + 1];
    TALK.lineEnd = t; TALK.endT = t + (nx && nx.say && nx.say !== s.say ? 0.3 : nx && nx.say ? 0.45 : 0.25);
    if (TALK.seg.piece) for (const n of TALK.seg.steps.slice(TALK.i + 1, TALK.i + 5)) if (n.say) for (const p of n.parts) clipOf(...p);
  } else if (s.speak) {   // the station computer, in the browser's voice
    const v = compVoice();
    if (v) {
      const u = new SpeechSynthesisUtterance(s.speak);
      u.voice = v; u.lang = v.lang; u.pitch = 0.8; u.rate = 1.02; u.volume = COMP_VOL * radioVol();
      const done = () => { if (TALK.u !== u) return; TALK.u = null; TALK.endT = TALK.lineEnd = AU.ctx.currentTime + 0.35; };
      u.onend = done; u.onerror = done;
      if (TALK.resume && TALK.bed && TALK.mb) { TALK.mb.play(TALK.bed, { part: 'loop' }); TALK.resume = false; }
      if (TALK.bed) talkDuck(true);
      cutTalk(); TALK.u = u; window.speechSynthesis.speak(u);
      TALK.endT = TALK.lineEnd = now + 3 + s.speak.length / 9;   // in case its end never reports
    } else TALK.endT = now;
  } else if (s.song) {   // a request: stepRadio plays it from talkSong
    TALK.song = { t: s.song, s: { t0: radioNow() + 0.2 }, n: ++TALK.songN, hold: null, cut: s.cut != null ? s.cut : null }; TALK.tail = null;
    if (TALK.mb) TALK.mb.stop(0.2);
    TALK.bed = ''; TALK.endT = now;
  } else if (s.done) {   // a piece heard to the end
    pieceDone(s.done); TALK.endT = now;
  } else if (s.cue) {
    const d = talkCue(s.cue);
    TALK.endT = TALK.lineEnd = now + (s.after != null ? d + s.after : Math.max(0, d - 0.15));   // the voice comes in on the last beat of a sting
  } else TALK.endT = now + (s.gap || 0);
  TALK.cur = TALK.i++;
}
// Every filler the game might ask for that the packs lack: for the tests.
function talkMissing() {
  const need = [];
  const add = (voices, keys) => { for (const v of voices) for (const k of keys) if (!TALK.packs[v] || !TALK.packs[v][k]) need.push(v + '/' + k); };
  const hosts = ['host', 'anchor'], all = hosts.concat(CALLERS);
  add(hosts, NM.dPre.map(p => 'dpre:' + p));
  add(hosts, [...Object.values(NM.dSuf), ...Object.values(NM.tSuf)].flat().map(s => 'dsuf:' + s));
  add(['host'], NM.gangA.map(a => 'ga:' + a).concat(NM.gangB.map(b => 'gb:' + b)));
  add(hosts, NM.city.map(c => 'city:' + c));
  add(all, [...new Set(Object.values(SAY_COLOR))].map(c => 'acol:' + c));
  add(all, Object.keys(VTYPES).map(t => 'model:' + t));
  add(hosts, [...Object.values(PLACE_SITE), 'country', 'city', 'edge', ...Object.keys(LAND_NAME)].map(w => 'where:' + w));
  for (const c of Object.values(CALLS)) c.slice(1).forEach((id, i) => add(i % 2 ? ['host'] : c[0], [id]));
  NM.motel.forEach((m, i) => add(['ad'], ['motel.' + i]));
  if (TRACKS.some(t => t.by === HOSTS_BY)) add(['host'], ['req.own.1']);   // Hal's answer to a request for his own song
  for (const t of Object.keys(VTYPES)) if (!SAY_MODEL[t]) need.push('SAY_MODEL/' + t);   // the computer's name for every vehicle type
  for (const k of new Set(Object.values(PLACE_SITE).concat(['country', 'city', 'edge'], Object.keys(LAND_NAME)))) if (!SAY_WHERE[k]) need.push('SAY_WHERE/' + k);
  return [...new Set(need)];
}
