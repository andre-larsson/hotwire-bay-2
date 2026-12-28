// The loudness of each sound of the game where it leaves for the speakers: records what reaches the destination
// (a ScriptProcessor on the last node), source by source, and measures it with ffmpeg's EBU R128 filter.
// Songs only go through WebAudio over http, so run it against tools/serve.mjs:
//   node tools/serve.mjs 8137 & node tools/drive.mjs tools/levels.mjs --page http://localhost:8137/
// I: integrated loudness (LUFS), M: the loudest 400 ms, peak: the highest sample (dBFS).
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export default async ({ evaluate, sleep, key }) => {
  const ev = s => evaluate(`(() => { const h = __hb, G = h.G, P = h.P, S = h.S; try { ${s} } catch (e) { return 'ERR ' + e.stack; } })()`);
  await evaluate('document.getElementById("seedIn").value="harbor"; document.getElementById("btnNew").click()');
  await sleep(800);
  await evaluate('askLead = () => {}; if (!document.getElementById("overlay").hidden) document.querySelector("#panel [data-act=introskip], #panel .x").click()');
  await evaluate('__hb.weather(0)');
  const setup = await ev(`G.god = true; S.sound = true; S.music = true; auInit(); auMute(); talkLoad(); navLoad();
    const a = AU.ctx, sp = window.__sp = a.createScriptProcessor(4096, 1, 1), tap = AU.lim || AU.out;
    window.__rec = null; sp.onaudioprocess = e => { if (__rec) __rec.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
    tap.connect(sp); sp.connect(a.destination);
    const v = h.makeVehicle('sedan', P.x, P.y, 0, {}); v.hp = v.maxHp = 1e6; v.owned = true; h.enterVehicle(v); RADIO.on = false;
    return { rate: a.sampleRate, tap: AU.lim ? 'limiter' : 'out', state: a.state }`);
  console.log('setup', JSON.stringify(setup));
  const dir = mkdtempSync(join(tmpdir(), 'hb-lv-')), rows = [];
  const rec = async (name, secs, start, stop) => {
    await ev(`RADIO.on = false; __rec = []; return 1`);
    if (start) await ev(start + '; return 1');
    await sleep(secs * 1000);
    if (stop) await ev(stop + '; return 1');
    const b64 = await ev(`const r = __rec; __rec = null; const n = r.reduce((a, x) => a + x.length, 0), f = new Float32Array(n); let o = 0; for (const x of r) { f.set(x, o); o += x.length; }
      const u = new Uint8Array(f.buffer); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s)`);
    const file = join(dir, rows.length + '.raw');
    writeFileSync(file, Buffer.from(b64, 'base64'));
    const err = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-f', 'f32le', '-ar', String(setup.rate), '-ac', '1', '-i', file, '-af', 'ebur128=peak=sample:framelog=info', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    const I = +(/I:\s+(-?[\d.]+) LUFS/.exec(err.split('Summary:')[1] || '') || [])[1], peak = +(/Peak:\s+(-?[\d.inf]+) dBFS/.exec(err.split('Summary:')[1] || '') || [])[1];
    const M = Math.max(...[...err.matchAll(/ M:\s*(-?[\d.]+)/g)].map(m => +m[1]));
    rows.push({ name, I, M, peak });
    console.log(name.padEnd(26), ('I ' + (isFinite(I) ? I.toFixed(1) : '-')).padEnd(10), ('M ' + M.toFixed(1)).padEnd(10), 'peak ' + (isFinite(peak) ? peak.toFixed(1) : peak));
  };
  // a song and a score, through the door speaker
  const song = await ev(`const t = TRACKS.find(t => t.st === 'country' && !t.bad) || TRACKS[0]; return t.st + '/' + t.id`);
  await rec('song ' + song, 10, `const t = TRACKS.find(x => x.st + '/' + x.id === '${song}'); RADIO.sched[t.st] = { order: [t], i: 0, n: 0, t0: radioNow() - 40, g: 'lv' }; RADIO.slot = ''; P.veh.radio = t.st; RADIO.on = true`, `RADIO.on = false; delete RADIO.sched['${song.split('/')[0]}']`);
  await sleep(500);
  // (a schedule of one piece runs out; dropped afterwards, the station makes a new one)
  await rec('score (synth)', 10, `const t = SCORES.find(p => p.st === 'synth'); RADIO.sched.synth = { order: [t], i: 0, n: 0, t0: radioNow() - 20, g: 'lv' }; RADIO.slot = ''; P.veh.radio = 'synth'; RADIO.on = true`, `RADIO.on = false; delete RADIO.sched.synth`);
  await sleep(500);
  // Bay Talk's voices, played as the show plays them, and the sat-nav through its speaker
  // the clips are scheduled ahead; whatever has not played when the recording ends is stopped (hush), so it does not spill into the next one
  const play = (voice, keys, out) => `talkOut(); const a = AU.ctx; let t = a.currentTime + 0.3; window.__srcs = []; for (const k of ${JSON.stringify(keys)}) { const c = clipOf('${voice}', k, 0); if (!c) continue; const s = a.createBufferSource(); s.buffer = c.buf; s.connect(${out}); s.start(t, c.off, c.dur); __srcs.push(s); t += c.dur + 0.3; }`;
  const hush = `for (const s of window.__srcs || []) try { s.stop(); } catch (e) {} window.__srcs = []`;
  const hostKeys = await ev(`return Object.keys(TALK.packs.host).filter(k => !k.includes('@') && TALK.packs.host[k][0] && TALK.packs.host[k][0][1]).slice(0, 40)`);
  await ev(hostKeys.slice(0, 12).map(k => `clipOf('host', '${k}', 0)`).join(';') + `; ${['arrived', 'now.left', 'far.200.right', 'recalc'].map(k => `clipOf('nav', '${k}', 0)`).join(';')}; return 1`);
  await sleep(1500);
  await rec('Bay Talk (Hal)', 12, play('host', hostKeys.slice(0, 12), 'TALK.out'), hush);
  await rec('sat-nav', 7, play('nav', ['arrived', 'now.left', 'far.200.right', 'recalc'], 'navOut()'), hush);
  await sleep(500);
  // the engine, idling and flat out
  // flat out: held W on the longest highway, through the gears (stepPlayer sets the throttle from the keys every frame)
  await ev(`const e = W.edges.filter(e => e.kind === 'highway').sort((a, b) => b.len - a.len)[0], q = lanePoint(e, true, 80, 0), v = P.veh; v.x = P.x = q.x; v.y = P.y = q.y; v.a = Math.atan2(q.ty, q.tx); v.vx = v.vy = 0; v.eng = 1; v.idleT = 0; G.spawnT = 1e9; G.vehicles = G.vehicles.filter(u => u === v); return 1`);
  await rec('engine idle (sedan)', 4);
  await rec('engine full (sedan)', 4, `IN.k = { KeyW: true }`, `IN.k = {}`);
  await ev(`P.veh.vx = P.veh.vy = P.veh.speed = 0; return 1`);
  await rec('engine start (sedan)', 2.5, `engineStop(P.veh); engineStart(P.veh, false)`);
  // the sound effects, one by one
  for (const n of ['crash', 'shot', 'boom', 'horn', 'alarm', 'cash', 'win', 'splash'])
    await rec('sfx ' + n, 1.6, `G.state = 'play'; sfx('${n}')`);
  // a phone, a contact's tune and the chime of a race, close by, and a voice of each kind (15-voices.js)
  for (const t of ['phone', 'contact', 'race']) await rec('ring, ' + t, 2.6, `ringSound(W.pois.find(p => p.type === '${t}'), 1, { ctx: AU.ctx, fx: AU.fx })`);
  for (const [n, p] of [['contact', 'W.districts[W.starter].pois.contact[0]'], ['fast talker', '(W.districts.find(d => d.key === "commercial") || W.districts[0]).pois.contact[0]'], ['payphone', 'W.pois.find(p => p.type === "phone")'], ['steward', 'W.pois.find(p => p.type === "race")']]) await rec('voice, ' + n, 3.6, `babble(voiceOf(${p}), { ctx: AU.ctx, fx: AU.fx })`);
  await rec('siren, close', 4, `const c = window.__cop = h.makeVehicle('police', P.x + 60, P.y, 0, {}); c.siren = true; c.npc = true; G.vehicles.push(c)`, `__cop.siren = false`);
  await rec('rain, downpour', 4, `__hb.weather(1)`, `__hb.weather(0)`);
  console.log(JSON.stringify(rows));
};
