// Takes the screenshots: opens each staged moment in its own Chrome tab and saves the frame the game draws.
// usage: node tools/shoot.mjs <outdir> <moment>:<seed>[:<file>] ...      (serve.ts must be running)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [out, ...items] = process.argv.slice(2);
const port = 9400 + (process.pid % 500);
mkdirSync(out, { recursive: true });
const binary = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chrome = spawn(binary, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cq-'))}`, 'about:blank'], { stdio: 'ignore' });
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const api = (path, method = 'GET') => fetch(`http://127.0.0.1:${port}${path}`, { method }).then((r) => r.json());
for (let i = 0; i < 40; i++) {
  if (await api('/json/version').catch(() => null)) break;
  await pause(250);
}

async function capture(item) {
  const [moment, seed, file = `${moment}-${seed}`] = item.split(':');
  const tab = await api('/json/new?about:blank', 'PUT');
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));
  let id = 0;
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message.result);
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    waiting.set(++id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://localhost:8123/?shot=${moment}&seed=${seed}` });
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    const { result } = await send('Runtime.evaluate', { expression: 'document.title' });
    if (result?.value === 'staged') break;
    await pause(200);
  }
  await pause(300);
  let quality = 92;
  let image;
  do {
    image = Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality })).data, 'base64');
    quality -= 4;
  } while (image.length > 255000);
  writeFileSync(join(out, `${file}.jpg`), image);
  console.log(file, image.length, 'bytes');
}

await Promise.all(items.map(capture));
chrome.kill();
process.exit(0);
