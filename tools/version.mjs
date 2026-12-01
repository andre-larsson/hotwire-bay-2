// Checks src/00-version.js, the version, What's new and the Credits. The deploy runs it.
//   node tools/version.mjs
// The top entry of the history has the version number, the versions go down the list, every date is a real date
// (YYYY-MM-DD) and no date is later than the one above it, and every entry says something. The credits have a head
// and lines in every section, every [text](link) goes to an https address, and the songs from Brinelight are the
// ones that songs.md takes from Brinelight.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2] || join(root, 'src/00-version.js');
const { VERSION, CHANGELOG, CREDITS, FROM_BRINELIGHT } = vm.runInNewContext(readFileSync(file, 'utf8') + '\n;({ VERSION, CHANGELOG, CREDITS, FROM_BRINELIGHT })', {}, { filename: file });

const bad = [], semver = /^(\d+)\.(\d+)\.(\d+)$/;
const parts = v => v.match(semver).slice(1).map(Number);
const newer = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const realDate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return false; const t = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return t.getUTCFullYear() === +m[1] && t.getUTCMonth() === m[2] - 1 && t.getUTCDate() === +m[3]; };

if (!semver.test(VERSION)) bad.push('VERSION ' + JSON.stringify(VERSION) + ' is not x.y.z');
if (!Array.isArray(CHANGELOG) || !CHANGELOG.length) bad.push('CHANGELOG is empty');
else {
  if (CHANGELOG[0].v !== VERSION) bad.push('the top entry is v' + CHANGELOG[0].v + ', but VERSION is ' + VERSION);
  CHANGELOG.forEach((r, i) => {
    const at = 'entry ' + (i + 1) + ' (v' + r.v + ')';
    if (!semver.test(r.v || '')) { bad.push(at + ': the version is not x.y.z'); return; }
    if (!realDate(r.date)) bad.push(at + ': ' + JSON.stringify(r.date) + ' is not a real date (YYYY-MM-DD)');
    if (!Array.isArray(r.items) || !r.items.length || !r.items.every(t => typeof t === 'string' && t.trim())) bad.push(at + ': it says nothing');
    const up = CHANGELOG[i - 1];
    if (up && semver.test(up.v || '')) {
      if (!newer(up.v, r.v)) bad.push(at + ': v' + up.v + ' above it is not newer (the versions go down the list)');
      if (realDate(up.date) && realDate(r.date) && up.date < r.date) bad.push(at + ': dated ' + r.date + ', after v' + up.v + ' above it (' + up.date + ')');
    }
  });
}

const lines = [];
if (!Array.isArray(CREDITS) || !CREDITS.length) bad.push('CREDITS is empty');
else for (const c of CREDITS) {
  if (!c.head || !Array.isArray(c.lines) || !c.lines.length || !c.lines.every(l => typeof l === 'string' && l.trim())) bad.push('credits: the section ' + JSON.stringify(c.head) + ' needs a head and lines');
  else lines.push(...c.lines);
}
for (const t of [...lines, ...(CHANGELOG || []).flatMap(r => r.items || [])]) {
  for (const m of t.matchAll(/\[([^\]]*)\]\(([^)]*)\)/g)) if (!/^https:\/\/\S+$/.test(m[2])) bad.push('the link "' + m[1] + '" goes to ' + JSON.stringify(m[2]) + ', not an https address');
}
for (const t of lines) for (const m of t.matchAll(/\{(\w+)\}/g)) if (!['songs', 'scores', 'gemini', 'brinelight'].includes(m[1])) bad.push('credits: {' + m[1] + '} is not a count the page knows');

// The songs from Brinelight: a `### id · Title · Artist` heading in songs.md with a `Source:` line in Brinelight.
const songsMd = join(root, 'gemini/radio/songs.md');
if (existsSync(songsMd)) {
  const brine = [];
  let id = null;
  for (const l of readFileSync(songsMd, 'utf8').split('\n')) {
    const h = /^### ([^ ]+) · /.exec(l);
    if (h) id = h[1];
    else if (/^## /.test(l)) id = null;
    else if (id && /^Source: .*brinelight/.test(l)) brine.push(id);
  }
  const miss = brine.filter(x => !FROM_BRINELIGHT.includes(x)), extra = FROM_BRINELIGHT.filter(x => !brine.includes(x));
  if (miss.length) bad.push('FROM_BRINELIGHT lacks ' + miss.join(', ') + ', which songs.md takes from Brinelight');
  if (extra.length) bad.push('FROM_BRINELIGHT has ' + extra.join(', ') + ', which songs.md does not take from Brinelight');
}

if (bad.length) { console.error('version check: ' + bad.length + ' problem' + (bad.length > 1 ? 's' : '') + '\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('version check: v' + VERSION + ', ' + CHANGELOG.length + ' entries in What’s new, newest first, ' + CREDITS.length + ' sections of credits');
