import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { CONFIG } from '../data/config.js';
import { PHONE_VIEW } from '../data/phoneSizes.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { TouchMode } from '../systems/TouchMode.js';

afterEach(() => {
  PhoneSizes.reset();
  TouchMode.on = false;
});

const phone = () => {
  PhoneSizes.use();
  TouchMode.on = true;
};
const meadow = () => {
  const game = newRun();
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  Object.assign(state.player, { x: state.map.width / 2, y: state.map.height / 2 });
  run(game, 0.5);
  return { game, state, player: state.player };
};
const foe = ({ state, player }, x, y, mood) => {
  const enemy = state.spawner.createEnemy('elite', { x: player.x + x, y: player.y + y });
  Object.assign(enemy, { state: mood, update() {} });
  state.enemies.push(enemy);
  return enemy;
};
const zenRoom = () => {
  const game = newRun();
  game.run.player.guard(game.clock, Infinity);
  game.changeState('BossRoom', { player: game.run.player });
  const state = game.currentState;
  state.intro.finish(false);
  state.boss.update = () => {};
  return { game, state, boss: state.boss, player: state.player };
};
const seen = (state, { x, y, radius }) => {
  const { left, top, right, bottom } = state.camera.visibleBounds();
  return x - radius >= left && x + radius <= right && y - radius >= top && y + radius <= bottom;
};

test('the camera stays at its usual distance on a computer', () => {
  const { state } = meadow();
  assert.equal(state.camera.zoom, 1);
  const { left, right } = state.camera.visibleBounds();
  assert.ok(Math.abs(right - left - CONFIG.canvas.width - 4) < 1e-6);
});

test('the camera comes closer on a phone and a tap still lands on the right spot', () => {
  phone();
  const { state, player } = meadow();
  assert.ok(Math.abs(state.camera.zoom - PHONE_VIEW.play.close) < 0.01);
  const spot = { x: player.x + 120, y: player.y - 80 };
  const back = state.camera.screenToWorld(state.camera.worldToScreen(spot));
  assert.ok(Math.hypot(back.x - spot.x, back.y - spot.y) < 1.5);
});

test('the camera steps back for an attacker near the edge and returns after it', () => {
  phone();
  const visit = meadow();
  const { game, state } = visit;
  const enemy = foe(visit, 0, -255, 'idle');
  run(game, 1);
  assert.equal(seen(state, enemy), false);
  enemy.state = 'windup';
  run(game, 0.6);
  assert.equal(seen(state, enemy), true);
  enemy.state = 'idle';
  const { zoom } = state.camera;
  run(game, PHONE_VIEW.hold / 2);
  assert.ok(state.camera.zoom <= zoom);
  run(game, 5);
  assert.ok(Math.abs(state.camera.zoom - PHONE_VIEW.play.close) < 0.01);
});

test('Zen and the player are both in view on a phone wherever they stand', () => {
  phone();
  const { game, state, boss, player } = zenRoom();
  for (const [from, to] of [[[60, 60], [1200, 630]], [[640, 650], [640, 80]], [[600, 360], [700, 360]], [[1220, 60], [80, 630]]]) {
    Object.assign(player, { x: from[0], y: from[1] });
    Object.assign(boss, { x: to[0], y: to[1] });
    run(game, 3);
    assert.ok(seen(state, player) && seen(state, boss), `${from} ${to} at ${state.camera.zoom}`);
  }
});

test('the whole room of Zen is in view while he casts a skill on a phone', () => {
  phone();
  const { game, state, boss, player } = zenRoom();
  Object.assign(player, { x: 600, y: 360 });
  Object.assign(boss, { x: 700, y: 360 });
  run(game, 3);
  assert.ok(state.camera.zoom > 1.2);
  boss.surge = { settings: {} };
  for (let i = 0; i < 60; i++) state.playView.update(1 / 60, state);
  assert.ok(state.camera.restZoom < 1.01);
  boss.surge = null;
});

test('lessons keep their distance, and a dungeon boss comes closer', () => {
  phone();
  const { state } = bossRoom('frank');
  assert.ok(state.camera.restZoom > 1);
  const game = newRun();
  game.startTutorial();
  assert.equal(game.states.Tutorial.comesClose, false);
});
