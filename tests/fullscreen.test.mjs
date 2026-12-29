import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { Device } from '../systems/Device.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { Fullscreen } from '../systems/Fullscreen.js';
import { SettingsPanel } from '../ui/settings/SettingsPanel.js';

const browser = (allows = true) => {
  let changed = null;
  const set = (element) => {
    document.fullscreenElement = element;
    changed?.();
  };
  Object.assign(document, {
    fullscreenEnabled: true,
    fullscreenElement: null,
    addEventListener: (name, listener) => { if (name === 'fullscreenchange') changed = listener; },
    documentElement: { requestFullscreen: async () => { if (!allows) throw new TypeError('denied'); set({}); } },
    exitFullscreen: async () => set(null),
  });
  return { leave: () => set(null) };
};

test('the button switches fullscreen on and off without pausing the game itself', async () => {
  browser();
  let left = 0;
  Fullscreen.watch(() => { left += 1; });
  await Fullscreen.toggle();
  assert.equal(Fullscreen.active, true);
  await Fullscreen.toggle();
  assert.equal(Fullscreen.active, false);
  assert.equal(left, 0);
});

test('leaving fullscreen another way pauses a run once', async () => {
  const page = browser();
  const game = newRun('melee');
  Fullscreen.watch(() => game.currentState.loseFocus());
  await Fullscreen.toggle();
  assert.equal(game.currentState.paused, false);
  page.leave();
  assert.equal(game.currentState.paused, true);
});

const phone = (on) => Object.defineProperty(Device, 'phone', { value: on, configurable: true });
const fresh = (wanted = true) => Object.assign(Fullscreen, { wanted, greeted: false, chosen: false });

test('on a phone the first tap opens fullscreen, and only the first', async () => {
  const page = browser();
  phone(true);
  fresh();
  Fullscreen.watch(() => {});
  await Fullscreen.greet();
  assert.equal(Fullscreen.active, true);
  page.leave();
  await Fullscreen.greet();
  assert.equal(Fullscreen.active, false);
});

test('a phone that turned it off, and a computer, stay as they are', async () => {
  browser();
  phone(true);
  fresh(false);
  await Fullscreen.greet();
  assert.equal(Fullscreen.active, false);
  phone(false);
  fresh();
  await Fullscreen.greet();
  assert.equal(Fullscreen.active, false);
});

test('a refused first tap is tried again with the next one', async () => {
  browser(false);
  phone(true);
  fresh();
  await Fullscreen.greet();
  assert.equal(Fullscreen.active, false);
  browser();
  await Fullscreen.greet();
  assert.equal(Fullscreen.active, true);
});

test('the choice in Settings is saved, and is on without a save', async () => {
  browser();
  localStorage.removeItem(CONFIG.save.settingsKey);
  assert.equal(SaveSystem.loadSettings().fullscreen, true);
  fresh();
  const game = newRun('melee');
  document.fullscreenElement = {};
  new SettingsPanel(game).desk.set('fullscreen', false);
  assert.equal(Fullscreen.wanted, false);
  assert.equal(SaveSystem.loadSettings().fullscreen, false);
  document.fullscreenElement = null;
  fresh();
  game.saveSettings();
  assert.equal(SaveSystem.loadSettings().fullscreen, true);
});

test('a refused request leaves the game as it was', async () => {
  browser(false);
  await Fullscreen.toggle();
  assert.equal(Fullscreen.active, false);
  assert.equal(Fullscreen.chosen, false);
});

test('the switch shows only where fullscreen exists', () => {
  browser();
  const { desk } = new SettingsPanel(newRun('melee'));
  assert.ok(desk.rows('graphics').includes('fullscreen'));
  document.fullscreenEnabled = false;
  assert.ok(!desk.rows('graphics').includes('fullscreen'));
});
