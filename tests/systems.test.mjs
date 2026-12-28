import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { LevelPlanner } from '../systems/LevelPlanner.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { newRun } from './helpers/headless.mjs';

const fighter = (level, stats) => ({ level, stat: (key) => stats[key] ?? 0 });

test('damage uses the attack multipliers and the level factor limits', () => {
  const target = fighter(10, { defense: 0 });
  const damage = (level, type) => DamageSystem.calculate(fighter(level, { damage: 100 }), target, type);
  assert.equal(damage(10, 'normal'), 100);
  assert.equal(damage(10, 'red'), 100 * CONFIG.damage.multipliers.red);
  assert.equal(damage(10, 'gold'), 100 * CONFIG.damage.multipliers.gold);
  assert.equal(damage(100, 'normal'), 100 * CONFIG.damage.levelFactorMax);
  assert.ok(Math.abs(DamageSystem.calculate(fighter(1, { damage: 100 }), fighter(100, {}), 'normal') - 100 * CONFIG.damage.levelFactorMin) < 1e-9);
});

test('a higher level protects enemies from the player by 30% at most on Casual and Challenger, and by 70% on Apex', () => {
  for (const [difficulty, least] of [[1, 0.7], [2, 0.7], [3, 0.3]]) {
    const spawner = new SpawnSystem(null);
    spawner.setDifficulty(CONFIG.difficulty.levels[difficulty - 1], difficulty);
    for (const tierId of ['common', 'elite', 'legend']) {
      const enemy = spawner.createEnemy(tierId, { x: 0, y: 0 }, 60);
      enemy.stat = () => 0;
      assert.ok(Math.abs(DamageSystem.calculate(fighter(1, { damage: 100 }), enemy, 'normal') - 100 * least) < 1e-9, `${tierId} on ${difficulty}`);
      assert.ok(Math.abs(DamageSystem.calculate(fighter(55, { damage: 100 }), enemy, 'normal') - 85) < 1e-9);
    }
  }
});

test('damage never drops below the minimum', () => {
  assert.equal(DamageSystem.calculate(fighter(1, { damage: 0 }), fighter(1, { defense: 1e9 }), 'normal'), CONFIG.damage.minDamage);
});

test('player stats never fall as levels rise', () => {
  for (const classDef of CLASSES) {
    for (const key of ['damage', 'maxHp', 'defense', 'penetration']) {
      for (let level = 2; level <= 100; level++) {
        assert.ok(StatSystem.levelValue(classDef, key, level) >= StatSystem.levelValue(classDef, key, level - 1), `${classDef.id} ${key} ${level}`);
      }
    }
  }
});

test('every enemy tier has finite stats at every level and difficulty', () => {
  for (const tierId of ['common', 'elite', 'legend', 'boss']) {
    for (let difficulty = 1; difficulty <= CONFIG.difficulty.levels.length; difficulty++) {
      for (let level = 1; level <= 100; level++) {
        const stats = StatSystem.enemyStats(tierId, level, difficulty);
        assert.ok(stats.hp >= 1 && Number.isFinite(stats.damage) && Number.isFinite(stats.defense));
      }
    }
  }
});

test('leveling up reaches the target and loses no exp', () => {
  const { player } = newRun().run;
  assert.equal(LevelSystem.canAffordLevel(player), false);
  player.inventory.add('shard1', 7);
  player.inventory.add('crystal1', 5);
  player.inventory.add('core1', 1);
  const spentOnLevels = () => {
    let total = player.levelProgress;
    for (let level = 1; level < player.level; level++) total += LevelPlanner.levelCost(level);
    return total;
  };
  const before = LevelPlanner.totalExp(player.inventory) + spentOnLevels();
  const target = LevelPlanner.highestReachable(player);
  assert.ok(target > 2);
  LevelSystem.levelUpWith(player, LevelPlanner.plan(player, target).materials);
  assert.equal(player.level, target);
  assert.equal(LevelPlanner.totalExp(player.inventory) + spentOnLevels(), before);
});

test('leveling up heals by the max HP it adds, and no more', () => {
  const player = newRun().currentState.player;
  player.inventory.add('core1', 5);
  player.hp = player.maxHp - 10;
  const { hp, maxHp } = player;
  const target = LevelPlanner.highestReachable(player);
  assert.ok(target > 2);
  LevelSystem.levelUpWith(player, LevelPlanner.plan(player, target).materials);
  assert.ok(player.maxHp > maxHp);
  assert.ok(Math.abs(player.hp - hp - (player.maxHp - maxHp)) < 1e-6);
  assert.ok(Math.abs(player.maxHp - player.hp - 10) < 1e-6);
});

test('checkpoints on Challenger and Apex follow the rules in config', () => {
  const levels = (difficulty, to) => Array.from({ length: to }, (_, index) => index + 1).filter((level) => CheckpointSystem.isCheckpointLevel(level, difficulty));
  assert.deepEqual(levels(2, 20), [3, 5, 8, 10, 13, 15, 18, 20]);
  assert.deepEqual(levels(3, 20), [5, 10, 15, 20]);
});

test('the seeded random repeats for the same seed', () => {
  const draw = () => {
    const random = new SeededRandom(5);
    return [random.next(), random.next(), random.fork(3).next()];
  };
  assert.deepEqual(draw(), draw());
});

test('enemy exp follows the difficulty multiplier', () => {
  const spawns = new SpawnSystem({ width: 4000, height: 3000 }, null);
  const expected = [2, 2, 0.3];
  CONFIG.difficulty.levels.forEach((settings, index) => {
    spawns.setDifficulty(settings, index + 1);
    const enemy = spawns.createEnemy('elite', { x: 0, y: 0 }, 11);
    assert.ok(Math.abs(enemy.exp - ENEMY_TIERS.elite.exp * 2 * expected[index]) < 1e-9);
  });
});
