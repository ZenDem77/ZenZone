import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
import { SeededRandom } from '../render/SeededRandom.js';
import { SMOOTH } from '../data/smooth.js';
import { EffectsSystem } from '../systems/EffectsSystem.js';
import { Smoothness } from '../systems/Smoothness.js';

const LOWEST = SMOOTH.levels.length - 1;

const play = (seconds, rate) => {
  for (let time = 0; time < seconds; time += 1 / rate) Smoothness.watch(1 / rate);
};

test('a fast device keeps every effect', () => {
  Smoothness.reset();
  play(60, 60);
  assert.equal(Smoothness.level, 0);
});

test('a slow device drops effects one level at a time', () => {
  Smoothness.reset();
  play(SMOOTH.settle + SMOOTH.window + 0.2, 30);
  assert.equal(Smoothness.level, 1);
  play(SMOOTH.settle + SMOOTH.window + 0.2, 40);
  assert.equal(Smoothness.level, LOWEST);
  play(30, 44);
  assert.equal(Smoothness.level, LOWEST);
  Smoothness.reset();
});

test('a screen that is capped at a low rate gets its effects back', () => {
  Smoothness.reset();
  play(20, 30);
  assert.equal(Smoothness.level, 0);
  play(60, 30);
  assert.equal(Smoothness.level, 0);
  Smoothness.reset();
});

test('effects come back once after a long smooth stretch', () => {
  Smoothness.reset();
  play(5, 30);
  assert.equal(Smoothness.level, 1);
  play(SMOOTH.retry.after + 10, 60);
  assert.equal(Smoothness.level, 0);
  play(SMOOTH.window + 0.5, 30);
  assert.equal(Smoothness.level, 1);
  play(SMOOTH.retry.after + 30, 60);
  assert.equal(Smoothness.level, 1);
  Smoothness.reset();
});

test('one long hitch is not a slow device', () => {
  Smoothness.reset();
  for (let round = 0; round < 40; round++) {
    play(1, 60);
    Smoothness.watch(SMOOTH.longest);
  }
  assert.equal(Smoothness.level, 0);
  Smoothness.reset();
});

test('the lowest level draws a smaller picture and scenes keep their own size', () => {
  const game = newRun();
  Smoothness.reset();
  Smoothness.level = LOWEST;
  game.sharpen(1);
  assert.equal(game.canvas.width, 1280 * SMOOTH.levels[LOWEST].sharpness);
  game.sharpen(1.5);
  assert.equal(game.canvas.width, 1920);
  Smoothness.reset();
  game.sharpen(1);
  assert.equal(game.canvas.width, 1280);
});

test('a screen faster than the game does not draw the same picture twice', () => {
  const game = newRun();
  const original = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => {};
  let drawn = 0;
  const { render } = game;
  try {
    game.running = true;
    game.render = () => { drawn++; render.call(game); };
    game.lastFrameTime = 10;
    game.accumulator = 0;
    game.updatedSinceRender = false;
    for (let frame = 1; frame <= 120; frame++) game.frame((10 + frame / 120) * 1000);
    assert.ok(drawn >= 58 && drawn <= 61, `${drawn}`);
  } finally {
    globalThis.requestAnimationFrame = original;
  }
});

test('the picture is drawn well inside the map without its border, and with it near the edge', () => {
  const game = newRun();
  const { visuals } = game.currentState.map;
  const drawn = [];
  visuals.border = { renderBackdrop: () => drawn.push('back'), renderWall: () => drawn.push('wall') };
  visuals.renderBorder({}, { left: 500, top: 500, right: 1500, bottom: 1100 }, [], 'renderWall');
  assert.equal(drawn.length, 0);
  visuals.renderBorder({}, { left: 100, top: 500, right: 1100, bottom: 1100 }, [], 'renderWall');
  assert.deepEqual(drawn, ['wall']);
});

test('looking up nearby rocks pushes everyone out exactly like checking every rock', () => {
  const game = newRun();
  game.run.difficulty = 3;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  const { map } = game.currentState;
  const random = new SeededRandom(7);
  const every = (entity) => {
    map.obstacles.forEach((rect) => map.pushOutOfRect(entity, rect));
    return entity;
  };
  const near = (entity) => {
    map.pushOutOfObstacles(entity);
    return entity;
  };
  for (let round = 0; round < 20000; round++) {
    const rect = map.obstacles[round % map.obstacles.length];
    const start = { x: rect.x + random.range(-150, rect.width + 150), y: rect.y + random.range(-150, rect.height + 150), radius: random.range(5, 230) };
    assert.deepEqual(near({ ...start }), every({ ...start }));
  }
});

test('the minimap is redrawn less often on a slow device', () => {
  const game = newRun();
  const { minimap } = game.currentState;
  let painted = 0;
  minimap.paint = () => { painted++; };
  Smoothness.reset();
  for (let frame = 0; frame < 12; frame++) game.render();
  assert.equal(painted, 12);
  Smoothness.level = LOWEST;
  for (let frame = 0; frame < 12; frame++) game.render();
  assert.equal(painted, 12 + Math.ceil(12 / SMOOTH.levels[LOWEST].minimapEvery));
  Smoothness.reset();
});

const apex = () => {
  const game = newRun();
  game.run.difficulty = 3;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  return game;
};

test('far enemies take turns thinking instead of all in the same frame', () => {
  const game = apex();
  const state = game.currentState;
  const { x, y } = state.player;
  state.enemies.forEach((enemy) => Object.assign(enemy, { x: x + 3000, y, state: 'idle', thoughts: 0 }));
  let now = 0;
  state.enemies.forEach((enemy) => { enemy.update = (step) => { now++; enemy.thoughts += step; }; });
  const loads = [];
  for (let tick = 0; tick < 60; tick++) {
    now = 0;
    state.updateEnemies(1 / 60, game.clock);
    loads.push(now);
  }
  assert.ok(Math.max(...loads) <= Math.ceil(state.enemies.length / 30) + 1);
  state.enemies.forEach(({ thoughts }) => assert.ok(thoughts > 0.45 && thoughts <= 1.01));
});

test('calm enemies off screen are not drawn, attacking ones always are', () => {
  const state = apex().currentState;
  const view = { left: 0, top: 0, right: 1280, bottom: 720 };
  const [near, far, striking] = state.enemies;
  Object.assign(near, { x: 1300, y: 300, state: 'chasing' });
  Object.assign(far, { x: 1700, y: 300, state: 'chasing' });
  Object.assign(striking, { x: 1700, y: 300, state: 'windup' });
  assert.deepEqual(state.enemiesInView([near, far, striking], view), [near, striking]);
});

test('sparks have a limit and thin out on a slow device', () => {
  const effects = new EffectsSystem();
  Smoothness.reset();
  for (let index = 0; index < 60; index++) effects.sparks(0, 0, '#ffffff', { count: 10, speed: 1, size: 1, duration: 5 });
  effects.update(0.01);
  assert.equal(effects.worldEffects.length, SMOOTH.mostSparks);
  effects.clear();
  Smoothness.level = LOWEST;
  effects.sparks(0, 0, '#ffffff', { count: 10, speed: 1, size: 1, duration: 5 });
  assert.equal(effects.worldEffects.length, Math.round(10 * SMOOTH.levels[LOWEST].sparks));
  Smoothness.reset();
});
