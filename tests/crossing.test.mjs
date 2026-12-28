import test from 'node:test';
import assert from 'node:assert/strict';
import { onMap, until } from './helpers/adventure.mjs';
import { newRun, run } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { CROSSING, TRIP_SOUNDS, VISTAS } from '../data/crossing.js';
import { AREAS } from '../data/areas.js';
import { SOUNDS } from '../data/sounds.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { BondSystem } from '../systems/BondSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { WorldTrip } from '../systems/WorldTrip.js';
import { NoticeBanner } from '../ui/NoticeBanner.js';
import { UiSounds } from '../ui/UiSounds.js';
import { WorldName } from '../ui/WorldName.js';

const ready = (game) => {
  game.run.companion.found = true;
  BondSystem.keep(game.run, 'matt');
};
const beatZen = (difficulty, level) => {
  const game = newRun('melee');
  ready(game);
  game.run.difficulty = difficulty;
  const { player } = game.run;
  player.level = level;
  player.levelCap = game.run.settings.levelCap;
  player.hp = 3;
  game.changeState('BossRoom', { player });
  const state = game.currentState;
  state.intro.skip();
  run(game, 1);
  player.hp = 3;
  DamageSystem.deal(null, state.boss, { clock: game.clock, flat: 1e9, world: state });
  return { game, player };
};

test('beating Zen on Casual and Challenger leads through the trip into the next world', () => {
  for (const [difficulty, level] of [[1, 12], [2, 40]]) {
    const { game, player } = beatZen(difficulty, level);
    const seen = new Set();
    assert.ok(until(game, () => { seen.add(game.currentStateName); game.render(); return game.currentStateName === 'Map'; }, 30));
    assert.ok(seen.has('Crossing') && !seen.has('End'));
    assert.equal(game.run.difficulty, difficulty + 1);
    assert.equal(game.currentState.area.id, AREAS[difficulty].id);
    assert.equal(player.levelCap, CONFIG.difficulty.levels[difficulty].levelCap);
    assert.equal(player.level, level);
    assert.equal(player.hp, player.maxHp);
    assert.match(game.currentState.areaNotice.text, /Hexa Crystal/);
    run(game, CONFIG.worldMap.notice.duration + 0.2);
    assert.match(game.currentState.areaNotice.text ?? '', /fall/i);
    game.render();
  }
});

test('news on the map waits until the arrival messages have been shown', () => {
  const banner = new NoticeBanner(CONFIG.worldMap.notice);
  banner.queue(['first', 'second']);
  banner.show('gate');
  const shown = [];
  for (let time = 0; time < CONFIG.worldMap.notice.duration * 4; time += 0.1) {
    if (banner.text && shown.at(-1) !== banner.text) shown.push(banner.text);
    banner.update(0.1);
  }
  assert.deepEqual(shown, ['first', 'second', 'gate']);
  banner.show('next');
  banner.show('newest');
  assert.equal(banner.text, 'newest');
});

test('no key or tap skips the trip', () => {
  const { game, player } = onMap(1);
  ready(game);
  WorldTrip.begin(game, player);
  for (let time = 0; time < CROSSING.duration - 0.2; time += 0.1) {
    for (const code of ['Enter', 'Escape', 'Space', 'Mouse0']) game.input.pressed.push({ code, time: game.clock });
    run(game, 0.1);
    assert.equal(game.currentStateName, 'Crossing');
  }
  run(game, 0.4);
  assert.equal(game.currentStateName, 'Map');
});

test('closing the game during the trip keeps the new world', () => {
  const { game, player } = onMap(1);
  ready(game);
  player.level = 9;
  WorldTrip.begin(game, player);
  run(game, 1);
  const saved = SaveSystem.load(game.run.slot);
  assert.equal(saved.difficulty, 2);
  assert.equal(saved.level, 9);
  assert.equal(game.continueRun(game.run.slot), true);
  assert.equal(game.currentStateName, 'Map');
  assert.equal(game.currentState.area.id, 'amberfall');
});

test('a save that beat Zen before goes on by walking into the entrance, and Apex keeps the Victory screen', () => {
  for (const [difficulty, name] of [[1, 'Crossing'], [2, 'Crossing'], [3, 'End']]) {
    const { game, state, player } = onMap(difficulty, 80);
    ready(game);
    state.charm = null;
    state.enemies = [];
    game.run.markBossDefeated();
    Object.assign(player, { x: state.entrance.x, y: state.entrance.y });
    run(game, 0.1);
    assert.equal(game.currentStateName, name);
  }
});

test('a low level player meets enemies near their own level in the next world', () => {
  for (const [difficulty, level] of [[2, 8], [2, 15], [3, 30]]) {
    const { state } = onMap(difficulty, level);
    state.spawnWorld();
    const near = state.enemies.filter(({ tierId }) => tierId !== 'legend');
    assert.ok(near.length > 0);
    assert.ok(near.every((enemy) => enemy.level <= level + 3), `level ${level} in world ${difficulty}`);
  }
});

test('every world has its own look and its own sounds', () => {
  AREAS.forEach(({ id }) => assert.ok(VISTAS[id], id));
  AREAS.slice(1).forEach(({ id }) => Object.values(TRIP_SOUNDS[id]).forEach((name) => assert.ok(SOUNDS[name], name)));
  assert.equal(new Set(AREAS.slice(1).flatMap(({ id }) => Object.values(TRIP_SOUNDS[id]))).size, 4);
  const { game, player } = onMap(1);
  ready(game);
  WorldTrip.begin(game, player);
  const { trip } = game.currentState;
  const heard = [];
  UiSounds.queue = [];
  for (let time = 0; time < CROSSING.duration; time += 1 / 60) {
    trip.update(1 / 60);
    heard.push(...UiSounds.queue.splice(0));
  }
  assert.equal(heard.length, trip.events.length);
});

test('the worlds are counted from the start', () => {
  assert.equal(WorldName.line(1), 'World 1 of 3 · Casual');
  assert.equal(WorldName.line(3, true), 'World 3 of 3 · Apex');
});
