import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { newRun } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { AppUpdates } from '../systems/AppUpdates.js';

const root = path.resolve(import.meta.dirname, '..');

test('a release holds the game, and every stored file matches its hash', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'zenzone-release-'));
  try {
    execFileSync(process.execPath, [path.join(root, 'tools/release.mjs'), out]);
    const worker = fs.readFileSync(path.join(out, 'sw.js'), 'utf8');
    const files = JSON.parse(worker.match(/^const FILES = (.*);$/m)[1]);
    for (const needed of ['index.html', 'main.js', 'Game.js', 'app.webmanifest', 'assets/icons/icon-180.png']) assert.ok(files[needed], needed);
    for (const [file, hash] of Object.entries(files)) {
      assert.equal(createHash('sha256').update(fs.readFileSync(path.join(out, file))).digest('hex').slice(0, 16), hash, file);
    }
    for (const hidden of ['docs', 'tests', 'tools', 'CLAUDE.md']) assert.ok(!fs.existsSync(path.join(out, hidden)), hidden);
    const release = worker.match(/^const RELEASE = '(\w+)';$/m)[1];
    assert.ok(fs.readFileSync(path.join(out, 'index.html'), 'utf8').includes(`<meta name="release" content="${release}">`));
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('the offline copy hands over whole files, so a thousand of them can be asked for at once', async () => {
  const stored = new Response('export const here = true;', { headers: { 'content-type': 'text/javascript' } });
  const listeners = {};
  const scope = 'http://game.test/';
  const cache = { match: async (url) => (url === `${scope}Game.js` ? stored : undefined) };
  const fetched = [];
  const world = { registration: { scope }, addEventListener: (name, listener) => { listeners[name] = listener; } };
  const source = fs.readFileSync(path.join(root, 'tools/release/worker.js'), 'utf8').replace('__FILES__', '{}');
  vm.runInNewContext(source, { self: world, caches: { open: async () => cache }, fetch: async ({ url }) => { fetched.push(url); return 'from the internet'; }, Response, URL });
  const ask = (file) => new Promise((resolve) => { listeners.fetch({ request: { method: 'GET', mode: 'cors', url: `${scope}${file}` }, respondWith: resolve }); });
  const answer = await ask('Game.js');
  assert.notEqual(answer, stored);
  assert.equal(stored.bodyUsed, true);
  assert.equal(answer.headers.get('content-type'), 'text/javascript');
  assert.equal(await answer.text(), 'export const here = true;');
  assert.equal(await ask('new.js'), 'from the internet');
  assert.deepEqual(fetched, [`${scope}new.js`]);
});

const tapOn = (game, button) => {
  const { x, y, width, height } = game.updateNotice.big.toScreen(button);
  Object.assign(game.input.mouse, { x: x + width / 2, y: y + height / 2 });
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  game.update();
};

test('an update waits for the main menu and for the player', () => {
  const game = newRun('melee');
  const updates = new AppUpdates(game);
  const sent = [];
  updates.registration = { waiting: { postMessage: (message) => sent.push(message) } };
  updates.apply();
  assert.deepEqual(sent, []);
  game.run = null;
  game.changeState('Menu');
  game.currentState.settingsPanel.open();
  updates.apply();
  assert.deepEqual(sent, []);
  game.currentState.settingsPanel.active = false;
  updates.apply();
  assert.equal(game.updateNotice.active, true);
  assert.deepEqual(sent, []);
  tapOn(game, game.updateNotice.firstButton);
  updates.apply();
  assert.equal(game.updateNotice.active, true);
  assert.deepEqual(game.updateNotice.choices, []);
  assert.deepEqual(sent, ['switch']);
});

test('the update window cannot be passed: the menu behind it does nothing and it comes back', () => {
  const game = newRun('melee');
  game.run = null;
  game.changeState('Menu');
  const updates = new AppUpdates(game);
  updates.registration = { waiting: { postMessage: () => {} } };
  updates.apply();
  game.render();
  assert.deepEqual(game.updateNotice.choices, ['now']);
  const { button } = game.currentState.entry('newGame');
  Object.assign(game.input.mouse, { x: button.x + 5, y: button.y + 5 });
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  game.update();
  assert.equal(game.currentStateName, 'Menu');
  assert.equal(game.updateNotice.active, true);
  game.updateNotice.close();
  updates.apply();
  assert.equal(game.updateNotice.active, true);
});

test('the menu waits while an update downloads, but not when it fails or takes too long', (t) => {
  const game = newRun('melee');
  game.run = null;
  game.changeState('Menu');
  const before = Object.getOwnPropertyDescriptor(globalThis.navigator, 'serviceWorker');
  Object.defineProperty(globalThis.navigator, 'serviceWorker', { configurable: true, value: { controller: {} } });
  t.after(() => (before ? Object.defineProperty(globalThis.navigator, 'serviceWorker', before) : delete globalThis.navigator.serviceWorker));
  const updates = new AppUpdates(game);
  updates.registration = { installing: {} };
  updates.apply();
  assert.equal(game.updateNotice.active, true);
  assert.deepEqual(game.updateNotice.choices, []);
  game.render();
  updates.registration = {};
  updates.apply();
  assert.equal(game.updateNotice.active, false);
  updates.registration = { installing: {} };
  for (let passed = 0; passed <= CONFIG.updates.holdFor + 1; passed += CONFIG.updates.applyEvery) updates.apply();
  assert.equal(game.updateNotice.active, false);
});

test('during a run a short message says once that an update is ready', () => {
  const game = newRun('melee');
  const updates = new AppUpdates(game);
  updates.registration = { waiting: { postMessage: () => {} } };
  updates.apply();
  const { banner } = game.updateNotice;
  assert.match(banner.text, /main menu/);
  game.render();
  banner.clear();
  updates.apply();
  assert.equal(banner.text, null);
  assert.equal(game.updateNotice.active, false);
});
