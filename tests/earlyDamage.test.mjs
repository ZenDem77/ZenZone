import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { Enemy } from '../entities/Enemy.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { StatSystem } from '../systems/StatSystem.js';

const LEVEL = 20;
const TARGET = { level: LEVEL, stat: () => 0 };

const shareOf = (id, type, difficulty) => {
  const enemy = new Enemy(id, StatSystem.enemyTier(id, ENEMY_TIERS[id], LEVEL, difficulty), LEVEL, 0, 0);
  return Number((DamageSystem.calculate(enemy, TARGET, type) / DamageSystem.calculate(enemy, TARGET, 'normal')).toFixed(6));
};

for (const difficulty of [1, 2]) {
  const { name } = CONFIG.difficulty.levels[difficulty - 1];
  test(`on ${name} red hits deal 100% and a Legend's gold hit deals 200%`, () => {
    for (const id of ['common', 'elite', 'legend']) assert.equal(shareOf(id, 'red', difficulty), 1, id);
    assert.equal(shareOf('legend', 'gold', difficulty), 2);
  });
}

test('on Apex red and gold hits keep their full strength', () => {
  const { red, gold } = CONFIG.damage.multipliers;
  for (const id of ['common', 'elite', 'legend']) assert.equal(shareOf(id, 'red', 3), red, id);
  assert.equal(shareOf('legend', 'gold', 3), gold);
});
