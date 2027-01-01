import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
import { until } from './helpers/adventure.mjs';
import { getItem, ITEMS } from '../data/items.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { CONFIG } from '../data/config.js';
import { LevelPlanner } from '../systems/LevelPlanner.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { DropSystem } from '../systems/DropSystem.js';
import { MaterialWorth } from '../systems/MaterialWorth.js';
import { StatSystem } from '../systems/StatSystem.js';
import { InventoryTab } from '../ui/character/InventoryTab.js';
import { LevelTab } from '../ui/character/LevelTab.js';

const materials = Object.values(ITEMS).filter(({ type }) => type === 'material');
const holder = (difficulty, level, stacks) => {
  const { player } = newRun().run;
  Object.assign(player, { difficulty, level, levelCap: CONFIG.difficulty.levels[difficulty - 1].levelCap, levelProgress: 0 });
  Object.entries(stacks).forEach(([id, count]) => player.inventory.add(id, count));
  return player;
};
const legends = (count) => {
  const settings = CONFIG.difficulty.levels[1];
  const parts = DropSystem.split(StatSystem.killExp(ENEMY_TIERS.legend, 49, settings) * count, 2);
  return Object.fromEntries(parts.map(({ item, count: amount }) => [item.id, amount]));
};
const levelAll = (player) => LevelSystem.levelUpWith(player, LevelPlanner.plan(player, LevelPlanner.highestReachable(player)).materials);

test('Casual and Challenger materials keep 2% of their worth on Apex, never less than 1, and keep everything elsewhere', () => {
  for (const item of materials) {
    for (const difficulty of [1, 2, 3]) {
      const worth = MaterialWorth.of(item, difficulty);
      assert.equal(worth, item.difficulty < 3 && difficulty === 3 ? Math.max(1, item.exp * 0.02) : item.exp, `${item.id} on ${difficulty}`);
      assert.ok(Number.isInteger(worth) && worth > 0);
    }
  }
});

test('Challenger Legends farmed at the cap buy hardly any levels on Apex: none for five, one for ten, seven for fifty', () => {
  assert.equal(LevelSystem.canAffordLevel(holder(3, 50, legends(5))), false);
  assert.equal(LevelPlanner.highestReachable(holder(3, 50, legends(10))), 51);
  assert.equal(LevelPlanner.highestReachable(holder(3, 50, legends(50))), 57);
  assert.equal(LevelSystem.canAffordLevel(holder(3, 50, { core1: 150 })), false);
});

test('mixed materials still level up to the target on Apex and lose no exp', () => {
  const player = holder(3, 50, { core2: 60, crystal2: 7, shard2: 9, core1: 3, shard1: 4, core3: 1, crystal3: 2, shard3: 5 });
  const wealth = () => LevelPlanner.totalExp(player.inventory, 3) + player.levelProgress + Array.from({ length: player.level - 1 }, (_, index) => LevelPlanner.levelCost(index + 1)).reduce((sum, cost) => sum + cost, 0);
  const before = wealth();
  const target = LevelPlanner.highestReachable(player);
  assert.ok(target > 52);
  levelAll(player);
  assert.equal(player.level, target);
  assert.equal(wealth(), before);
});

test('the trip to Apex first spends what still fits under the Challenger cap, and the trip to Challenger spends nothing', () => {
  const cross = (difficulty, level, stacks) => {
    const game = newRun('melee');
    game.run.difficulty = difficulty;
    const { player } = game.run;
    Object.assign(player, { difficulty, level, levelCap: game.run.settings.levelCap });
    Object.entries(stacks).forEach(([id, count]) => player.inventory.add(id, count));
    game.changeState('Crossing', { player });
    return { game, player };
  };
  const late = cross(2, 40, { core2: 60 });
  assert.equal(late.player.level, 50);
  assert.ok(late.player.inventory.count('core2') > 0);
  assert.ok(until(late.game, () => late.game.currentStateName === 'Map', 30));
  const told = [];
  assert.ok(until(late.game, () => { told.push(late.game.currentState.areaNotice.text ?? ''); return told.some((text) => /2%/.test(text)); }, 30));
  const early = cross(1, 10, { core1: 20 });
  assert.equal(early.player.level, 10);
  assert.equal(early.player.inventory.count('core1'), 20);
});

test('the Level page at the Challenger cap and the inventory on Apex tell the real worth', () => {
  const state = { game: { tutorialProgress: { simpleMode: false } } };
  const tab = Object.create(LevelTab.prototype);
  Object.defineProperty(tab, 'words', { value: {} });
  assert.match(tab.selectionInfo(holder(2, 50, {}), state).text, /2%/);
  assert.doesNotMatch(tab.selectionInfo(holder(1, 20, {}), state).text, /%/);
  const entry = { item: getItem('core2'), count: 10 };
  assert.match(InventoryTab.describe(entry, false, 3).text, /^25 exp each \(1,250 in Challenger\) · 10 held · 250 total/);
  assert.match(InventoryTab.describe(entry, false, 2).text, /^1,250 exp each · 10 held · 12,500 total/);
  assert.equal(InventoryTab.worth([entry], 3), '250 exp in materials');
});
