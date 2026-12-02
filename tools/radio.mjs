// The recorded songs of the car radio, from lyrics to the game.
//   node tools/radio.mjs prompts   writes gemini/radio/<id>/prompt.txt for every Gemini song in gemini/radio/songs.md,
//                                  a page to copy the candidates from (gemini/radio/prompts.html), station by station,
//                                  with what each station still lacks, and the queue of those with no take yet
//                                  (gemini/wanted-media.tsv, for gemini-gen)
//   node tools/radio.mjs import    takes new downloads from gemini/radio/inbox/<id>.mp3 as the song's next take,
//                                  converts the newest take of each song (or the one `Take: N` names, or its
//                                  `Source:` file) into radio/<station>/<id>.mp3 at one loudness, and rewrites
//                                  src/15-tracks.js
//   node tools/radio.mjs check     every track in src/15-tracks.js has its file, and every file is listed,
//                                  src/15-scores.js matches music/, and every voice of the talk station has its pack
//                                  in radio/talk/ with every line and filler of talk/script.txt (tools/talk.py)
// The radio's musicbox pieces (https://github.com/andre-larsson/musicbox, synthesised in the browser from a score):
//   node tools/radio.mjs scores    compiles every music/<station>/<id>.scrim, and the talk station's frame
//                                  (music/talk.scrim), into src/15-scores.js, and writes music/listen.html, a link for
//                                  each that opens it in the musicbox editor to listen
//   node tools/radio.mjs vendor [DIR]   bundles musicbox's src/ from a clone (default ../musicbox) into
//                                  vendor/musicbox/musicbox.js, one classic script, with its LICENSE and NOTICE
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { deflateRawSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => join(root, ...p);
const SONGS = at('gemini/radio/songs.md'), SCORES = at('src/15-scores.js'), MUSIC = at('music'), VENDOR = at('vendor/musicbox'), QUEUE = at('gemini/wanted-media.tsv'), TRACKS = at('src/15-tracks.js'), INBOX = at('gemini/radio/inbox'), UNHEARD = at('gemini/radio/unheard');
const AUDIO = ['.mp3', '.m4a', '.wav', '.ogg', '.mp4'];
// A song is a candidate until it is kept. `Status: spare` is one its station does not need now, and
// `Status: dropped` one that was tried and given up: its words stay in songs.md, and it gets no prompt.
const STATUS = ['', 'spare', 'dropped'];

function parseSongs() {
  const stations = [], songs = [];
  let st = null, song = null;
  for (const line of readFileSync(SONGS, 'utf8').split('\n')) {
    let m;
    if ((m = line.match(/^## (\S+) · (.+)$/))) { st = { key: m[1], name: m[2].trim(), genre: '', want: 0 }; stations.push(st); song = null; continue; }
    if ((m = line.match(/^### (\S+) · (.+?) · (.+)$/))) {
      if (!st) throw new Error('song before any station: ' + line);
      song = { st: st.key, station: st, id: m[1], title: m[2].trim(), by: m[3].trim(), style: '', hook: '', avoid: '', approach: '', brief: '', mix: '', status: '', take: 0, source: '', lines: [] }; songs.push(song); continue;
    }
    if (!st) continue;
    if (!song) { if ((m = line.match(/^Genre: (.+)$/))) st.genre = m[1].trim(); else if ((m = line.match(/^Want: (\d+)$/))) st.want = +m[1]; continue; }
    if (!song.style && !song.approach && (m = line.match(/^Approach: (.+)$/))) { song.approach = m[1].trim(); continue; }
    if (!song.brief && (m = line.match(/^Brief: (.+)$/))) { song.brief = m[1].trim(); continue; }
    if ((m = line.match(/^Mix: (\S+)$/))) { song.mix = m[1]; continue; }
    if ((m = line.match(/^Horns: (\S+)$/))) { song.horns = m[1] === 'yes'; continue; }   // a car horn is one of its instruments
    if ((m = line.match(/^Note: (.+)$/))) { if (!song.note) song.note = m[1].trim(); continue; }   // what a take sounded like: for the page and for whoever writes the next song, not for the prompt
    if ((m = line.match(/^Status: (\S+)$/))) { song.status = m[1]; continue; }
    if (!song.style && (m = line.match(/^Style: (.+)$/))) { song.style = m[1].trim(); continue; }
    if (!song.hook && (m = line.match(/^Hook: (.+)$/))) { song.hook = m[1].trim(); continue; }
    if (!song.avoid && (m = line.match(/^Avoid: (.+)$/))) { song.avoid = m[1].trim(); continue; }
    if ((m = line.match(/^Take: (\d+)$/))) { song.take = +m[1]; continue; }
    if ((m = line.match(/^Source: (.+)$/))) { song.source = m[1].trim(); continue; }
    song.lines.push(line);
  }
  for (const s of songs) {
    s.lyrics = s.lines.join('\n').trim(); delete s.lines;
    s.instrumental = s.lyrics === 'Instrumental.';
    s.free = !s.lyrics && !!s.brief;   // Gemini writes the words, from the brief
    if (s.source) continue;   // a finished song from a file: no prompt
    if (!s.style || !(s.lyrics || s.brief) || !s.station.genre) throw new Error('song ' + s.id + ' needs a Style, lyrics (or "Instrumental.", or a Brief) and a station Genre');
    if (s.lyrics && s.brief) throw new Error('song ' + s.id + ' has lyrics and a Brief: one or the other');
    if (!STATUS.includes(s.status)) throw new Error('song ' + s.id + ': Status is spare or dropped, not ' + s.status);
    if (s.mix && s.mix !== 'gentle') throw new Error('song ' + s.id + ': Mix is gentle or left out, not ' + s.mix);
    const tag = s.lyrics.split('\n').find(l => /^\[[^\]]*\]\s*\S/.test(l) && !/^\[(Spoken|Hissed|Muttered|Moaned|Shouted)[^\]]*\]/.test(l));
    if (tag) throw new Error('song ' + s.id + ': a direction in front of sung words gets sung ("' + tag + '"). Put it on a line of its own');
  }
  const ids = songs.map(s => s.id), dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) throw new Error('two songs have the id ' + dup);
  // the first song of every station, then the second ones, and so on, so each station gets on the air early
  const order = [];
  for (let i = 0; ; i++) { const row = stations.map(x => songs.filter(s => s.st === x.key)[i]).filter(Boolean); if (!row.length) break; order.push(...row); }
  // the Gemini songs to try: not spare, not dropped
  const wanted = order.filter(s => !s.source && !s.status);
  return { stations, songs: order, wanted };
}

// Gemini knows nothing about the game, so every prompt stands alone. The sound and the song's trick come first,
// then rules that push the model past its safe, smooth default (the first takes were bland: generic opera, polite
// synth-pop), then a line of context, the lyrics, and what to avoid. `Mix: gentle` is for a quiet song, where the
// rules about cracking drums and dead stops would fight the style. The short form is the sound and the words
// alone: the results vary a lot from take to take, and some songs come out better with less direction.
// The rules once asked for big contrasts and something new in every section, and a take of Mullet in the Wind
// came out as strong parts that did not belong together, so they now ask for one piece that flows.
// The words of a prompt carry their energy into the result, so the rules name what is wanted (loud, vivid,
// passionate) and the Avoid line only what can be left out: it once listed "bland, smooth or polite production".
// With a `Brief:` in place of lyrics, Gemini writes the words (as it did for Take the Coast Road).
function prompt(s, short) {
  const gentle = s.mix === 'gentle';
  const out = [s.instrumental ? 'Make a complete instrumental track, about 3 minutes long, titled "' + s.title + '".' : 'Make a complete song with sung vocals in English, about 3 minutes long, titled "' + s.title + '".', '',
    'Sound: ' + s.style, ''];
  if (s.hook && !short) out.push('The hook: ' + s.hook, '');
  if (!short) out.push('Make it a standout, not background music:',
    s.instrumental ? '- A catchy theme from the first bars: short, on a big, simple melodic shape, stated by the lead, repeated and answered, so a listener can hum it after one hearing.'
      : '- A catchy melody from the first line. The title hook is short, on a big, simple melodic shape, repeated and answered, so a listener can sing it back after one chorus.',
    ...(gentle ? ['- Fierce dynamics: the bare moments close-up, intense and exposed, the big moments enormous, every instrument vivid and up front.']
      : ['- Hard, punchy transients: drums that crack and snap, dry close-up attacks, stabs and hits that cut off dead. A loud, vivid, up-front mix.',
        '- One piece, not a medley: the same band and the same sound from start to end, and every change set up by a fill or a pickup, so the sections flow into each other. One big contrast only: a dead stop, one held breath, before the biggest entrance.']),
    '- Each section adds one thing to what is already playing: an instrument, a counter-melody, a rhythmic trick or a vocal effect. The last ' + (s.instrumental ? 'section' : 'chorus') + ' is the biggest moment.',
    gentle ? '- The genre\'s own habits, played by virtuosos with complete conviction.' : '- The genre\'s wildest habits, played by virtuosos with complete conviction, turned up past the usual.',
    '- Full-blooded and passionate: every singer and player at full commitment, as if this were the performance of their lives.', '');
  out.push('It plays on "' + s.station.name + '" (' + s.station.genre + '), a fictional radio station in a cartoon video game set on a sunny coast.'
    + (s.instrumental || s.free ? '' : ' The words are the joke: sing them clearly, with burning conviction and perfect comic timing, and never wink.'), '');
  if (s.free) out.push('Write the lyrics yourself. ' + s.brief + ' The title, "' + s.title + '", is the hook of the chorus, short and on a big, simple melody. Fill the verses with vivid things one can see, not general feelings, in strong, plain words that are easy to sing and to follow.', '');
  else if (!s.instrumental) out.push('Sing these lyrics as written, in this order. Words in [square brackets] are section names or directions: never sing or say them. Lines marked [Spoken] are spoken, not sung. Words in (round brackets) are backing vocals.', '', s.lyrics, '');
  out.push('Avoid: ' + (s.avoid ? s.avoid + ', ' : '') + (short ? 'imitating any real singer or band, explicit language, a fade-out, radio DJ talk' + (s.horns ? '.' : ', car sound effects.')
    : 'imitating any real singer or band, explicit language, a delayed start, a fade-out (end on a ' + (gentle ? 'clear final note or chord' : 'hard final hit or chord') + '), radio DJ talk' + (s.horns ? '.' : ', car sound effects.')));
  return out.join('\n') + '\n';
}

// The takes of a song are gemini/radio/<id>/take-<n>.<ext>. The game uses the newest, or the one `Take: N` names.
function takes(s) {
  if (s.source) return existsSync(at(s.source)) ? [{ n: 0, file: at(s.source) }] : [];
  const dir = at('gemini/radio', s.id);
  return existsSync(dir) ? readdirSync(dir).map(f => { const m = f.match(/^take-(\d+)(\.\w+)$/); return m && AUDIO.includes(m[2].toLowerCase()) ? { n: +m[1], file: join(dir, f) } : null; }).filter(Boolean).sort((a, b) => a.n - b.n) : [];
}
const chosen = s => { const t = takes(s); return (s.take ? t.find(x => x.n === s.take) : t[t.length - 1]) || null; };
const outRel = s => 'radio/' + s.st + '/' + s.id + '.mp3';
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function cmdPrompts() {
  const { stations, songs, wanted } = parseSongs(), gem = songs.filter(s => !s.source);
  mkdirSync(INBOX, { recursive: true });
  const live = gem.filter(s => s.status !== 'dropped');
  for (const s of live) { mkdirSync(at('gemini/radio', s.id), { recursive: true }); writeFileSync(at('gemini/radio', s.id, 'prompt.txt'), prompt(s)); }
  for (const d of readdirSync(at('gemini/radio'))) if (existsSync(at('gemini/radio', d, 'prompt.txt')) && !live.some(s => s.id === d)) { rmSync(at('gemini/radio', d, 'prompt.txt')); if (!readdirSync(at('gemini/radio', d)).length) rmSync(at('gemini/radio', d), { recursive: true }); console.log('prompts: ' + d + ' is no longer a song to make, its prompt is gone'); }
  // The queue goes round the stations that lack any song, one song from each in turn. Each round starts with the
  // station that has the fewest songs of the game's own on the air (made with Gemini: not Brinelight's, not
  // musicbox pieces), and of two with as many, the one where they are the smaller share of what it plays.
  // A song comes out of it once it has a take, is on the air, or waits in unheard/ for the user to hear it.
  // A line that gemini-gen marked refused or late stays in the queue file as it is, and its song is not queued again:
  // a refusal is not sent a second time, and a late result is collected from its chat.
  const held = existsSync(QUEUE) ? readFileSync(QUEUE, 'utf8').split('\n').filter(l => /^# (refused|late) /.test(l)) : [];
  const heldId = l => (l.match(/\tradio\/unheard\/([^\t.]+)\.mp3\t/) || [])[1];
  const untried = s => !takes(s).length && !existsSync(at(outRel(s))) && !existsSync(join(UNHEARD, s.id + '.mp3')) && !held.some(l => heldId(l) === s.id);
  const rows = need(stations, songs).filter(n => n.lack > 0).map(n => ({ own: n.kept.filter(s => !s.source).length, on: n.on, left: n.tries.filter(untried) }))
    .sort((a, b) => a.own - b.own || a.own * b.on - b.own * a.on), todo = [];
  while (rows.some(r => r.left.length)) for (const r of rows) if (r.left.length) todo.push(r.left.shift());
  writeFileSync(QUEUE, '# Wanted media for Gemini, written by `node tools/radio.mjs prompts` from gemini/radio/songs.md. Run with the gemini-gen skill: queue gemini/wanted-media.tsv\n'
    + '# One song for each station that lacks any in turn, the one with the fewest songs of its own first. Each song lands in radio/unheard/.\n'
    + held.filter(l => { const s = songs.find(x => x.id === heldId(l)); return s && !s.status && !existsSync(join(UNHEARD, s.id + '.mp3')); }).map(l => l + '\n').join('')
    + todo.map(s => ['radio/unheard/' + s.id + '.mp3', '@radio/' + s.id + '/prompt.txt', s.station.name + ': listen, and move a keeper to gemini/radio/inbox/ for import'].join('\t') + '\n').join(''));
  writeSheet(stations, songs);
  console.log('prompts: ' + gem.length + ' Gemini songs, ' + wanted.length + ' of them to try, ' + todo.length + ' in the queue. Copy them from ' + at('gemini/radio/prompts.html'));
}

// What each station has on the air (its own recorded songs and musicbox pieces: Brinelight's are bonus songs, heard
// now and then, and do not count) against what it wants (`Want:`), and the songs still to try for it.
function need(stations, songs) {
  return stations.map(st => {
    const mine = songs.filter(s => s.st === st.key), kept = mine.filter(s => existsSync(at(outRel(s))));
    const dir = join(MUSIC, st.key), scores = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.scrim')).length : 0;
    const on = kept.filter(s => !s.source).length + scores, want = Math.max(st.want, on);
    return { st, kept, scores, on, want, lack: want - on, tries: mine.filter(s => !s.source && !s.status && !kept.includes(s)), spare: mine.filter(s => s.status === 'spare' && !kept.includes(s)) };
  });
}

// A page to make the songs by hand: copy a prompt into a new chat with Gemini's music tool, then save the
// download into the inbox under the name shown. Station by station, the songs still to try first.
function writeSheet(stations, songs) {
  let i = 0;
  const card = s => {
    const heard = existsSync(join(UNHEARD, s.id + '.mp3')) ? 'unheard/' + s.id + '.mp3' : '', game = existsSync(at(outRel(s))) ? '../../' + outRel(s) : '';
    const state = game ? ['in', 'In the game'] : heard ? ['hear', 'To hear'] : takes(s).length ? ['take', 'Take waiting for import'] : s.status === 'spare' ? ['spare', 'Spare'] : ['todo', 'To try'];
    const n = i++;
    return '<li class="' + state[0] + '" data-id="' + s.id + '"><div class="top"><div class="what"><b>' + esc(s.title) + '</b><span>' + esc(s.approach || s.by) + '</span><span class="by">' + esc(s.by) + (s.instrumental ? ' · instrumental' : s.free ? ' · Gemini writes the words' : '') + '</span></div><em>' + state[1] + '</em></div>'
      + (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + (game || heard ? '<audio controls preload="none" src="' + esc(game || heard) + '"></audio>' : '')
      + '<div class="acts"><button data-copy="p' + n + '">Copy prompt</button><button data-copy="q' + n + '" title="The sound and the words alone, without the hook and the rules">Copy short prompt</button><button data-copy="f' + n + '">Copy file name</button><code>' + s.id + '.mp3</code>'
      + '<span class="tries" title="Takes you have made of this song">tries <button data-try="-1">−</button><output>0</output><button data-try="1">+</button></span></div>'
      + '<details><summary>Show the prompt</summary><pre id="p' + n + '">' + esc(prompt(s)) + '</pre></details><textarea hidden id="q' + n + '">' + esc(prompt(s, true)) + '</textarea><textarea hidden id="f' + n + '">' + s.id + '.mp3</textarea></li>';
  };
  const list = need(stations, songs);
  const names = n => n.kept.map(s => s.title).join(', ');
  const section = n => '<section id="' + n.st.key + '"><h2>' + esc(n.st.name) + ' <small>' + esc(n.st.genre) + '</small></h2>'
    + '<p class="has"><b class="' + (n.lack ? 'lack' : 'full') + '">' + n.on + ' of ' + n.want + ' on the air</b>' + (n.lack ? ', ' + n.lack + ' to find from ' + n.tries.length + ' to try' : '') + '. '
    + (n.kept.length ? 'Songs: ' + esc(names(n)) + '. ' : 'No recorded song yet. ') + (n.scores ? n.scores + ' synthesised pieces.' : '') + '</p>'
    + (n.tries.length ? '<ol>' + n.tries.map(card).join('') + '</ol>' : '')
    + (n.kept.some(s => !s.source) ? '<details class="more"><summary>In the game, to make again (' + n.kept.filter(s => !s.source).length + ')</summary><ol>' + n.kept.filter(s => !s.source).map(card).join('') + '</ol></details>' : '')
    + (n.spare.length ? '<details class="more"><summary>Spare, the station does not need them now (' + n.spare.length + ')</summary><ol>' + n.spare.map(card).join('') + '</ol></details>' : '') + '</section>';
  const waiting = songs.filter(s => !s.source && !existsSync(at(outRel(s))) && existsSync(join(UNHEARD, s.id + '.mp3')));
  const body = (waiting.length ? '<section id="hear"><h2>To hear <small>made through the queue, not in the game</small></h2><p class="has">' + waiting.length + ' takes in <code>' + esc(UNHEARD) + '</code>. Play one here. To keep it, move its file to the inbox and run the import. A song stays out of the queue while its take is in that folder.</p><ol>' + waiting.map(card).join('') + '</ol></section>' : '') + list.map(section).join('');
  writeFileSync(at('gemini/radio/prompts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Radio songs to make</title>
<style>
body { margin: 0; padding: 28px 20px 60px; background: #f6efe0; color: #2a2740; font: 16px/1.45 system-ui, sans-serif; }
main { max-width: 860px; margin: 0 auto; } h1 { font-size: 28px; margin: 0 0 6px; } h2 { font-size: 22px; margin: 38px 0 2px; } h2 small { font-size: 14px; font-weight: 400; color: #5d5870; } p { margin: 0 0 10px; }
table { border-collapse: collapse; margin: 14px 0 6px; width: 100%; background: #fffaf0; border: 2px solid #2a2740; border-radius: 12px; overflow: hidden; } th, td { text-align: left; padding: 7px 12px; border-bottom: 1px solid #e3d9c3; } th { font-size: 13px; color: #5d5870; } td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; } tr:last-child td { border-bottom: 0; } td a { color: inherit; font-weight: 700; }
.lack { color: #a8321e; } .full { color: #2f6b3a; }
ol { list-style: none; padding: 0; margin: 12px 0 0; display: grid; gap: 12px; }
li { background: #fffaf0; border: 2px solid #2a2740; border-radius: 12px; padding: 14px 16px; box-shadow: 3px 3px 0 #2a2740; }
li.tried { background: #f3ecdc; }
.top { display: flex; align-items: flex-start; gap: 12px; }
.what { flex: 1; display: flex; flex-direction: column; } .what b { font-size: 18px; } .what span { font-size: 15px; } .what .by { color: #5d5870; font-size: 13px; }
em { font-style: normal; font-size: 13px; font-weight: 600; padding: 3px 8px; border-radius: 6px; background: #ece4d2; white-space: nowrap; } .in em { background: #cfe8cf; } .take em { background: #ffe39a; } .hear em { background: #bfe0ff; }
.note { margin: 8px 0 0; font-size: 14px; color: #5d5870; } audio { display: block; width: 100%; height: 36px; margin-top: 10px; }
.acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
button { font: 600 15px system-ui, sans-serif; padding: 8px 14px; border-radius: 8px; border: 2px solid #2a2740; background: #fff; cursor: pointer; } .acts > button:first-child { background: #ffc93c; } button.ok { background: #9fd89f; }
code { font-size: 14px; background: #ece4d2; padding: 3px 6px; border-radius: 5px; overflow-wrap: anywhere; }
.tries { margin-left: auto; display: flex; align-items: center; gap: 6px; font-size: 14px; color: #5d5870; } .tries button { padding: 2px 9px; font-size: 15px; } .tries output { min-width: 18px; text-align: center; font-weight: 700; color: #2a2740; font-variant-numeric: tabular-nums; }
details { margin-top: 10px; } summary { cursor: pointer; color: #5d5870; font-size: 14px; } pre { white-space: pre-wrap; font-size: 13px; background: #f6efe0; padding: 10px; border-radius: 8px; }
details.more { margin-top: 16px; } details.more > summary { font-size: 15px; font-weight: 600; }
</style><main><h1>Radio songs to make</h1>
<p>The results vary a lot from take to take, so there are many songs for each station, each a different approach, and the plan is to keep the best few: about one take in ten. Try a song two or three times, with the full prompt and with the short one, and move on if it does not come out.</p>
<p>For each take: open a <b>new chat</b> in Gemini, choose the music tool, paste the prompt and send. Download the track as <b>Audio only</b>, listen to it, and save a keeper under the file name shown, into:</p>
<p><code>${esc(INBOX)}</code></p>
<p>Then <code>node tools/radio.mjs import</code> takes it into the game. A second download for the same song becomes its next take and replaces the first.</p>
<table><tr><th>Station</th><th class="num">On the air</th><th class="num">Wants</th><th class="num">To find</th><th class="num">Songs to try</th></tr>
${list.map(n => '<tr><td><a href="#' + n.st.key + '">' + esc(n.st.name) + '</a></td><td class="num">' + n.on + '</td><td class="num">' + n.want + '</td><td class="num ' + (n.lack ? 'lack' : 'full') + '">' + n.lack + '</td><td class="num">' + n.tries.length + '</td></tr>').join('\n')}
</table>
${body}</main>
<script>
const KEY = 'hb2-radio-tries';
const tries = JSON.parse(localStorage.getItem(KEY) || '{}');
const show = li => { const n = tries[li.dataset.id] || 0; li.querySelector('output').textContent = n; li.classList.toggle('tried', n > 0); };
document.querySelectorAll('li[data-id]').forEach(show);
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-try]');
  if (t) { const li = t.closest('li'); tries[li.dataset.id] = Math.max(0, (tries[li.dataset.id] || 0) + +t.dataset.try); localStorage.setItem(KEY, JSON.stringify(tries)); show(li); return; }
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const el = document.getElementById(b.dataset.copy), text = el.value !== undefined ? el.value : el.textContent;
  try { await navigator.clipboard.writeText(text); } catch (err) { const a = document.createElement('textarea'); a.value = text; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
  const was = b.textContent; b.textContent = 'Copied'; b.classList.add('ok'); setTimeout(() => { b.textContent = was; b.classList.remove('ok'); }, 1400);
});
</script></html>
`);
}

const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
const seconds = f => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim();

// Silence trimmed at both ends, then one loudness for every song (two-pass loudnorm), as a 96 kbit/s MP3:
// the radio plays through a small speaker in a door, so more would not be heard.
function convert(src, dst) {
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse';
  const norm = 'loudnorm=I=-16:TP=-1.5:LRA=11';
  const p = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', src, '-vn', '-af', trim + ',' + norm + ':print_format=json', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (p.status !== 0) throw new Error('ffmpeg could not read ' + src + '\n' + p.stderr);
  const m = JSON.parse(p.stderr.slice(p.stderr.lastIndexOf('{'), p.stderr.lastIndexOf('}') + 1));
  const second = norm + ':measured_I=' + m.input_i + ':measured_TP=' + m.input_tp + ':measured_LRA=' + m.input_lra + ':measured_thresh=' + m.input_thresh + ':offset=' + m.target_offset + ':linear=true';
  mkdirSync(dirname(dst), { recursive: true });
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-vn', '-af', trim + ',' + second, '-map_metadata', '-1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', dst]);
  return { lufs: +m.input_i };
}

function cmdImport() {
  const { stations, songs, wanted } = parseSongs();
  // new downloads in the inbox become the next take of their song
  if (existsSync(INBOX)) for (const f of readdirSync(INBOX)) {
    const ext = extname(f).toLowerCase(), id = f.slice(0, -ext.length), s = songs.find(x => x.id === id);
    if (!AUDIO.includes(ext)) continue;
    if (!s || s.source) { console.log('import: ' + f + ' in the inbox matches no Gemini song, left there'); continue; }
    const n = takes(s).reduce((a, t) => Math.max(a, t.n), 0) + 1, to = at('gemini/radio', s.id, 'take-' + n + ext);
    renameSync(join(INBOX, f), to);
    console.log('import: inbox/' + f + ' is take ' + n + ' of ' + s.id);
  }
  const have = [];
  for (const s of songs) {
    const t = chosen(s), dst = at(outRel(s));
    if (t && (!existsSync(dst) || statSync(t.file).mtimeMs > statSync(dst).mtimeMs)) {
      const r = convert(t.file, dst);
      console.log('import: ' + s.id + (s.source ? ' from ' + s.source : ' take ' + t.n) + ' (' + seconds(t.file).toFixed(1) + ' s at ' + r.lufs + ' LUFS) -> ' + outRel(s) + ', ' + seconds(dst).toFixed(1) + ' s, ' + Math.round(statSync(dst).size / 1024) + ' kB');
    }
    if (existsSync(dst)) have.push(s);
  }
  const rows = have.map(s => '  { ' + Object.entries({ st: s.st, id: s.id, title: s.title, by: s.by, d: Math.round(seconds(at(outRel(s))) * 10) / 10 }).map(([k, v]) => k + ': ' + JSON.stringify(v)).join(', ') + ' },');
  writeFileSync(TRACKS, "'use strict';\n// The recorded songs of the car radio, one file each in radio/<station>/<id>.mp3, `d` long in seconds.\n// Written by `node tools/radio.mjs import` from gemini/radio/songs.md. Do not edit by hand.\nconst TRACKS = [\n" + rows.join('\n') + (rows.length ? '\n' : '') + '];\n');
  writeSheet(stations, songs);
  console.log('import: ' + have.length + ' songs are in the game. ' + need(stations, songs).map(n => n.st.name + ' ' + n.on + ' of ' + n.want).join(', '));
}

function cmdCheck() {
  const src = readFileSync(TRACKS, 'utf8'), list = [...src.matchAll(/st:\s*"([^"]+)",\s*id:\s*"([^"]+)"/g)].map(m => 'radio/' + m[1] + '/' + m[2] + '.mp3');
  const files = existsSync(at('radio')) ? readdirSync(at('radio')).filter(d => d !== 'talk').flatMap(d => readdirSync(at('radio', d)).map(f => 'radio/' + d + '/' + f)) : [];
  const missing = list.filter(f => !existsSync(at(f))), extra = files.filter(f => !list.includes(f));
  if (missing.length || extra.length) { console.error('radio check: ' + (missing.length ? 'listed with no file: ' + missing.join(', ') + '. ' : '') + (extra.length ? 'files not listed: ' + extra.join(', ') : '')); process.exit(1); }
  console.log('radio check: ' + list.length + ' tracks, every one with its file');
  const want = scoresJs(pieces(), talkScore());
  if (!existsSync(SCORES) || readFileSync(SCORES, 'utf8') !== want) { console.error('radio check: src/15-scores.js does not match music/. Run node tools/radio.mjs scores'); process.exit(1); }
  console.log('radio check: src/15-scores.js matches music/');
  checkTalk();
}

// ---- the talk station ------------------------------------------------------------
// talk/script.txt (see its top) lists the voices, the fillers and the lines; tools/talk.py renders them into
// radio/talk/<voice>.js. The check reads the script the way talk.py does and wants every key in its voice's pack.
function talkKeys() {
  const want = {}, fills = [], split = new Set(), pieces = {};
  let fill = null, who = [], piece = null;
  for (const raw of readFileSync(at('talk/script.txt'), 'utf8').split('\n')) {
    if (!raw.trim() || raw.trimStart().startsWith('#')) continue;
    if (/^[ \t]/.test(raw)) { if (fill) { const k = raw.trim().split('=')[0].trim(); fill.keys.push(k); for (const v of fill.voices) want[v].add(fill.kind + ':' + k + '|cut'); } continue; }
    fill = null;
    const s = raw.includes(' #') ? raw.split('#')[0].trimEnd() : raw.trimEnd();
    let m;
    if ((m = s.match(/^voice (\S+)/))) want[m[1]] = new Set();
    else if ((m = s.match(/^split (\S+)/))) split.add(m[1]);
    else if ((m = s.match(/^fill (\S+) ([^:]+):/))) fills.push(fill = { kind: m[1], voices: m[2].split(',').map(v => v.trim()), keys: [] });
    else if ((m = s.match(/^== piece ([^:\s]+)/))) { piece = pieces[m[1]] = []; who = []; }   // a long-form piece: VOICE: text, numbered in order
    else if (s.startsWith('== ')) { piece = null; who = s.slice(3).split(',').map(v => v.trim()); }
    else if (piece && (m = s.match(/^([^\s:]+):/))) { if (m[1] !== 'comp') piece.push([m[1], Object.keys(pieces).find(k => pieces[k] === piece) + '.' + String(piece.length + 1).padStart(2, '0')]); }
    else if (!s.startsWith('slot ') && (m = s.match(/^([^\s:]+):(.*)$/))) {
      const whole = m[2].match(/\{(\w+)\*\}/);   // a whole line for each value of that fill: id@key
      for (const v of who) {
        if (!whole) { want[v].add(m[1] + (/\{\w+\}/.test(m[2]) ? '|cut' : '')); continue; }   // a line with names cut in: the fallback pack
        const f = fills.find(f => f.kind === whole[1] && f.voices.includes(v));
        for (const k of f ? f.keys : []) want[v].add(m[1] + '@' + k + (split.has(whole[1]) ? '|' + k.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : ''));
      }
    }
  }
  return { want, pieces };
}
function checkTalk() {
  const { want, pieces } = talkKeys(), bad = [];
  for (const [v, keys] of Object.entries(want)) {
    const f = at('radio/talk', v + '.js');
    if (!existsSync(f)) { bad.push('no radio/talk/' + v + '.js'); continue; }
    const packs = { '': {} };   // the voice's own pack, and the packs of its parts (<voice>.<city>.js)
    for (const g of readdirSync(at('radio/talk')).filter(g => g === v + '.js' || (g.startsWith(v + '.') && g.endsWith('.js'))))
      runInThisContext('(TALKPACK => {' + readFileSync(at('radio/talk', g), 'utf8') + '})')((name, clips, part) => { packs[part || ''] = clips; });
    const miss = [...keys].filter(k => { const [key, part] = k.split('|'); return !packs[part || ''] || !packs[part || ''][key]; });
    if (miss.length) bad.push(v + ' lacks ' + miss.slice(0, 8).join(', ') + (miss.length > 8 ? ' and ' + (miss.length - 8) + ' more' : ''));
  }
  // each long-form piece in a pack of its own, with every line, and in the list
  const listed = [];
  if (existsSync(at('radio/talk/pieces.js'))) runInThisContext('(TALKPIECES => {' + readFileSync(at('radio/talk/pieces.js'), 'utf8') + '})')(l => listed.push(...l.map(p => p.id)));
  for (const [id, lines] of Object.entries(pieces)) {
    const f = at('radio/talk', 'piece.' + id + '.js');
    if (!existsSync(f) || !listed.includes(id)) { bad.push('no piece ' + id + ' (radio/talk/piece.' + id + '.js, in pieces.js)'); continue; }
    let got = null;
    runInThisContext('(TALKPIECE => {' + readFileSync(f, 'utf8') + '})')((pid, info, packs) => { got = { info, packs }; });
    const miss = lines.filter(([v, k]) => !got || !got.packs[v] || !got.packs[v][k]).map(([v, k]) => v + '/' + k);
    if (miss.length || !got || got.info.steps.filter(s => s[0] !== 'comp').length !== lines.length) bad.push('piece ' + id + ' lacks ' + (miss.join(', ') || 'its order'));
  }
  const piecy = f => f === 'pieces.js' || (f.startsWith('piece.') && pieces[f.slice(6, -3)]);
  const extra = existsSync(at('radio/talk')) ? readdirSync(at('radio/talk')).filter(f => f !== 'NOTICE.txt' && !want[f.split('.')[0]] && !piecy(f)) : [];   // NOTICE.txt: Fish Audio's notice
  if (extra.length) bad.push('not a voice of the script: ' + extra.join(', '));
  if (bad.length) { console.error('radio check: the talk station: ' + bad.join('; ') + '. Run tools/talk.py'); process.exit(1); }
  // the request line introduces each piece and song by name; one without its lines is not requested (not an error)
  const host = {};
  if (existsSync(at('radio/talk/host.js'))) runInThisContext('(TALKPACK => {' + readFileSync(at('radio/talk/host.js'), 'utf8') + '})')((n, c) => Object.assign(host, c));
  const songs = [...readFileSync(SCORES, 'utf8').matchAll(/st: "([^"]+)", id: "([^"]+)"/g), ...readFileSync(TRACKS, 'utf8').matchAll(/st: "([^"]+)", id: "([^"]+)"/g)].map(m => m[1] + '/' + m[2]);
  const quiet = songs.filter(k => !host['song.in@' + k] || !host['song.out@' + k]);
  if (quiet.length) console.log('radio check: the request line has no introduction for ' + quiet.join(', ') + ' (run tools/talk.py)');
  // and a caller asks for each by name (c.req.song@), for each artist (c.req.by@), and for each Brinelight song by what
  // it is about (c.req.brine.<id>, written in the script)
  const asked = {};
  for (const v of Object.keys(want).filter(v => /^caller\d+$/.test(v))) if (existsSync(at('radio/talk', v + '.js'))) runInThisContext('(TALKPACK => {' + readFileSync(at('radio/talk', v + '.js'), 'utf8') + '})')((n, c) => Object.assign(asked, c));
  const by = [...readFileSync(SCORES, 'utf8').matchAll(/by: "([^"]*)"/g), ...readFileSync(TRACKS, 'utf8').matchAll(/by: "([^"]*)"/g)].map(m => m[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  const brine = (readFileSync(at('src/00-version.js'), 'utf8').match(/FROM_BRINELIGHT = \[([^\]]*)\]/) || ['', ''])[1].match(/[\w-]+/g) || [];
  const unasked = [...songs.filter(k => !asked['c.req.song@' + k]), ...new Set(by.filter(a => !asked['c.req.by@' + a]).map(a => 'artist ' + a)), ...brine.filter(id => !asked['c.req.brine.' + id]).map(id => 'Brinelight ' + id)];
  if (unasked.length) console.log('radio check: no caller asks for ' + unasked.join(', ') + ' (run tools/talk.py; a Brinelight song needs a c.req.brine line in the script)');
  console.log('radio check: the talk station has ' + Object.keys(want).length + ' voices with every line of talk/script.txt, and ' + Object.keys(pieces).length + ' long-form pieces');
}
// The frame of the talk station: idents, stings and beds, a cue each (15-talk.js plays them by name).
const TALK_CUES = ['ident', 'news', 'breaking', 'traffic', 'sports', 'calls', 'ads', 'out', 'soft', 'softnum', 'softstar', 'softout'];
function talkScore() {
  const f = join(MUSIC, 'talk.scrim');
  if (!existsSync(f)) return null;
  const score = readFileSync(f, 'utf8'), song = musicbox().compile(score);
  if (song.errors.length) throw new Error('music/talk.scrim: ' + song.errors.map(e => 'line ' + e.line + ': ' + e.msg).join('; '));
  const miss = TALK_CUES.filter(c => !song.cues[c]);
  if (miss.length) throw new Error('music/talk.scrim lacks the cues ' + miss.join(', '));
  return score;
}

// ---- musicbox ----------------------------------------------------------------
// A radio piece is a score with one cue, `song`, that only has play lines: it plays once, from start to end, and
// the station moves on. Its title and composer lines are the title and the artist the radio shows. Pattern choices
// ({A B}) must be the same length, so that the piece's length is known.
function musicbox() {
  if (!globalThis.Musicbox) runInThisContext(readFileSync(join(VENDOR, 'musicbox.js'), 'utf8'), { filename: 'musicbox.js' });
  return globalThis.Musicbox;
}
function pieces() {
  const MB = musicbox(), out = [];
  if (!existsSync(MUSIC)) return out;
  for (const st of readdirSync(MUSIC).sort()) {
    if (!statSync(join(MUSIC, st)).isDirectory()) continue;
    for (const f of readdirSync(join(MUSIC, st)).filter(f => f.endsWith('.scrim')).sort()) {
      const file = 'music/' + st + '/' + f, score = readFileSync(join(MUSIC, st, f), 'utf8'), song = MB.compile(score), c = song.cues && song.cues.song;
      const bad = msg => { throw new Error(file + ': ' + msg); };
      if (song.errors.length) bad(song.errors.map(e => 'line ' + e.line + ': ' + e.msg).join('; '));
      if (!c || song.cueOrder.length !== 1) bad('needs exactly one cue, called song');
      if (c.loop.dur || c.then) bad('the cue song must only have play lines: no loop and no then');
      if (!song.composer) bad('needs a composer line: the band the radio names');
      for (const sl of c.introSlots || []) if (sl.some(x => Math.abs(x.dur - sl[0].dur) > 1e-6)) bad('a pattern choice whose patterns differ in length: ' + sl.map(x => x.dur.toFixed(2) + ' s').join(' / '));
      out.push({ st, id: f.slice(0, -6), title: song.title, by: song.composer, d: Math.round(c.intro.dur * 100) / 100, score });
    }
  }
  return out;
}
function scoresJs(list, frame) {
  return "'use strict';\n// The musicbox pieces of the car radio, from music/<station>/<id>.scrim: a score each, with one cue, `song`, `d`\n// seconds long. Written by `node tools/radio.mjs scores`. Do not edit by hand.\nconst SCORES = [\n"
    + list.map(p => '  { ' + Object.entries(p).map(([k, v]) => k + ': ' + JSON.stringify(v)).join(', ') + ' },\n').join('') + '];\n'
    + '// The talk station\'s idents, stings and beds, from music/talk.scrim.\nconst TALK_SCORE = ' + JSON.stringify(frame) + ';\n';
}
const listenLink = text => 'https://a403.space/musicbox/editor/#score=' + deflateRawSync(Buffer.from(text), { level: 9 }).toString('base64url');
const mmss = d => Math.floor(d / 60) + ':' + String(Math.round(d % 60)).padStart(2, '0');
function cmdScores() {
  const list = pieces(), frame = talkScore();
  const names = Object.fromEntries([...readFileSync(at('src/15-audio.js'), 'utf8').matchAll(/key: '(\w+)', name: '([^']+)'/g)].map(m => [m[1], m[2]]));   // the dial, as STATIONS has it
  writeFileSync(SCORES, scoresJs(list, frame));
  for (const p of list) console.log(p.st + '/' + p.id + ': ' + p.title + ' · ' + p.by + ', ' + mmss(p.d));
  const about = p => (p.score.match(/^about\s+(.+)$/m) || ['', ''])[1];
  writeFileSync(join(MUSIC, 'listen.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Radio pieces</title>
<style>body { margin: 0; padding: 28px 20px 60px; background: #f6efe0; color: #2a2740; font: 16px/1.45 system-ui, sans-serif; } main { max-width: 760px; margin: 0 auto; }
h1 { font-size: 28px; margin: 0 0 6px; } h2 { font-size: 20px; margin: 26px 0 8px; } ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
li { background: #fffaf0; border: 2px solid #2a2740; border-radius: 12px; padding: 12px 16px; box-shadow: 3px 3px 0 #2a2740; display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; align-items: center; }
b { font-size: 18px; } span { color: #5d5870; font-size: 14px; } p { grid-column: 1 / -1; margin: 0; font-size: 14px; }
a { grid-row: 1 / 3; grid-column: 2; font-weight: 700; color: #2a2740; background: #ffc93c; border: 2px solid #2a2740; border-radius: 8px; padding: 8px 14px; text-decoration: none; }</style>
<main><h1>Radio pieces</h1><p>The musicbox scores of the car radio. Listen opens one in the musicbox editor, ready to play. Written by <code>node tools/radio.mjs scores</code>.</p>
${[...new Set(list.map(p => p.st))].map(st => '<h2>' + esc(names[st] || st) + '</h2><ul>' + list.filter(p => p.st === st).map(p => '<li><b>' + esc(p.title) + '</b><span>' + esc(p.by) + ' · ' + mmss(p.d) + '</span><a href="' + listenLink(p.score) + '" target="_blank" rel="noopener">Listen</a><p>' + esc(about(p)) + '</p></li>').join('') + '</ul>').join('')}
${frame ? '<h2>Bay Talk 1090 AM</h2><ul><li><b>The frame</b><span>idents, stings and beds: pick a cue in the editor</span><a href="' + listenLink(frame) + '" target="_blank" rel="noopener">Listen</a><p>' + esc((frame.match(/^about\s+(.+)$/m) || ['', ''])[1]) + '</p></li></ul>' : ''}
</main></html>
`);
  console.log('scores: ' + list.length + ' pieces' + (frame ? ' and the talk frame' : '') + ' in src/15-scores.js. Listen: ' + join(MUSIC, 'listen.html'));
}

// musicbox is ES modules. The bundle wraps each one in a function and links them by name, in one script that sets
// window.Musicbox, so that the page still works from file://. The same as Brinelight's tools/music.js.
const MODULES = ['score', 'random', 'synth', 'vocals', 'player'];   // in the order they import each other
function wrap(name, src) {
  const names = [], list = s => s.replace(/\/\/.*$/gm, '').split(',').map(x => x.trim()).filter(Boolean);   // a list can have a // comment in it
  const body = src
    .replace(/^import\s*\{([^}]*)\}\s*from\s*'\.\/([a-z]+)\.js';.*$/gm, (_, ids, from) => {
      if (!MODULES.includes(from)) throw new Error(name + '.js imports ' + from + '.js, which the bundle leaves out');
      return 'const { ' + list(ids).map(x => x.replace(/\s+as\s+/, ': ')).join(', ') + ' } = M.' + from + ';';
    })
    .replace(/^export\s*\{([^}]*)\};?/gm, (_, ids) => { names.push(...list(ids)); return ''; })
    .replace(/^export\s+((?:async\s+)?function\*?|class|const|let)\s+([A-Za-z_$][\w$]*)/gm, (_, kw, id) => { names.push(id); return kw + ' ' + id; });
  if (/^\s*(import|export)\b/m.test(body)) throw new Error(name + '.js has an import or export the bundle cannot read');
  if (/\bimport\.meta\b|\bimport\(/.test(body)) throw new Error(name + '.js uses import.meta or import()');
  return 'M.' + name + " = (function () {\n'use strict';\n" + body.trim() + '\nreturn { ' + names.join(', ') + ' };\n})();\n';
}
function cmdVendor(dir) {
  let commit = 'unknown', dirty = false;
  try {
    commit = run('git', ['-C', dir, 'rev-parse', '--short', 'HEAD']).trim();
    dirty = run('git', ['-C', dir, 'status', '--porcelain', 'src', 'LICENSE', 'NOTICE']).trim() !== '';
  } catch (e) { /* not a git clone */ }
  const parts = MODULES.map(m => wrap(m, readFileSync(join(dir, 'src', m + '.js'), 'utf8')));
  const out = '/* musicbox ' + commit + (dirty ? ' (with uncommitted changes)' : '') + ': https://github.com/andre-larsson/musicbox\n'
    + '   Apache License 2.0; see LICENSE and NOTICE beside this file. Bundled by tools/radio.mjs from src/' + MODULES.join('.js, src/') + '.js,\n'
    + '   unchanged apart from the import and export lines. Sets window.Musicbox = { MusicPlayer, compile }. */\n'
    + '(function () {\nconst M = {};\n' + parts.join('\n')
    + 'globalThis.Musicbox = { MusicPlayer: M.player.MusicPlayer, compile: M.score.compile, version: ' + JSON.stringify(commit) + ' };\n})();\n';
  mkdirSync(VENDOR, { recursive: true });
  writeFileSync(join(VENDOR, 'musicbox.js'), out);
  for (const f of ['LICENSE', 'NOTICE']) writeFileSync(join(VENDOR, f), readFileSync(join(dir, f)));
  console.log('vendor/musicbox/musicbox.js: musicbox ' + commit + (dirty ? ' (dirty)' : '') + ', ' + Math.round(out.length / 1024) + ' kB');
}

const cmd = process.argv[2];
if (cmd === 'prompts') cmdPrompts();
else if (cmd === 'import') cmdImport();
else if (cmd === 'check') cmdCheck();
else if (cmd === 'scores') cmdScores();
else if (cmd === 'vendor') cmdVendor(resolve(process.argv[3] || join(root, '..', 'musicbox')));
else { console.error('usage: node tools/radio.mjs prompts | import | check | scores | vendor [DIR]'); process.exit(2); }
