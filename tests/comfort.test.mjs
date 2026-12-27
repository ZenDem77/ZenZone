import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';
import { SaveSystem } from '../systems/SaveSystem.js';

const click = (game, button) => {
  game.input.mouse.x = button.x + button.width / 2;
  game.input.mouse.y = button.y + button.height / 2;
  press(game, 'Mouse0');
  game.update();
  game.input.mouse.buttons.clear();
};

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

test('the pause menu changes shake and flashes, and both are saved', () => {
  const game = newRun();
  const state = game.currentState;
  state.pause();
  const { shakeButton, flashButton } = state.pauseMenu.comfortControl;
  click(game, shakeButton);
  click(game, shakeButton);
  click(game, flashButton);
  assert.equal(state.paused, true);
  assert.deepEqual(Comfort.settings, { shake: 0.5, reduceFlashes: true, hideCompanion: false, strongLanguage: true });
  const saved = SaveSystem.loadSettings();
  assert.deepEqual(saved, { ...game.audio.settings, shake: 0.5, reduceFlashes: true, hideCompanion: false, strongLanguage: true, flatScenes: false, scenesTold: false });
  for (let i = 0; i < 3; i++) click(game, shakeButton);
  assert.equal(Comfort.shake, 1);
});

test('only a class that talks has the language button, and it is saved', () => {
  for (const [classId, talks] of [['katana', false], ['scythe', true]]) {
    const game = newRun(classId);
    game.currentState.pause();
    const { languageButton, buttons } = game.currentState.pauseMenu.comfortControl;
    assert.equal(languageButton !== null, talks);
    assert.ok(Math.max(...buttons.map(({ y, height }) => y + height)) < game.currentState.pauseMenu.resumeButton.y);
    if (!talks) continue;
    click(game, languageButton);
    assert.equal(SaveSystem.loadSettings().strongLanguage, false);
    click(game, languageButton);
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
  assert.deepEqual(load({ volume: 0.4, muted: true }), { volume: 0.4, muted: true, musicVolume: CONFIG.audio.defaultMusic, shake: 1, reduceFlashes: false, hideCompanion: false, strongLanguage: true, flatScenes: false, scenesTold: false });
  assert.deepEqual(load({ volume: 'x', shake: 0.25, reduceFlashes: true }), { volume: CONFIG.audio.defaultVolume, muted: false, musicVolume: CONFIG.audio.defaultMusic, shake: 0.25, reduceFlashes: true, hideCompanion: false, strongLanguage: true, flatScenes: false, scenesTold: false });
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
