// The recorded songs of the car radio, from lyrics to the game.
//   node tools/radio.mjs prompts   writes gemini/radio/<id>/prompt.txt for every Gemini song in gemini/radio/songs.md,
//                                  a page to copy the planned ones from (gemini/radio/prompts.html), batch by batch,
//                                  and the queue of those with no take yet (gemini/wanted-media.tsv, for gemini-gen)
//   node tools/radio.mjs import    takes new downloads from gemini/radio/inbox/<id>.mp3 as the song's next take,
//                                  converts the newest take of each song (or the one `Take: N` names, or its
//                                  `Source:` file) into radio/<station>/<id>.mp3 at one loudness, and rewrites
//                                  src/15-tracks.js
//   node tools/radio.mjs check     every track in src/15-tracks.js has its file, and every file is listed, and
//                                  src/15-scores.js matches music/
// The radio's musicbox pieces (https://github.com/andre-larsson/musicbox, synthesised in the browser from a score):
//   node tools/radio.mjs scores    compiles every music/<station>/<id>.scrim into src/15-scores.js, and writes
//                                  music/listen.html, a link for each that opens it in the musicbox editor to listen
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
const SONGS = at('gemini/radio/songs.md'), SCORES = at('src/15-scores.js'), MUSIC = at('music'), VENDOR = at('vendor/musicbox'), QUEUE = at('gemini/wanted-media.tsv'), TRACKS = at('src/15-tracks.js'), INBOX = at('gemini/radio/inbox');
const AUDIO = ['.mp3', '.m4a', '.wav', '.ogg', '.mp4'];
const BATCHES = { 1: 'Batch 1 · puts every station on the air', 2: 'Batch 2 · variety for the thin stations', 3: 'Batch 3 · later' };

function parseSongs() {
  const stations = [], songs = [];
  let st = null, song = null;
  for (const line of readFileSync(SONGS, 'utf8').split('\n')) {
    let m;
    if ((m = line.match(/^## (\S+) · (.+)$/))) { st = { key: m[1], name: m[2].trim(), genre: '' }; stations.push(st); song = null; continue; }
    if ((m = line.match(/^### (\S+) · (.+?) · (.+)$/))) {
      if (!st) throw new Error('song before any station: ' + line);
      song = { st: st.key, station: st, id: m[1], title: m[2].trim(), by: m[3].trim(), style: '', hook: '', avoid: '', take: 0, batch: '', source: '', lines: [] }; songs.push(song); continue;
    }
    if (!st) continue;
    if (!song) { if ((m = line.match(/^Genre: (.+)$/))) st.genre = m[1].trim(); continue; }
    if (!song.style && !song.genre && (m = line.match(/^Genre: (.+)$/))) { song.genre = m[1].trim(); continue; }
    if (!song.style && (m = line.match(/^Style: (.+)$/))) { song.style = m[1].trim(); continue; }
    if (!song.hook && (m = line.match(/^Hook: (.+)$/))) { song.hook = m[1].trim(); continue; }
    if (!song.avoid && (m = line.match(/^Avoid: (.+)$/))) { song.avoid = m[1].trim(); continue; }
    if ((m = line.match(/^Take: (\d+)$/))) { song.take = +m[1]; continue; }
    if ((m = line.match(/^Batch: (\S+)$/))) { song.batch = m[1]; continue; }
    if ((m = line.match(/^Source: (.+)$/))) { song.source = m[1].trim(); continue; }
    song.lines.push(line);
  }
  for (const s of songs) {
    s.lyrics = s.lines.join('\n').trim(); delete s.lines;
    s.instrumental = s.lyrics === 'Instrumental.';
    if (s.source) continue;   // a finished song from a file: no prompt
    if (!s.style || !s.lyrics || !s.station.genre) throw new Error('song ' + s.id + ' needs a Style, lyrics (or "Instrumental.") and a station Genre');
    if (!BATCHES[s.batch] && s.batch !== 'shelved') throw new Error('song ' + s.id + ' needs a Batch: 1, 2, 3 or shelved');
  }
  const ids = songs.map(s => s.id), dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) throw new Error('two songs have the id ' + dup);
  // the first song of every station, then the second ones, and so on, so each station gets on the air early
  const order = [];
  for (let i = 0; ; i++) { const row = stations.map(x => songs.filter(s => s.st === x.key)[i]).filter(Boolean); if (!row.length) break; order.push(...row); }
  // the Gemini songs still planned, batch by batch
  const wanted = order.filter(s => !s.source && BATCHES[s.batch]).sort((a, b) => a.batch - b.batch);
  return { stations, songs: order, wanted };
}

// Gemini knows nothing about the game, so every prompt stands alone. The sound and the song's trick come first,
// then rules that push the model past its safe, smooth default (the first takes were bland: generic opera, polite
// synth-pop), then a line of context, the lyrics, and what to avoid.
function prompt(s) {
  const kind = s.instrumental ? 'track' : 'song';
  const out = [s.instrumental ? 'Make a complete instrumental track, about 3 minutes long, titled "' + s.title + '".' : 'Make a complete song with sung vocals in English, about 3 minutes long, titled "' + s.title + '".', '',
    'Sound: ' + s.style, ''];
  if (s.hook) out.push('The hook: ' + s.hook, '');
  out.push('Make it a standout, not background music:',
    s.instrumental ? '- A catchy theme from the first bars: short, on a big, simple melodic shape, stated by the lead, repeated and answered, so a listener can hum it after one hearing.'
      : '- A catchy melody from the first line. The title hook is short, on a big, simple melodic shape, repeated and answered, so a listener can sing it back after one chorus.',
    '- Hard, punchy transients: drums that crack and snap, dry close-up attacks, stabs and hits that cut off dead. No soft, washed-out mix.',
    '- Big contrasts: at least one dead stop of total silence before a big entrance, sudden drops to almost nothing, then everything at once.',
    '- Something new in every section: an instrument, a counter-melody, a rhythmic trick or a vocal effect. The last ' + (s.instrumental ? 'section' : 'chorus') + ' is the biggest moment.',
    '- The genre\'s wildest habits, played by virtuosos with complete conviction, turned up past the usual.', '',
    'It plays on "' + s.station.name + '" (' + s.station.genre + '), a fictional radio station in a cartoon video game set on a sunny coast.'
      + (s.instrumental ? '' : ' The words are the joke: sing them clearly, with perfect comic timing, and never wink.'), '');
  if (!s.instrumental) out.push('Sing these lyrics as written, in this order. Words in [square brackets] are section names or directions, not words to sing. Lines marked [Spoken] are spoken, not sung. Words in (round brackets) are backing vocals.', '', s.lyrics, '');
  out.push('Avoid: ' + (s.avoid ? s.avoid + ', ' : '') + 'bland, smooth or polite production, a stock arrangement, a melody that wanders, a mid-tempo plod, imitating any real singer or band, explicit language, silence at the start, a fade-out (end on a hard final hit or chord), radio DJ talk, car sound effects.');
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
  for (const s of gem) { mkdirSync(at('gemini/radio', s.id), { recursive: true }); writeFileSync(at('gemini/radio', s.id, 'prompt.txt'), prompt(s)); }
  for (const d of readdirSync(at('gemini/radio'))) if (existsSync(at('gemini/radio', d, 'prompt.txt')) && !gem.some(s => s.id === d)) { rmSync(at('gemini/radio', d, 'prompt.txt')); if (!readdirSync(at('gemini/radio', d)).length) rmSync(at('gemini/radio', d), { recursive: true }); console.log('prompts: ' + d + ' is no longer a Gemini song, its prompt is gone'); }
  const todo = wanted.filter(s => !takes(s).length && !existsSync(at(outRel(s))));
  writeFileSync(QUEUE, '# Wanted media for Gemini, written by `node tools/radio.mjs prompts` from gemini/radio/songs.md. Run with the gemini-gen skill: queue gemini/wanted-media.tsv\n'
    + todo.map(s => ['radio/' + s.id + '/take-1.mp3', '@radio/' + s.id + '/prompt.txt', 'then run: node tools/radio.mjs import'].join('\t') + '\n').join(''));
  writeSheet(stations, wanted);
  console.log('prompts: ' + gem.length + ' Gemini songs, ' + wanted.length + ' of them planned, ' + todo.length + ' not made yet. Copy them from ' + at('gemini/radio/prompts.html'));
}

// A page to make the songs by hand: copy a prompt into a new chat with Gemini's music tool, then save the
// download into the inbox under the name shown.
function writeSheet(stations, songs) {
  const card = (s, i) => {
    const state = existsSync(at(outRel(s))) ? ['in', 'In the game'] : takes(s).length ? ['take', 'Take waiting for import'] : ['todo', 'Not made yet'];
    return '<li class="' + state[0] + '" data-id="' + s.id + '"><div class="top"><span class="n">' + (i + 1) + '</span><div class="what"><b>' + esc(s.title) + '</b><span>' + esc(s.station.name) + ' · ' + esc(s.by) + (s.instrumental ? ' · instrumental' : '') + '</span></div><em>' + state[1] + '</em></div>'
      + '<div class="acts"><button data-copy="p' + i + '">Copy prompt</button><button data-copy="f' + i + '">Copy file name</button><code>' + s.id + '.mp3</code><label><input type="checkbox"> made</label></div>'
      + '<details><summary>Show the prompt</summary><pre id="p' + i + '">' + esc(prompt(s)) + '</pre></details><textarea hidden id="f' + i + '">' + s.id + '.mp3</textarea></li>';
  };
  writeFileSync(at('gemini/radio/prompts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Radio songs to make</title>
<style>
body { margin: 0; padding: 28px 20px 60px; background: #f6efe0; color: #2a2740; font: 16px/1.45 system-ui, sans-serif; }
main { max-width: 820px; margin: 0 auto; } h1 { font-size: 28px; margin: 0 0 6px; } h2 { font-size: 20px; margin: 30px 0 0; } p { margin: 0 0 10px; }
ol { list-style: none; padding: 0; margin: 12px 0 0; display: grid; gap: 12px; }
li { background: #fffaf0; border: 2px solid #2a2740; border-radius: 12px; padding: 14px 16px; box-shadow: 3px 3px 0 #2a2740; }
li.in { opacity: .55; } li.done { background: #eef6ec; }
.top { display: flex; align-items: center; gap: 12px; } .n { flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: #ffc93c; border: 2px solid #2a2740; font-weight: 700; }
.what { flex: 1; display: flex; flex-direction: column; } .what b { font-size: 18px; } .what span { color: #5d5870; font-size: 14px; }
em { font-style: normal; font-size: 13px; font-weight: 600; padding: 3px 8px; border-radius: 6px; background: #ece4d2; } .in em { background: #cfe8cf; } .take em { background: #ffe39a; }
.acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
button { font: 600 15px system-ui, sans-serif; padding: 8px 14px; border-radius: 8px; border: 2px solid #2a2740; background: #fff; cursor: pointer; } button:first-child { background: #ffc93c; } button.ok { background: #9fd89f; }
code { font-size: 14px; background: #ece4d2; padding: 3px 6px; border-radius: 5px; } label { margin-left: auto; font-size: 14px; }
details { margin-top: 10px; } summary { cursor: pointer; color: #5d5870; font-size: 14px; } pre { white-space: pre-wrap; font-size: 13px; background: #f6efe0; padding: 10px; border-radius: 8px; }
</style><main><h1>Radio songs to make</h1>
<p>For each song: open a <b>new chat</b> in Gemini, choose the music tool, paste the prompt and send. Download the track as <b>Audio only</b>, listen to it, and if it is a keeper save it as the file name shown, into:</p>
<p><code>${esc(INBOX)}</code></p>
<p>Then <code>node tools/radio.mjs import</code> takes it into the game. A second download for the same song becomes its next take and replaces the first. ${songs.length} songs, in batches: the first puts every station on the air.</p>
${Object.keys(BATCHES).map(b => { const list = songs.map((s, i) => [s, i]).filter(([s]) => s.batch === b); return list.length ? '<h2>' + esc(BATCHES[b]) + '</h2><ol>' + list.map(([s, i]) => card(s, i)).join('') + '</ol>' : ''; }).join('')}</main>
<script>
const KEY = 'hb2-radio-made';
const made = JSON.parse(localStorage.getItem(KEY) || '{}');
for (const li of document.querySelectorAll('li')) { const box = li.querySelector('input'); box.checked = !!made[li.dataset.id]; li.classList.toggle('done', box.checked);
  box.addEventListener('change', () => { made[li.dataset.id] = box.checked; localStorage.setItem(KEY, JSON.stringify(made)); li.classList.toggle('done', box.checked); }); }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const el = document.getElementById(b.dataset.copy), text = el.value !== undefined ? el.value : el.textContent;
  try { await navigator.clipboard.writeText(text); } catch (err) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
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
  writeSheet(stations, wanted);
  console.log('import: ' + have.length + ' songs are in the game. Planned and not made yet: ' + (wanted.filter(s => !have.includes(s)).map(s => s.id).join(', ') || 'none'));
}

function cmdCheck() {
  const src = readFileSync(TRACKS, 'utf8'), list = [...src.matchAll(/st:\s*"([^"]+)",\s*id:\s*"([^"]+)"/g)].map(m => 'radio/' + m[1] + '/' + m[2] + '.mp3');
  const files = existsSync(at('radio')) ? readdirSync(at('radio')).flatMap(d => readdirSync(at('radio', d)).map(f => 'radio/' + d + '/' + f)) : [];
  const missing = list.filter(f => !existsSync(at(f))), extra = files.filter(f => !list.includes(f));
  if (missing.length || extra.length) { console.error('radio check: ' + (missing.length ? 'listed with no file: ' + missing.join(', ') + '. ' : '') + (extra.length ? 'files not listed: ' + extra.join(', ') : '')); process.exit(1); }
  console.log('radio check: ' + list.length + ' tracks, every one with its file');
  const want = scoresJs(pieces());
  if (!existsSync(SCORES) || readFileSync(SCORES, 'utf8') !== want) { console.error('radio check: src/15-scores.js does not match music/. Run node tools/radio.mjs scores'); process.exit(1); }
  console.log('radio check: src/15-scores.js matches music/');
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
function scoresJs(list) {
  return "'use strict';\n// The musicbox pieces of the car radio, from music/<station>/<id>.scrim: a score each, with one cue, `song`, `d`\n// seconds long. Written by `node tools/radio.mjs scores`. Do not edit by hand.\nconst SCORES = [\n"
    + list.map(p => '  { ' + Object.entries(p).map(([k, v]) => k + ': ' + JSON.stringify(v)).join(', ') + ' },\n').join('') + '];\n';
}
const listenLink = text => 'https://a403.space/musicbox/editor/#score=' + deflateRawSync(Buffer.from(text), { level: 9 }).toString('base64url');
const mmss = d => Math.floor(d / 60) + ':' + String(Math.round(d % 60)).padStart(2, '0');
function cmdScores() {
  const list = pieces(), names = Object.fromEntries(parseSongs().stations.map(s => [s.key, s.name]));
  writeFileSync(SCORES, scoresJs(list));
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
</main></html>
`);
  console.log('scores: ' + list.length + ' pieces in src/15-scores.js. Listen: ' + join(MUSIC, 'listen.html'));
}

// musicbox is ES modules. The bundle wraps each one in a function and links them by name, in one script that sets
// window.Musicbox, so that the page still works from file://. The same as Brinelight's tools/music.js.
const MODULES = ['score', 'random', 'synth', 'player'];   // in the order they import each other
function wrap(name, src) {
  const names = [], list = s => s.split(',').map(x => x.trim()).filter(Boolean);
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
