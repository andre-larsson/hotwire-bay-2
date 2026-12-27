// Drives the built game in headless Chrome over the DevTools protocol (no dependencies).
//   node tools/drive.mjs <script.mjs> [--w 1280 --h 720 --mobile --pads]
// The script default-exports async ({ evaluate, shot, key, sleep, click }) => {...}
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const W = +opt('w', 1280), H = +opt('h', 720), mobile = args.includes('--mobile');
const page = /^https?:/.test(opt('page', '')) ? opt('page') : pathToFileURL(resolve(opt('page', 'index.html'))).href;   // a file, or a URL from tools/serve.mjs
const dir = mkdtempSync(join(tmpdir(), 'hb-'));   // Chrome picks a free port and writes it here: with a random one, two of many runs at once now and then shared a browser
const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run',
  '--user-data-dir=' + dir, '--remote-debugging-port=0', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Chrome goes, and its profile with it (18 MB a run), also when the run is stopped from outside (timeout, Ctrl+C).
const quit = async () => {
  if (chrome.exitCode === null && chrome.signalCode === null) { const gone = new Promise(r => chrome.once('exit', r)); chrome.kill(); await Promise.race([gone, sleep(4000)]); }
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 }); } catch (e) { /* a file still in use: it stays */ }
};
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => quit().then(() => process.exit(1)));
let ws, id = 0; const pending = new Map(), logs = [];
async function connect() {
  for (let i = 0; i < 60; i++) {
    try { const port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0], l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const t = l.find(x => x.type === 'page'); if (t) { ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); return; } } catch (e) { /* not up yet */ }
    await sleep(150);
  }
  throw new Error('chrome did not start');
}
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
try {
  await connect();
  ws.onclose = () => { for (const p of pending.values()) p.rej(new Error('chrome has gone')); pending.clear(); };   // fail, and do not wait for ever
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.consoleAPICalled') logs.push('[' + m.params.type + '] ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
    else if (m.method === 'Runtime.exceptionThrown') logs.push('[EXCEPTION] ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push('[log] ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: mobile ? 2 : 1, mobile });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });   // as a window in front: else :focus never matches, and a controller is ignored (11-pad.js)
  // The page sees no real controller: somebody playing on one while the tests run played in them as well, and felt their
  // vibration. A tool that wants one puts a stand-in in its place; --pads lets the real ones in.
  if (!args.includes('--pads')) await send('Page.addScriptToEvaluateOnNewDocument', { source: 'navigator.getGamepads = () => [];' });
  await send('Page.navigate', { url: page });
  await sleep(1800);
  for (let i = 0; i < 100 && (await send('Runtime.evaluate', { expression: 'document.readyState' })).result.value !== 'complete'; i++) await sleep(100);   // a busy computer
  const api = {
    sleep, logs,
    evaluate: async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
    shot: async file => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(file, Buffer.from(r.data, 'base64')); return file; },
    key: async (code, ms = 60) => { const key = code.startsWith('Key') ? code.slice(3).toLowerCase() : code; await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0 }); await sleep(ms); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key }); },
    click: async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); },
    tap: async (x, y) => { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
  };
  const mod = await import(pathToFileURL(resolve(args[0])).href);
  await mod.default(api);
  if (logs.length) console.log('--- page console ---\n' + [...new Set(logs)].slice(0, 40).join('\n'));
} finally { try { ws && ws.close(); } catch (e) { /* closing */ } await quit(); }
