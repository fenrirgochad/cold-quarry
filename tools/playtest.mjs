// Plays the game in a real Chrome with real mouse and key events, and reports what happened.
// usage: node tools/playtest.mjs <port> <outdir> <stones>      (serve.ts must be running)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [port = '9333', out = 'out/play', stones = '3'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const binary = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chrome = spawn(binary, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cq-'))}`, '--window-size=1296,900', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let page; for (let i = 0; i < 40 && !page; i++) { await pause(250); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
const socket = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (socket.onopen = r));
let id = 0; const waiting = new Map(); const errors = [];
socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { waiting.get(m.id)?.(m.result); waiting.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); else if (m.method === 'Network.requestWillBeSent' && !/^(http:\/\/localhost|data:)/.test(m.params.request.url)) errors.push(`network: ${m.params.request.url}`); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); socket.send(JSON.stringify({ id, method, params })); });
const read = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1, ...extra });
const key = (type, code, k) => send('Input.dispatchKeyEvent', { type, code, key: k });
const snap = async (name) => { for (let i = 0; i < 5; i++) { const shot = await send('Page.captureScreenshot', { format: 'png' }); if (shot?.data) return writeFileSync(join(out, `${name}.png`), Buffer.from(shot.data, 'base64')); await pause(100); } errors.push(`no picture for ${name}`); };
const until = async (expression, limit = 20000) => { const t = Date.now(); while (Date.now() - t < limit) { if (await read(expression)) return true; await pause(8); } errors.push(`timed out waiting for ${expression}`); return false; };
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://localhost:8123/' }); await pause(900);
await snap('0-title');
await mouse('mousePressed', 360, 606); await mouse('mouseReleased', 360, 606);
const log = [];
for (let n = 0; n < +stones; n++) {
  await key('keyDown', 'KeyF', 'f');
  if (!(await until("coldQuarry.match?.phase === 'aim'", 25000))) break;
  await key('keyUp', 'KeyF', 'f');
  await mouse('mouseMoved', 700, 392 - 118 + n * 22); await pause(120);
  if (n === 1) await key('keyDown', 'Digit3', '3'), await key('keyUp', 'Digit3', '3');
  if (n === 0) await mouse('mouseWheel', 700, 300, { deltaX: 0, deltaY: 100 });
  await pause(120); await snap(`${n + 1}a-aim`);
  const called = await read('coldQuarry.match.aim.weight');
  await mouse('mousePressed', 700, 392 - 118 + n * 22);
  await until(`coldQuarry.match.charge >= ${called - 0.012}`, 4000);
  await mouse('mouseReleased', 700, 392 - 118 + n * 22); await pause(200);
  await snap(`${n + 1}b-throw`);
  const thrown = await read('({w: coldQuarry.match.shot?.weight, rock: coldQuarry.match.shot?.rock, phase: coldQuarry.match.phase})');
  await until("coldQuarry.match.stone?.x > 24 || coldQuarry.match.phase !== 'slide'");
  await mouse('mousePressed', 640, 300); await pause(1100); await snap(`${n + 1}c-sweep`);
  const during = await read('({sweeping: !!coldQuarry.match.sweep, stamina: +coldQuarry.match.stamina.toFixed(2)})'); await mouse('mouseReleased', 640, 300);
  await until("coldQuarry.match.phase !== 'slide'"); await pause(150);
  log.push({ called: +called.toFixed(3), ...thrown, ...during, stones: await read('coldQuarry.match.stones.map(s=>[s.team,+s.x.toFixed(1),+s.y.toFixed(1),s.out])') });
}
const fps = await read('new Promise(r=>{let n=0;const t=performance.now();const k=()=>{n++;performance.now()-t>1000?r(n):requestAnimationFrame(k)};k()})');
await key('keyDown', 'Escape', 'Escape'); await key('keyUp', 'Escape', 'Escape'); await pause(200); const paused = await read('coldQuarry.screen'); await snap('9-pause');
console.log(JSON.stringify({ fps, paused, errors, log }, null, 1));
await send('Browser.close').catch(() => {}); chrome.kill(); process.exit(0);
