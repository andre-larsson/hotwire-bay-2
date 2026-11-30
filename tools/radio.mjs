// The recorded songs of the car radio, from lyrics to the game.
//   node tools/radio.mjs prompts   writes gemini/radio/<id>/prompt.txt for every Gemini song in gemini/radio/songs.md,
//                                  a page to copy the planned ones from (gemini/radio/prompts.html), batch by batch,
//                                  and the queue of those with no take yet (gemini/wanted-media.tsv, for gemini-gen)
//   node tools/radio.mjs import    takes new downloads from gemini/radio/inbox/<id>.mp3 as the song's next take,
//                                  converts the newest take of each song (or the one `Take: N` names, or its
//                                  `Source:` file) into radio/<station>/<id>.mp3 at one loudness, and rewrites
//                                  src/15-tracks.js
//   node tools/radio.mjs check     every track in src/15-tracks.js has its file, and every file is listed
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => join(root, ...p);
const SONGS = at('gemini/radio/songs.md'), QUEUE = at('gemini/wanted-media.tsv'), TRACKS = at('src/15-tracks.js'), INBOX = at('gemini/radio/inbox');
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
      song = { st: st.key, station: st, id: m[1], title: m[2].trim(), by: m[3].trim(), style: '', take: 0, batch: '', source: '', lines: [] }; songs.push(song); continue;
    }
    if (!st) continue;
    if (!song) { if ((m = line.match(/^Genre: (.+)$/))) st.genre = m[1].trim(); continue; }
    if (!song.style && !song.genre && (m = line.match(/^Genre: (.+)$/))) { song.genre = m[1].trim(); continue; }
    if (!song.style && (m = line.match(/^Style: (.+)$/))) { song.style = m[1].trim(); continue; }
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

// Gemini knows nothing about the game, so every prompt stands alone.
function prompt(s) {
  const g = s.genre || s.station.genre, kind = s.instrumental ? 'track' : 'song';
  const out = [s.instrumental ? 'Make a complete instrumental track, about 3 minutes long.' : 'Make a complete song, about 3 minutes long, with sung vocals in English.', '',
    'What it is for: one ' + kind + ' on a fictional radio station in a video game. The game, Hotwire Bay 2, is a light-hearted, cartoonish top-down driving game set in a sunny coastal county: a city on a bay, beach resorts, farm towns with lavender and sunflower fields, a fishing village, highways and a speedway. Players borrow cars without asking, outrun the police and do odd jobs. The '
    + kind + ' plays on the car radio, on the station "' + s.station.name + '" (' + s.station.genre + '), while the player drives. '
    + (s.instrumental ? 'It is a loving parody of ' + g + ': every habit of the genre, played brilliantly and with a wink.' : 'It is a comedy song: a loving parody of ' + g + ', performed completely straight by a first-class band, with funny words sung clearly enough to follow.'),
    '', 'Title: "' + s.title + '"', 'Style: ' + s.style, ''];
  if (!s.instrumental) out.push('Sing these lyrics as written, in this order. Words in [square brackets] are section names or directions, not words to sing. Lines marked [Spoken] are spoken, not sung. Words in (round brackets) are backing vocals.', '', s.lyrics, '');
  out.push('Avoid: imitating any real singer or band, explicit language, silence at the start, a long fade-out (end on a clear final note), radio DJ talk, car sound effects.');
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
}

const cmd = process.argv[2];
if (cmd === 'prompts') cmdPrompts();
else if (cmd === 'import') cmdImport();
else if (cmd === 'check') cmdCheck();
else { console.error('usage: node tools/radio.mjs prompts | import | check'); process.exit(2); }
