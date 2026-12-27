import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchControls } from '../systems/TouchControls.js';
import { TouchMode } from '../systems/TouchMode.js';
import { ClearSpot } from '../ui/ClearSpot.js';
import { InstallPage } from '../ui/InstallPage.js';
import { SkillCluster } from '../ui/SkillCluster.js';

const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/143.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) Version/18.5 Mobile/15E148 Safari/604.1';
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0 Safari/537.36';
const real = { navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'), document: globalThis.document, matchMedia: window.matchMedia };

const visit = (userAgent, { mode = 'browser', standalone, released = true } = {}) => {
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent, standalone }, configurable: true });
  globalThis.document = { ...real.document, querySelector: () => (released ? {} : null) };
  window.matchMedia = (query) => ({ matches: query.includes(`: ${mode})`) });
};

afterEach(() => {
  Object.defineProperty(globalThis, 'navigator', real.navigator);
  globalThis.document = real.document;
  window.matchMedia = real.matchMedia;
  TouchMode.on = false;
  ScreenFit.reset();
});

test('a phone browser gets the download page, and the installed app gets the game', () => {
  for (const phone of [ANDROID, IPHONE]) {
    visit(phone);
    assert.equal(InstallPage.needed, true);
    for (const mode of ['fullscreen', 'standalone']) {
      visit(phone, { mode });
      assert.equal(InstallPage.needed, false, mode);
    }
  }
  visit(IPHONE, { standalone: true });
  assert.equal(InstallPage.needed, false);
});

test('computers and Live Server never get the download page', () => {
  visit(PC);
  assert.equal(InstallPage.needed, false);
  visit(ANDROID, { released: false });
  assert.equal(InstallPage.needed, false);
});

test('every phone starts on the page that works for it', () => {
  const first = (agent) => {
    visit(agent);
    return InstallPage.firstStep();
  };
  assert.equal(first(ANDROID), 'ready');
  assert.equal(first(IPHONE), 'iphone');
  assert.equal(first(`${ANDROID} [FB_IAB/FB4A;FBAV/500]`), 'chrome');
  assert.equal(first(`${IPHONE} [FBAN/MessengerForiOS]`), 'safari');
});

test('Download opens the install window and follows the answer', async () => {
  visit(ANDROID);
  for (const [outcome, step] of [['accepted', 'adding'], ['dismissed', 'ready']]) {
    const page = new InstallPage(null);
    page.show = (next) => { page.step = next; };
    let opened = 0;
    page.receive({ prompt: () => { opened++; }, userChoice: Promise.resolve({ outcome }) });
    await page.press();
    assert.equal(opened, 1);
    assert.equal(page.step, step);
  }
});

test('the picture fits the shape of the phone, within limits', () => {
  const wide = (long, short) => {
    ScreenFit.use({ long, short });
    return CONFIG.canvas.width;
  };
  assert.equal(wide(780, 360), 1560);
  assert.equal(wide(640, 360), 1280);
  assert.equal(wide(1024, 768), 1280);
  assert.equal(wide(1000, 360), CONFIG.canvas.widest);
});

test('only the installed app on a phone changes the picture', () => {
  window.screen = { width: 360, height: 780 };
  visit(PC, { mode: 'standalone' });
  ScreenFit.apply();
  assert.equal(CONFIG.canvas.width, 1280);
  visit(ANDROID);
  ScreenFit.apply();
  assert.equal(CONFIG.canvas.width, 1280);
});

test('buttons keep clear of the notch and the game plays at full width', () => {
  TouchMode.on = true;
  const before = SkillCluster.place('dash');
  ScreenFit.use({ long: 780, short: 360, notch: 40 });
  assert.equal(ScreenFit.edge, 80);
  assert.equal(SkillCluster.place('dash').x, before.x + ScreenFit.extra - 80);
  assert.equal(TouchControls.rest.x, TOUCH.stick.rest.x + 80);
  const game = newRun('melee');
  const state = game.currentState;
  assert.equal(state.camera.viewWidth, 1560);
  state.touchButtons();
  assert.ok(state.helpButton.x + state.helpButton.width <= 1480);
  const view = { viewX: 0, viewY: 0 };
  assert.equal(ClearSpot.covered({ x: 780, y: 30 }, { width: 10, height: 10 }, view), true);
  assert.equal(ClearSpot.covered({ x: 1450, y: 600 }, { width: 10, height: 10 }, view), true);
  run(game, 0.2);
  game.render();
});
