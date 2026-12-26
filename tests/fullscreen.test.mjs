import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { Fullscreen } from '../systems/Fullscreen.js';
import { ComfortControl } from '../ui/ComfortControl.js';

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

test('the button shows only where fullscreen exists, and never overlaps another', () => {
  browser();
  const { buttons, fullscreenButton } = new ComfortControl(CONFIG.canvas.width / 2, 100);
  assert.ok(fullscreenButton);
  buttons.forEach((one, index) => buttons.slice(index + 1).forEach((other) => {
    assert.ok(one.x + one.width <= other.x || other.x + other.width <= one.x || one.y + one.height <= other.y || other.y + other.height <= one.y);
  }));
  document.fullscreenEnabled = false;
  const plain = new ComfortControl(CONFIG.canvas.width / 2, 100);
  assert.ok(plain.fullscreenButton === null);
  assert.equal(plain.companionButton.width, plain.sceneButton.width);
});
