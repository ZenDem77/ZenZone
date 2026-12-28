import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { StatSystem } from '../systems/StatSystem.js';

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

test('Commons and Elites on Apex stay close to the player at every level', () => {
  for (let player = 50; player <= 100; player++) {
    const spawner = spawnerAt(player);
    assert.deepEqual(levels(spawner, 'common'), [Math.min(80, player - 4), Math.min(80, player)], `commons at ${player}`);
    assert.deepEqual(levels(spawner, 'elite'), [Math.min(90, player - 1), Math.min(90, player + 3)], `elites at ${player}`);
    assert.deepEqual(levels(spawner, 'legend'), [Math.max(80, player), 100], `legends at ${player}`);
  }
});

test('Apex map Legends hit half as hard, and Legends in dungeons do not change', () => {
  const full = StatSystem.enemyStats('legend', 90, APEX);
  const legend = spawnerAt(90).createEnemy('legend', at, 90);
  assert.ok(Math.abs(legend.damageValue / full.damage - 0.5) < 1e-9);
  assert.equal(legend.maxHp, full.hp);
  const run = { difficulty: APEX, settings: CONFIG.difficulty.levels[APEX - 1] };
  assert.ok(Math.abs(DungeonSpawner.create('legend', at, 90, run).damageValue - full.damage) < 1e-9);
});

test('the Apex map gives a fifth of the exp, less than the same enemy in a dungeon', () => {
  const settings = CONFIG.difficulty.levels[APEX - 1];
  const run = { difficulty: APEX, settings };
  for (const tierId of ['common', 'elite', 'legend']) {
    const { exp } = spawnerAt(70).createEnemy(tierId, at, 80);
    assert.ok(Math.abs(exp - StatSystem.killExp(ENEMY_TIERS[tierId], 80, settings) * 0.2) < 1e-6);
    assert.ok(exp < DungeonSpawner.expFor(tierId, 80, run) / 2);
  }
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
