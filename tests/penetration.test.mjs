import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { StatSystem } from '../systems/StatSystem.js';

const { maxGrowthLevel, penetrationCap } = CONFIG.statGrowth;

test('every class reaches the full 30% penetration when its stats stop growing', () => {
  const at = (classDef, level) => StatSystem.value({ classDef, level }, 'penetration');
  for (const [id, classDef] of Object.entries(CLASSES)) {
    for (const level of [maxGrowthLevel, 90, 100]) assert.equal(at(classDef, level), penetrationCap, `${id} at ${level}`);
    assert.equal(at(classDef, 1), 0);
  }
});

test('penetration grows by the same step every level', () => {
  const at = (level) => StatSystem.levelValue(CLASSES.katana, 'penetration', level);
  for (let level = 2; level <= maxGrowthLevel; level++) assert.ok(Math.abs(at(level) - at(level - 1) - penetrationCap / (maxGrowthLevel - 1)) < 1e-9, `${level}`);
});
