import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run, storage } from './helpers/headless.mjs';
import { AREAS, areaFor } from '../data/areas.js';
import { AI_LOD, ENEMY_SPAWNS } from '../data/enemies.js';
import { CONFIG } from '../data/config.js';
import { Landscape } from '../world/Landscape.js';
import { TerrainLayout } from '../world/TerrainLayout.js';

const key = `${CONFIG.save.slotKeyPrefix}1`;
const onDifficulty = (difficulty) => {
  const game = newRun();
  game.run.difficulty = difficulty;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  return game;
};
const reload = (game, change) => {
  game.saveRun();
  const data = JSON.parse(storage.get(key));
  change(data.snapshot);
  storage.set(key, JSON.stringify(data));
  assert.equal(game.continueRun(1), true);
};
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('the maps grow with difficulty, and Casual keeps its map', () => {
  const sizes = AREAS.map(({ width, height }) => width * height);
  assert.deepEqual([AREAS[0].width, AREAS[0].height, AREAS[0].obstacles], [4000, 3000, CONFIG.map.obstacles]);
  assert.ok(Math.abs(sizes[1] / sizes[0] - 2) < 0.01);
  assert.deepEqual([AREAS[2].width, AREAS[2].height], [9000, 6750]);
});

test('the big maps fill up fully, the same every run, with open start and entrance', () => {
  for (const difficulty of [2, 3]) {
    const area = areaFor(difficulty);
    const { map, enemies, entrance, pathfinding } = onDifficulty(difficulty).currentState;
    const { landscape } = map;
    const cleared = area.landscape.moonglass ? 2 : 0;
    assert.equal(map.obstacles.filter((rock) => !rock.kind).length, area.terrain.count - cleared);
    assert.equal(landscape.trees.length, area.landscape.trees.count);
    assert.equal(map.ponds.length, area.pondCount + landscape.lakes.length + landscape.rivers.length);
    assert.deepEqual(TerrainLayout.obstacles(area, new Landscape(area)), map.obstacles);
    const tiers = (id) => enemies.filter(({ tierId }) => tierId === id).length;
    assert.equal(tiers('common'), ENEMY_SPAWNS.counts.common * area.population);
    assert.equal(tiers('elite'), ENEMY_SPAWNS.counts.elite * area.population);
    assert.ok(enemies.every((enemy) => !map.blocksCircle(enemy)));
    assert.ok(pathfinding.findPath(map.center, entrance.exitPoint, 45));
  }
});

test('moving to the next difficulty starts in the middle of the new map', () => {
  const { currentState } = onDifficulty(3);
  assert.ok(near(currentState.player, { x: 4500, y: 3375 }) < 1);
});

test('a save on the same map keeps its position', () => {
  const game = onDifficulty(3);
  Object.assign(game.currentState.player, { x: 4600, y: 3450 });
  reload(game, () => {});
  assert.ok(near(game.currentState.player, { x: 4600, y: 3450 }) < 1);
});

test('a save from the old map keeps progress and drops but starts in the middle', () => {
  const game = onDifficulty(3);
  const { player } = game.currentState;
  player.level = 60;
  const drop = { itemId: 'shard3', count: 3, x: 300, y: 300, age: 1 };
  reload(game, (snapshot) => {
    delete snapshot.map.area;
    snapshot.map.drops = [drop];
    snapshot.map.enemies = snapshot.map.enemies.slice(0, 5);
    snapshot.player.x = 200;
  });
  const state = game.currentState;
  assert.ok(near(state.player, state.map.center) < 1);
  assert.equal(state.player.level, 60);
  assert.ok(state.enemies.length > 100);
  assert.equal(state.drops.drops.length, 1);
  assert.ok(near(state.drops.drops[0], state.player) < 100);
  run(game, 1);
});

test('an old save inside the boss room stays in the boss room', () => {
  const game = onDifficulty(2);
  game.changeState('BossRoom', { player: game.currentState.player });
  reload(game, (snapshot) => { delete snapshot.map.area; });
  assert.equal(game.currentStateName, 'BossRoom');
  const { player, map } = game.currentState;
  assert.ok(player.x < map.width && player.y < map.height);
});

test('idle enemies think less often the farther they are, and fighting ones always do', () => {
  const game = onDifficulty(3);
  const state = game.currentState;
  const [far, resting, near1, fighting] = state.enemies;
  state.enemies = [far, resting, near1, fighting];
  const { x, y } = state.player;
  Object.assign(far, { x: x + AI_LOD.activeRange + 500, y, state: 'idle', hp: far.maxHp * 0.5 });
  Object.assign(resting, { x: x + AI_LOD.activeRange - 100, y, state: 'idle' });
  Object.assign(near1, { x: x + AI_LOD.fullRange - 100, y, state: 'idle' });
  Object.assign(fighting, { x: x + AI_LOD.activeRange + 500, y: y + 300, state: 'returning' });
  const calls = new Map(state.enemies.map((enemy) => [enemy, 0]));
  for (const enemy of state.enemies) {
    const update = enemy.update.bind(enemy);
    enemy.update = (...args) => { calls.set(enemy, calls.get(enemy) + 1); update(...args); };
  }
  const before = far.hp;
  for (let i = 0; i < 60; i++) state.updateEnemies(1 / 60, game.clock);
  assert.ok(calls.get(far) <= 2);
  assert.equal(calls.get(resting), 60 / AI_LOD.restEvery);
  assert.equal(calls.get(near1), 60);
  assert.equal(calls.get(fighting), 60);
  assert.ok(far.hp > before);
});
