import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { DUNGEON_RULES, GATE_RULES } from '../data/dungeons.js';
import { newRun } from './helpers/headless.mjs';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { GateSystem } from '../systems/GateSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { StatSystem } from '../systems/StatSystem.js';

const CHALLENGER = 2;
const settings = CONFIG.difficulty.levels[CHALLENGER - 1];
const { levelFloors, levelLeads, softStart } = settings;
const at = { x: 0, y: 0 };
const spawnerAt = (playerLevel) => {
  const spawner = new SpawnSystem({ width: 4000, height: 3000 }, null);
  spawner.setDifficulty(settings, CHALLENGER);
  spawner.playerLevel = playerLevel;
  return spawner;
};
const plain = (tierId, level) => StatSystem.enemyStats(tierId, level, 3);
const strength = (tierId, level) => {
  const stats = StatSystem.enemyStats(tierId, level, CHALLENGER);
  return { hp: stats.hp / plain(tierId, level).hp, damage: stats.damage / plain(tierId, level).damage };
};

test('Challenger enemies stay close to the player at every level', () => {
  for (let player = 20; player <= settings.levelCap; player++) {
    for (const tierId of ['common', 'elite', 'legend']) {
      const rolled = Array.from({ length: 300 }, () => spawnerAt(player).randomLevel(tierId, ENEMY_TIERS[tierId]));
      const top = Math.min(settings.levelCap, player + levelLeads[tierId]);
      assert.equal(Math.min(...rolled), Math.min(top, player + levelFloors[tierId]), `${tierId} low at ${player}`);
      assert.equal(Math.max(...rolled), top, `${tierId} high at ${player}`);
    }
  }
});

test('roaming Legends on Challenger grow with the player up to one level below the cap', () => {
  assert.equal(spawnerAt(20).createRoamingLegend(at).level, 20 + levelLeads.roaming);
  assert.equal(spawnerAt(50).createRoamingLegend(at).level, 49);
});

test('Challenger enemies start softer and reach full strength without a jump', () => {
  for (const tierId of ['common', 'elite', 'legend', 'bomber', 'matt']) {
    const start = softStart.tiers[tierId] ?? softStart.dungeon;
    const first = strength(tierId, softStart.from);
    assert.ok(Math.abs(first.hp - start.hp) < 0.02 && Math.abs(first.damage - start.damage) < 1e-9, tierId);
    for (let level = softStart.from; level < softStart.to; level++) {
      const step = strength(tierId, level + 1).damage - strength(tierId, level).damage;
      assert.ok(step > 0 && step < 0.05, `${tierId} at ${level}`);
    }
    assert.ok(Math.abs(strength(tierId, softStart.to).damage - 1) < 1e-9);
    assert.equal(strength(tierId, settings.levelCap).hp, 1);
  }
});

test('exp on Challenger grows with the strength of the enemy, inside dungeons too', () => {
  const spawner = spawnerAt(30);
  const { elite } = ENEMY_TIERS;
  const worth = (level) => elite.exp * settings.expMultiplier * (1 + elite.expPerLevel * (level - 1));
  const run = { difficulty: CHALLENGER, settings };
  for (const [level, share] of [[softStart.from, softStart.exp], [softStart.to, 1], [settings.levelCap, 1]]) {
    assert.ok(Math.abs(spawner.createEnemy('elite', at, level).exp - worth(level) * share) < 1e-6);
    assert.ok(Math.abs(DungeonSpawner.expFor('elite', level, run) - worth(level) * share * DUNGEON_RULES.expBonus) < 1e-6);
  }
});

test('the soft start leaves Zen alone', () => {
  const level = StatSystem.zenLevel(CHALLENGER);
  const { hp, damage } = settings.enemyStatScale.boss;
  assert.deepEqual(StatSystem.enemyScale('boss', level, CHALLENGER), { hp, damage });
  assert.deepEqual(StatSystem.enemyScale('boss', softStart.from, CHALLENGER), { hp, damage });
});

test('dungeon enemies on Challenger get the soft start too', () => {
  const run = { difficulty: CHALLENGER, settings };
  const enemy = DungeonSpawner.create('bomber', at, softStart.from, run);
  assert.equal(enemy.maxHp, StatSystem.enemyStats('bomber', softStart.from, CHALLENGER).hp);
  assert.ok(enemy.maxHp < plain('bomber', softStart.from).hp);
});

test('a save from before keeps its enemies, but none far above the player', () => {
  const spawner = spawnerAt(22);
  const save = (tierId, level, roaming = false) => Object.assign(SnapshotSystem.captureEnemy(spawner.createEnemy(tierId, at, level)), { roaming });
  const saved = JSON.parse(JSON.stringify([save('elite', 35), save('legend', 44), save('legend', 49, true), save('common', 5)]));
  const enemies = spawnerAt(22).restore({ level: 22 }, { enemies: saved, pending: [] });
  assert.deepEqual(enemies.map(({ level }) => level), [22 + levelLeads.elite, 22 + levelLeads.legend, 22 + levelLeads.roaming, 5]);
  enemies.forEach((enemy) => assert.ok(enemy.hp > 0 && enemy.hp <= enemy.maxHp));
});

test('rank B gates wait until the player is ready for them', () => {
  const rules = GATE_RULES.difficulties[CHALLENGER];
  const ranks = (level) => new Set(Array.from({ length: 200 }, () => GateSystem.pickRank({ open: [] }, rules, level)));
  newRun('melee', 5);
  assert.deepEqual([...ranks(rules.from.B - 1)], ['C']);
  assert.deepEqual([...ranks(rules.from.B)].sort(), ['B', 'C']);
});
