import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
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
