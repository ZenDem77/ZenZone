import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { DimensionalRift } from '../effects/DimensionalRift.js';
import { LightningBolt } from '../effects/LightningBolt.js';

const scenes = [CONFIG.bossIntro, CONFIG.bossOutro];

test('the rift opens fully, lets Zen through and closes before each scene ends', () => {
  for (const { rift: timing, duration } of scenes) {
    const rift = new DimensionalRift(0, 0, timing, 66);
    rift.time = timing.crackStart - 0.01;
    assert.equal(rift.length, 0);
    rift.time = timing.tearStart + timing.tearDuration;
    assert.ok(rift.length > 0.99 && Math.abs(rift.width - 1) < 0.01);
    rift.time = duration;
    assert.equal(rift.length, 0);
    assert.equal(rift.flash(), 0);
  }
  const { emerge, form, rift } = CONFIG.bossIntro;
  assert.ok(emerge.start >= rift.tearStart + rift.tearDuration - 0.1 && emerge.leapAt < form.at && form.at < rift.closeStart);
  const { pull } = CONFIG.bossOutro;
  assert.ok(pull.start + pull.duration <= CONFIG.bossOutro.rift.closeStart + CONFIG.bossOutro.rift.closeDuration);
});

test('lightning never flashes the screen more than twice in any second', () => {
  for (const { rift } of scenes) {
    const flashes = rift.strikes.filter(({ kind }) => kind === 'sky').map(({ at }) => at);
    for (const at of flashes) assert.ok(flashes.filter((other) => other >= at && other < at + 1).length <= 2);
  }
  assert.ok(CONFIG.dimensionalRift.flash.opacity <= 0.3);
});

test('Zen is full size and visible when the battle starts', () => {
  const game = newRun();
  game.changeState('BossRoom', { player: game.run.player });
  const { intro } = game.currentState;
  intro.time = CONFIG.bossIntro.emerge.start;
  assert.ok(Math.abs(intro.bodyScale() - CONFIG.bossIntro.emerge.from) < 0.01);
  intro.time = CONFIG.bossIntro.nameCard.start;
  assert.ok(Math.abs(intro.bodyScale() - 1) < 0.01);
});

test('the player death plays each sound once, then opens the end screen', () => {
  for (const classId of ['melee', 'ranged', 'summon', 'mage', 'katana']) {
    const game = newRun(classId);
    const state = game.currentState;
    const played = [];
    const sound = state.sound.bind(state);
    state.sound = (name, options) => { played.push(name); sound(name, options); };
    state.enemies = [];
    state.player.hp = 0;
    const { duration, endDelay } = CONFIG.deathEffects.player;
    run(game, duration + endDelay - 0.2);
    game.render();
    assert.equal(game.currentStateName, 'Map');
    run(game, 0.6);
    assert.equal(game.currentStateName, 'End');
    for (const name of ['playerDeath', 'soulBreak', 'soulAscend', 'defeat']) assert.equal(played.filter((entry) => entry === name).length, 1, name);
  }
});

test('the hold on a big moment pauses the scene, then lets it finish', () => {
  const game = newRun();
  game.changeState('BossRoom', { player: game.run.player });
  const { intro } = game.currentState;
  const { form, duration } = CONFIG.bossIntro;
  while (intro.time < form.at) intro.update(1 / 60);
  const stopped = intro.time;
  intro.update(form.hold / 2);
  assert.equal(intro.time, stopped);
  for (let spent = 0; spent < duration; spent += 1 / 60) intro.update(1 / 60);
  assert.equal(intro.finished, true);
});

test('lightning strikes twice along one path and dies out', () => {
  const restrike = { at: 0.45, low: 0.15 };
  assert.ok(LightningBolt.strength(0.44, restrike) < 0.2);
  assert.equal(LightningBolt.strength(0.45, restrike), 1);
  assert.equal(LightningBolt.strength(1, restrike), 0);
});
