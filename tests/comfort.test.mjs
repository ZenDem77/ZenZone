import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { SETTINGS_TABS } from '../data/settingsMenu.js';
import { TouchMode } from '../systems/TouchMode.js';
import { Comfort } from '../systems/Comfort.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { Smoothness } from '../systems/Smoothness.js';
import { change, pauseSettings } from './helpers/settings.mjs';

const offsets = (game) => {
  const { camera } = game.currentState;
  let largest = 0;
  for (let i = 0; i < 10; i++) {
    camera.shake({ magnitude: 10, duration: 1 });
    camera.kick({ x: 1, y: 0 }, { distance: 8, returnTime: 1 });
    camera.updateFeel(1 / 60);
    largest = Math.max(largest, Math.abs(camera.shakeOffset.x), Math.abs(camera.shakeOffset.y));
  }
  return largest;
};

test('the settings in the pause menu change shake and flashes, and both are saved', () => {
  const game = newRun();
  const state = game.currentState;
  const panel = pauseSettings(game);
  change(game, panel, 'shake', 0.5);
  change(game, panel, 'flashes');
  assert.equal(state.paused, true);
  assert.deepEqual(Comfort.settings, { shake: 0.5, reduceFlashes: true, hideCompanion: false, strongLanguage: true });
  const saved = SaveSystem.loadSettings();
  assert.deepEqual(saved, { ...game.audio.settings, shake: 0.5, reduceFlashes: true, hideCompanion: false, strongLanguage: true, flatScenes: false, fullscreen: true, scenesTold: false, graphics: 'auto', graphicsAdvice: 0, frameRate: 'auto', frameRateAdvice: 60, frameReadout: false });
  change(game, panel, 'shake', 1);
  assert.equal(Comfort.shake, 1);
  press(game, 'Escape');
  game.update();
  assert.equal(panel.active, false);
  assert.equal(state.paused, true);
  press(game, 'Escape');
  game.update();
  assert.equal(state.paused, false);
});

test('only a class that talks has the language switch, and it is saved', () => {
  for (const [classId, talks] of [['katana', false], ['scythe', true]]) {
    const game = newRun(classId);
    const panel = pauseSettings(game);
    assert.equal(panel.desk.rows('game').includes('language'), talks);
    if (!talks) continue;
    change(game, panel, 'language');
    assert.equal(SaveSystem.loadSettings().strongLanguage, false);
    change(game, panel, 'language');
    assert.equal(Comfort.strongLanguage, true);
  }
});

test('shake off keeps the camera still, and full shake still moves it', () => {
  const game = newRun();
  assert.ok(offsets(game) > 3);
  Comfort.apply({ shake: 0, reduceFlashes: false });
  assert.equal(offsets(game), 0);
});

test('reduced flashes dims them without removing them', () => {
  newRun();
  assert.equal(Comfort.flash(0.5), 0.5);
  Comfort.toggleFlashes();
  assert.equal(Comfort.flash(0.5), 0.5 * CONFIG.comfort.reducedFlash);
});

test('old and broken settings load with safe comfort values', () => {
  newRun();
  const load = (data) => { storage.set(CONFIG.save.settingsKey, JSON.stringify(data)); return SaveSystem.loadSettings(); };
  assert.deepEqual(load({ volume: 0.4, muted: true }), { volume: 0.4, muted: true, musicVolume: CONFIG.audio.defaultMusic, shake: 1, reduceFlashes: false, hideCompanion: false, strongLanguage: true, flatScenes: false, fullscreen: true, scenesTold: false, graphics: 'auto', graphicsAdvice: 0, frameRate: 'auto', frameRateAdvice: 60, frameReadout: false });
  assert.deepEqual(load({ volume: 'x', shake: 0.25, reduceFlashes: true }), { volume: CONFIG.audio.defaultVolume, muted: false, musicVolume: CONFIG.audio.defaultMusic, shake: 0.25, reduceFlashes: true, hideCompanion: false, strongLanguage: true, flatScenes: false, fullscreen: true, scenesTold: false, graphics: 'auto', graphicsAdvice: 0, frameRate: 'auto', frameRateAdvice: 60, frameReadout: false });
  assert.equal(load({ volume: 0.4, muted: false, shake: 7 }).shake, 1);
});

test('the death and boss scenes still play with every comfort setting on', () => {
  const game = newRun();
  Comfort.apply({ shake: 0, reduceFlashes: true });
  game.changeState('BossRoom', { player: game.run.player });
  for (let i = 0; i < (CONFIG.bossIntro.duration + 6) * 60 && game.currentState.intro.playing; i++) { game.update(); game.render(); }
  assert.equal(game.currentState.intro.playing, false);
  game.currentState.player.hp = 0;
  run(game, 0.5);
  game.render();
  run(game, 4);
  assert.equal(game.currentStateName, 'End');
});

test('the graphics choice is saved, applies at once and broken values fall back to Auto', () => {
  const game = newRun();
  const panel = pauseSettings(game);
  change(game, panel, 'quality', 'low');
  assert.equal(Smoothness.level, 2);
  assert.equal(game.canvas.width, 960);
  assert.equal(SaveSystem.loadSettings().graphics, 'low');
  for (let frame = 0; frame < 900; frame++) Smoothness.watch(1 / 60);
  assert.equal(Smoothness.level, 2);
  change(game, panel, 'quality', 'high');
  for (let frame = 0; frame < 900; frame++) Smoothness.watch(1 / 20);
  assert.equal(Smoothness.level, 0);
  assert.equal(game.canvas.width, 1280);
  change(game, panel, 'quality', 'auto');
  assert.equal(SaveSystem.loadSettings().graphics, 'auto');
  storage.set(CONFIG.save.settingsKey, JSON.stringify({ volume: 1, muted: false, graphics: 'ultra', graphicsAdvice: 9 }));
  assert.equal(SaveSystem.loadSettings().graphics, 'auto');
  assert.equal(SaveSystem.loadSettings().graphicsAdvice, 0);
});

test('Auto remembers what suited the device', () => {
  Smoothness.apply({ graphics: 'auto', graphicsAdvice: 1 });
  assert.equal(Smoothness.level, 1);
  assert.deepEqual(Smoothness.settings, { graphics: 'auto', graphicsAdvice: 1 });
  Smoothness.reset();
});

test('every settings row stays inside the panel, on a computer and on a phone', () => {
  const game = newRun('scythe');
  document.fullscreenEnabled = true;
  try {
    for (const touch of [false, true]) {
      TouchMode.on = touch;
      const panel = pauseSettings(game);
      for (const { id } of SETTINGS_TABS) {
        panel.tab = id;
        game.render();
        const last = panel.rowRect(panel.rows.length - 1);
        const { y, height } = panel.panel;
        assert.ok(last.y + last.height <= y + height - 16, `${id} ${touch}`);
        assert.ok(panel.closeButton.y + panel.closeButton.height <= panel.rowRect(0).y, `${id} ${touch}`);
      }
      panel.close();
    }
  } finally {
    TouchMode.on = false;
    delete document.fullscreenEnabled;
  }
});
