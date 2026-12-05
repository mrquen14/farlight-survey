// Renders the screenshot scenes listed in shots.json with headless Microsoft Edge over the DevTools
// protocol (Node 22: global fetch and WebSocket, nothing installed), and checks the real game page for
// console errors. Usage: node tools/shoot.mjs [--only name] [--check] [--out dir] [--query "?shot=..."]
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const EDGE = option('--browser', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
const WIDTH = 1280;
const HEIGHT = 720;
const MAX_BYTES = 250 * 1024;
const HTTP_PORT = 8765;
const CDP_PORT = 9333;
const outDir = option('--out', join(root, 'screenshots'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, ms, what) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {
      // not yet
    }
    await sleep(150);
  }
  throw new Error(`timed out waiting for ${what}`);
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (msg) => {
    const data = JSON.parse(msg.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
    } else if (data.method) listeners.forEach((l) => l(data));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    id += 1;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  return new Promise((resolve) => ws.addEventListener('open', () => resolve({ send, on: (l) => listeners.push(l), close: () => ws.close() })));
}

async function main() {
  const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(HTTP_PORT)], { stdio: 'ignore' });
  const profile = mkdtempSync(join(tmpdir(), 'farlight-edge-'));
  const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--mute-audio', `--window-size=${WIDTH},${HEIGHT}`, 'about:blank'], { stdio: 'ignore' });
  try {
    await waitFor(() => fetch(`http://127.0.0.1:${HTTP_PORT}/`).then((r) => r.ok), 10000, 'the static server');
    const pages = await waitFor(() => fetch(`http://127.0.0.1:${CDP_PORT}/json`).then((r) => r.json()).then((list) => list.filter((t) => t.type === 'page')).then((l) => (l.length ? l : null)), 15000, 'Edge');
    const cdp = await connect(pages[0].webSocketDebuggerUrl);
    const problems = [];
    cdp.on((e) => {
      if (e.method === 'Runtime.exceptionThrown') problems.push(`exception: ${e.params.exceptionDetails.exception?.description ?? e.params.exceptionDetails.text}`);
      if (e.method === 'Runtime.consoleAPICalled' && (e.params.type === 'error' || e.params.type === 'warning')) problems.push(`console.${e.params.type}: ${e.params.args.map((a) => a.value ?? a.description).join(' ')}`);
      if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') problems.push(`log: ${e.params.entry.text} ${e.params.entry.url ?? ''}`);
    });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
    const base = `http://127.0.0.1:${HTTP_PORT}/index.html`;

    if (flag('--check')) {
      // The real game: load it, launch with Enter, fly and scan for a few seconds, pause, and report errors.
      await cdp.send('Page.navigate', { url: base });
      await sleep(1500);
      const key = async (code, key, ms = 80) => {
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : code === 'Enter' ? 13 : code === 'Space' ? 32 : 0 });
        await sleep(ms);
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
      };
      await key('Enter', 'Enter');
      await sleep(500);
      await key('KeyW', 'w', 1500);
      await key('KeyD', 'd', 400);
      await key('KeyS', 's', 1500);
      await key('Space', ' ');
      await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 900, y: 200, button: 'left', clickCount: 1 });
      await sleep(800);
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 900, y: 200, button: 'left', clickCount: 1 });
      await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 200, button: 'right', clickCount: 1 });
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 200, button: 'right', clickCount: 1 });
      await key('KeyM', 'm');
      await sleep(600);
      await key('KeyM', 'm');
      await key('KeyP', 'p');
      await sleep(600);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'check-live.jpg'), Buffer.from(shot.data, 'base64'));
      console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'live page: no console errors or exceptions');
    } else {
      let list = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
      if (option('--query')) list = [{ name: option('--name', 'probe.jpg'), query: option('--query') }];
      if (option('--only')) list = list.filter((s) => s.name.startsWith(option('--only')));
      mkdirSync(outDir, { recursive: true });
      for (const shot of list) {
        await cdp.send('Page.navigate', { url: base + shot.query });
        await waitFor(() => cdp.send('Runtime.evaluate', { expression: 'document.body && document.body.dataset.shotReady === "true"', returnByValue: true }).then((r) => r.result.value), 60000, shot.name);
        await sleep(250);
        let quality = 90;
        let bytes;
        for (;;) {
          const img = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 } });
          bytes = Buffer.from(img.data, 'base64');
          if (bytes.length <= MAX_BYTES || quality <= 40) break;
          quality -= 5;
        }
        writeFileSync(join(outDir, shot.name), bytes);
        console.log(`${shot.name}  ${WIDTH}x${HEIGHT}  q${quality}  ${bytes.length} bytes`);
      }
      if (problems.length) console.log(`PROBLEMS:\n${problems.join('\n')}`);
    }
    cdp.close();
  } finally {
    edge.kill();
    server.kill();
    await sleep(500);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      // Edge may still hold the profile for a moment; the OS temp cleaner takes it.
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
