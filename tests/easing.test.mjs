import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { newRun } from './helpers/headless.mjs';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';

const APEX = 3;
const spawnerAt = (playerLevel, difficulty = APEX) => {
  const spawner = new SpawnSystem({ width: 4000, height: 3000 }, null);
  spawner.setDifficulty(CONFIG.difficulty.levels[difficulty - 1], difficulty);
  spawner.playerLevel = playerLevel;
  return spawner;
};
const levels = (spawner, tierId) => {
  const rolled = Array.from({ length: 600 }, () => spawner.randomLevel(tierId, ENEMY_TIERS[tierId]));
  return [Math.min(...rolled), Math.max(...rolled)];
};
const at = { x: 0, y: 0 };

test('below level 65 new Apex enemies come from the low end of their ranges', () => {
  assert.deepEqual(levels(spawnerAt(50), 'common'), [40, 53]);
  assert.deepEqual(levels(spawnerAt(52), 'common'), [42, 55]);
  assert.deepEqual(levels(spawnerAt(52), 'elite'), [60, 65]);
  assert.deepEqual(levels(spawnerAt(64), 'elite'), [64, 65]);
  assert.deepEqual(levels(spawnerAt(52), 'legend'), [80, 100]);
  const { levelRanges } = CONFIG.difficulty.levels[APEX - 1];
  for (let player = 50; player < 65; player++) {
    for (const [tierId, [min, max]] of Object.entries(levelRanges)) {
      const [low, high] = levels(spawnerAt(player), tierId);
      assert.ok(low >= min && high <= max, `${tierId} at ${player}`);
    }
  }
});

test('from level 65 the full Apex ranges are back', () => {
  assert.deepEqual(levels(spawnerAt(65), 'common'), [55, 60]);
  assert.deepEqual(levels(spawnerAt(65), 'elite'), [65, 80]);
});

test('commons and elites are a little weaker below level 65, on Apex only', () => {
  for (const tierId of ['common', 'elite']) {
    const full = spawnerAt(65).createEnemy(tierId, at, 60);
    const eased = spawnerAt(64).createEnemy(tierId, at, 60);
    assert.equal(eased.maxHp, Math.round(full.maxHp * 0.85));
    assert.ok(Math.abs(eased.damageValue / full.damageValue - 0.85) < 1e-9);
  }
  for (const [tierId, difficulty] of [['legend', APEX], ['common', 2], ['elite', 2]]) {
    assert.equal(spawnerAt(40, difficulty).createEnemy(tierId, at, 45).maxHp, spawnerAt(70, difficulty).createEnemy(tierId, at, 45).maxHp);
  }
});

test('a saved elite keeps the strength it had, whatever level the player is now', () => {
  const player = { level: 70 };
  for (const [level, eased] of [[60, true], [66, false]]) {
    const enemy = spawnerAt(level).createEnemy('elite', at, 70);
    const saved = JSON.parse(JSON.stringify(SnapshotSystem.captureEnemy(enemy)));
    const [loaded] = spawnerAt(70).restore(player, { enemies: [saved], pending: [] });
    assert.equal(enemy.eased, eased);
    assert.equal(loaded.maxHp, enemy.maxHp);
    assert.equal(loaded.hp, enemy.hp);
  }
});

test('the screen before Apex warns at every level, even at the Challenger cap', () => {
  const game = newRun();
  game.run.keepsakes.push('matt');
  for (const simpleMode of [false, true]) {
    for (const level of [40, 50]) {
      game.run.difficulty = 2;
      game.run.player.level = level;
      game.tutorialProgress.simpleMode = simpleMode;
      game.changeState('End', { result: 'win', player: game.run.player });
      const state = game.currentState;
      state.showWarning();
      const { lines, ready } = state.apexWarning();
      assert.equal(lines.length, 3);
      assert.doesNotMatch([...lines, ready].join(' '), /[{}]|undefined|You are ready/);
      assert.match(ready, /65/);
      game.render();
    }
  }
  game.run.difficulty = 1;
  assert.equal(game.currentState.apexWarning(), null);
});
