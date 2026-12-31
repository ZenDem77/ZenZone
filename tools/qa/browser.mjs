import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const BROWSERS = { chrome: 'C:/Program Files/Google/Chrome/Application/chrome.exe', edge: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' };
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const openBrowser = async ({ name = 'chrome', folder = path.resolve(import.meta.dirname, '../..'), width = 1280, height = 720, dpr = 1, mobile = false, userAgent = null, page = '/', extra = [] } = {}) => {
  const root = path.resolve(folder);
  const server = createServer((request, response) => {
    const file = path.join(root, decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/\/$/, '/index.html'));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return response.writeHead(file.endsWith('favicon.ico') ? 204 : 404).end();
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    return fs.createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zenzone-qa-'));
  const child = spawn(BROWSERS[name], ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', '--mute-audio', '--enable-precise-memory-info', '--js-flags=--expose-gc', `--window-size=${width},${height}`, ...extra, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((resolve, reject) => {
    let log = '';
    child.stderr.on('data', (chunk) => {
      log += chunk;
      const match = log.match(/ws:\/\/127\.0\.0\.1:(\d+)/);
      if (match) resolve(match[1]);
    });
    child.on('exit', () => reject(new Error(`Browser closed early: ${log}`)));
  });
  const [target] = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter(({ type }) => type === 'page');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
  const pending = new Map();
  const problems = [];
  let nextId = 1;
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') problems.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') problems.push(message.params.args.map(({ value, description }) => value ?? description).join(' '));
    else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') problems.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(nextId, { resolve, reject });
    socket.send(JSON.stringify({ id: nextId++, method, params }));
  });
  for (const domain of ['Runtime', 'Log', 'Page', 'Performance']) await send(`${domain}.enable`);
  if (userAgent) await send('Emulation.setUserAgentOverride', { userAgent });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const size = (w, h, scale = dpr) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile });
  await size(width, height);
  const url = `http://127.0.0.1:${server.address().port}${page}`;
  await send('Page.navigate', { url });
  const evaluate = async (code, ...args) => {
    const expression = typeof code === 'function' ? `(${code})(...${JSON.stringify(args)})` : code;
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  return {
    send, evaluate, size, problems, url, server, name,
    async start() {
      await wait(800);
      await evaluate(async () => {
        const { Game } = await import('/Game.js');
        const { frame } = Game.prototype;
        Game.prototype.frame = function onlyTheTested(time) { if (this === window.game) frame.call(this, time); };
        document.querySelector('canvas').replaceWith(Object.assign(document.createElement('canvas'), { id: 'game' }));
        window.game = new Game(document.querySelector('canvas'));
        window.game.start();
      });
    },
    async key(code, held = 60) {
      const key = code.replace(/^Key/, '').toLowerCase();
      await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
      await wait(held);
      await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
    },
    async mouse(type, x, y, button = 'left') {
      await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : button, clickCount: 1 });
    },
    async click(x, y, button = 'left') {
      await this.mouse('mouseMoved', x, y);
      await wait(40);
      await this.mouse('mousePressed', x, y, button);
      await wait(50);
      await this.mouse('mouseReleased', x, y, button);
    },
    touch: (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points }),
    async shot(file) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
    },
    async metrics() {
      await evaluate('window.gc?.(); window.gc?.();');
      const { metrics } = await send('Performance.getMetrics');
      return Object.fromEntries(metrics.map(({ name: label, value }) => [label, value]));
    },
    async close() {
      child.removeAllListeners('exit');
      const closed = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await Promise.race([closed, wait(3000)]);
      server.closeAllConnections();
      server.close();
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    },
  };
};
