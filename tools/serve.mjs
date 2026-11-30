// A tiny static server for the game folder, for when a file:// page is not enough
// (a phone on the same network, for example).   node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url))), port = +process.argv[2] || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg' };
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = normalize(join(root, path.endsWith('/') ? path + 'index.html' : path));
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    const body = await readFile(file), head = { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store', 'accept-ranges': 'bytes' };
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');   // a radio song is joined partway through, which needs ranges
    if (r) { const a = r[1] ? +r[1] : body.length - +r[2], b = r[1] && r[2] ? Math.min(+r[2], body.length - 1) : body.length - 1; res.writeHead(206, { ...head, 'content-range': `bytes ${a}-${b}/${body.length}` }).end(body.subarray(a, b + 1)); }
    else res.writeHead(200, head).end(body);
  }
  catch (e) { res.writeHead(404).end('Not found'); }
}).listen(port, () => console.log('Hotwire Bay 2 at http://localhost:' + port + '/'));
