// Frame-sequence driver for the warships video build.
// One Chrome session, page loaded ONCE (textures/PMREM built once), then
// window.__renderFrame(n) is stepped per frame and captured via CDP.
// The scene is a pure function of t, so any [start,end) range is safe
// (chunked rendering, resumable). No external deps (Node >= 21).
// Usage: CHROME_PATH=/path/to/chrome-headless-shell node frames.mjs <start> <end> <outdir>
import {spawn} from 'node:child_process';
import {writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, extname, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const START = parseInt(process.argv[2] || '0', 10);
const END = parseInt(process.argv[3] || '90', 10);
const OUTDIR = process.argv[4] || 'frames_out';
const CHROME = process.env.CHROME_PATH;
if (!CHROME) { console.error('need CHROME_PATH env'); process.exit(64); }
mkdirSync(OUTDIR, {recursive: true });
const ROOT = dirname(fileURLToPath(import.meta.url));

// tiny static server for the project dir (module importmap needs http or file+flags; http is proven)
const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png'};
const server = createServer(async (req, res) => {
  try {
    const p = join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    const data = await readFile(p);
    res.writeHead(200, {'content-type': MIME[extname(p)] || 'application/octet-stream'});
    res.end(data);
  } catch { res.writeHead(404); res.end('nf'); }
});
await new Promise(r => server.listen(8079, '127.0.0.1', r));

const PORT = 9356;
const profile = join(tmpdir(), 'warships-video-profile');
mkdirSync(profile, {recursive: true});
const chrome = spawn(CHROME, [
  '--no-sandbox', '--allow-file-access-from-files',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--window-size=1080,1920', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  'about:blank',
], {stdio: 'ignore'});

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitVersion() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return await r.json(); } catch {}
    await sleep(500);
  }
  throw new Error('chrome did not start');
}
const version = await waitVersion();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let nextId = 1;
const pending = new Map();
const logs = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const {res, rej} = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
};
function send(method, params = {}, sessionId) {
  const id = nextId++;
  return new Promise((res, rej) => { pending.set(id, {res, rej}); ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})})); });
}

const {targetId} = await send('Target.createTarget', {url: 'http://127.0.0.1:8079/video.html'});
const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);

let ready = false;
for (let i = 0; i < 360; i++) {
  try {
    const r = await send('Runtime.evaluate', {expression: 'window.__READY === true', returnByValue: true}, sessionId);
    if (r.result.value === true) { ready = true; break; }
  } catch {}
  await sleep(500);
}
console.log('READY:', ready);
if (!ready) { console.log('PAGE LOGS:\n' + logs.join('\n')); chrome.kill(); server.close(); process.exit(2); }

const t0 = Date.now();
let done = 0, skipped = 0;
for (let n = START; n < END; n++) {
  const out = join(OUTDIR, 'f' + String(n).padStart(5, '0') + '.png');
  if (existsSync(out)) { skipped++; continue; }
  const r = await send('Runtime.evaluate', {expression: `window.__renderFrame(${n})`, returnByValue: true, awaitPromise: true}, sessionId);
  if (r.exceptionDetails) { console.log('RENDER FAIL frame', n, JSON.stringify(r.exceptionDetails).slice(0, 400)); chrome.kill(); server.close(); process.exit(3); }
  const shot = await send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: false}, sessionId);
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  done++;
  if (done % 25 === 0 || n === END - 1) {
    const el = (Date.now() - t0) / 1000;
    console.log(`frame ${n} done=${done} skipped=${skipped} elapsed=${el.toFixed(1)}s rate=${(el / Math.max(1, done)).toFixed(2)}s/f`);
  }
}
console.log('PAGE LOGS:\n' + logs.join('\n'));
console.log(`FRAMES DONE start=${START} end=${END} wrote=${done} skipped=${skipped} total=${((Date.now() - t0) / 1000).toFixed(1)}s`);
chrome.kill(); server.close();
process.exit(0);
