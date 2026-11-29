// Joins index.html, style.css and src/*.js into one self-contained HTML file, for sharing
// or hosting as a single file. The game itself never needs this step.
//   node tools/bundle.mjs [out.html] [--fragment]
// --fragment leaves out the <html>/<head>/<body> wrapper, for hosts that add their own.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url))), args = process.argv.slice(2);
const fragment = args.includes('--fragment'), out = resolve(args.find(a => !a.startsWith('--')) || join(root, 'dist', 'hotwire-bay-2.html'));
const page = readFileSync(join(root, 'index.html'), 'utf8'), css = readFileSync(join(root, 'style.css'), 'utf8');
const js = readdirSync(join(root, 'src')).filter(f => f.endsWith('.js')).sort().map(f => '// ---- ' + f + ' ----\n' + readFileSync(join(root, 'src', f), 'utf8')).join('\n');
if (/<\/script/i.test(js)) throw new Error('a source file contains "</script", which would end the inline script early');
const pick = (re, what) => { const m = page.match(re); if (!m) throw new Error('index.html: no ' + what); return m[1]; };
const body = pick(/<body>([\s\S]*?)<script src=/, 'body markup').trim(), fonts = pick(/(<link rel="stylesheet" href="https:\/\/fonts[^>]*>)/, 'font link');
const head = '<title>Hotwire Bay 2</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n' + fonts + '\n<style>\n' + css + '</style>';
const html = fragment
  ? head + '\n' + body + '\n<script>\n' + js + '</script>\n'
  : '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + head + '\n</head>\n<body>\n' + body + '\n<script>\n' + js + '</script>\n</body>\n</html>\n';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log('wrote ' + out + ' (' + Math.round(html.length / 1024) + ' KB)');
