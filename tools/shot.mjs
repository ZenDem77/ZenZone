import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const options = process.argv.slice(2);
const phone = options.find((option) => option.startsWith('--phone='))?.slice(8).split('x').map(Number) ?? null;
const [scenarioFile, outDir = path.join(os.tmpdir(), 'zenzone-shots')] = options.filter((option) => !option.startsWith('--'));
const [viewWidth, viewHeight] = phone ?? [1280, 720];
if (!scenarioFile) {
  console.log('Usage: node tools/shot.mjs <scenario.mjs> [output folder] [--phone=WIDTHxHEIGHTxNOTCH]');
  process.exit(1);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const BROWSERS = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].filter(Boolean);

const server = createServer((request, response) => {
  const name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (name === '/') {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src="main\.js"[^>]*><\/script>/, '');
    response.writeHead(200, { 'content-type': TYPES['.html'] }).end(html);
    return;
  }
  const file = path.join(root, name);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    response.writeHead(name === '/favicon.ico' ? 204 : 404).end();
    return;
  }
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

const browserPath = BROWSERS.find((candidate) => fs.existsSync(candidate));
if (!browserPath) throw new Error('No browser found. Set BROWSER_PATH.');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zenzone-profile-'));
const browser = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--window-size=1280,720', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const problems = [];

try {
  const port = await new Promise((resolve, reject) => {
    let log = '';
    browser.stderr.on('data', (chunk) => {
      log += chunk;
      const match = log.match(/ws:\/\/127\.0\.0\.1:(\d+)/);
      if (match) resolve(match[1]);
    });
    browser.on('exit', () => reject(new Error(`Browser closed early: ${log}`)));
  });
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
  const pending = new Map();
  let nextId = 1;
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') {
      problems.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    } else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      problems.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(nextId, { resolve, reject });
    socket.send(JSON.stringify({ id: nextId++, method, params }));
  });
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: viewWidth, height: viewHeight, deviceScaleFactor: 1, mobile: false });

  const evaluate = async (code, ...args) => {
    const source = typeof code === 'function' ? `(${code})(...${JSON.stringify(args)})` : code;
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: source, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const page = {
    wait,
    evaluate,
    async open() {
      await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
      await wait(500);
      await evaluate(async (screen) => {
        if (screen) {
          const { ScreenFit } = await import('/systems/ScreenFit.js');
          const { TouchMode } = await import('/systems/TouchMode.js');
          const { PhoneSizes } = await import('/systems/PhoneSizes.js');
          ScreenFit.use({ long: screen[0], short: screen[1], notch: screen[2] });
          TouchMode.on = true;
          PhoneSizes.use();
        }
        const { Game } = await import('/Game.js');
        const canvas = document.querySelector('canvas');
        window.game = new Game(canvas);
        window.game.loading.instant = true;
        window.game.start();
        window.game.running = false;
        window.step = (seconds) => {
          for (let i = 0; i < Math.round(seconds * 60); i++) window.game.update();
          window.game.render();
        };
      }, phone);
    },
    async crashGraphics() {
      const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      const link = new WebSocket(webSocketDebuggerUrl);
      await new Promise((resolve) => link.addEventListener('open', resolve, { once: true }));
      link.send(JSON.stringify({ id: 1, method: 'Browser.crashGpuProcess' }));
      await wait(3000);
      link.close();
    },
    async shot(name) {
      fs.mkdirSync(outDir, { recursive: true });
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(outDir, `${name}.png`);
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(file);
    },
  };
  const { default: scenario } = await import(`file://${path.resolve(scenarioFile).replaceAll('\\', '/')}`);
  await scenario(page);
} finally {
  browser.removeAllListeners('exit');
  const closed = new Promise((resolve) => browser.once('exit', resolve));
  browser.kill();
  await Promise.race([closed, wait(3000)]);
  server.close();
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

if (problems.length > 0) {
  console.log(`Browser problems:\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('No browser errors.');
}
process.exit();
