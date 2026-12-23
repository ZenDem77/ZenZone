import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { TOTEM, UPGRADE_CRYSTAL } from '../data/items.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';

const { levels, checkpointRules } = { levels: CONFIG.difficulty.levels, checkpointRules: CONFIG.progression.checkpointRules };

const enter = (game, difficulty) => {
  const { run } = game;
  run.difficulty = difficulty;
  Object.assign(run.player, { difficulty, levelCap: levels[difficulty - 1].levelCap });
  SaveSystem.writeCheckpoint(run.slot, difficulty, CheckpointSystem.recordEntry(run.player));
};

const levelUp = (player) => {
  player.level++;
  player.levelProgress = 0;
  CheckpointSystem.levelReached(player);
};

const reload = (game) => {
  assert.equal(game.saveRun(), true);
  assert.equal(game.continueRun(1), true);
  return game.run.player;
};

const checkRisk = (player, entry) => {
  const { difficulty, level } = player;
  const risk = CheckpointSystem.atRisk(player);
  if (difficulty === 1) {
    assert.equal(risk, null);
    return;
  }
  const floor = Math.max(entry, CheckpointSystem.highestCheckpointLevel(level, difficulty));
  assert.equal(risk.floor, floor, `floor at ${level}`);
  assert.equal(risk.toLevel, Math.max(floor, level - checkpointRules[difficulty - 1].deathLevelLoss), `level ${level}`);
};

test('from level 1 to 100, every level survives a save and shows the right level at risk', () => {
  const game = newRun('melee');
  const entries = [1, 18, 47];
  for (let difficulty = 1; difficulty <= levels.length; difficulty++) {
    const entry = entries[difficulty - 1];
    while (game.run.player.level < entry) levelUp(game.run.player);
    enter(game, difficulty);
    const top = entries[difficulty] ?? levels[difficulty - 1].levelCap;
    while (game.run.player.level < top) {
      levelUp(game.run.player);
      const { level } = game.run.player;
      const player = reload(game);
      assert.equal(player.level, level);
      checkRisk(player, entry);
    }
  }
});

test('dying on Apex lands on the level that was shown at risk, with class and crystals kept', () => {
  for (const level of [50, 52, 55, 56, 95, 96, 99, 100]) {
    const game = newRun('melee');
    while (game.run.player.level < 50) levelUp(game.run.player);
    enter(game, 3);
    while (game.run.player.level < level) levelUp(game.run.player);
    game.run.player.setPath(['knight', 'paladin'], 3);
    game.run.player.inventory.add(UPGRADE_CRYSTAL.id, 2);
    const { toLevel } = CheckpointSystem.atRisk(game.run.player);
    game.recordDeath();
    game.reviveRun();
    const { player } = game.run;
    assert.equal(player.level, toLevel, `from ${level}`);
    assert.deepEqual([player.path, player.minorRank, player.inventory.count(UPGRADE_CRYSTAL.id)], [['knight', 'paladin'], 3, 2]);
  }
});

test('a save whose stored checkpoint is older than its level is repaired on load', () => {
  const game = newRun('melee');
  game.saveRun();
  const key = SaveSystem.slotKey(1);
  storage.set(key, JSON.stringify({ ...JSON.parse(storage.get(key)), level: 95, difficulty: 3, snapshot: undefined }));
  storage.set(SaveSystem.checkpointKey(1, 3), JSON.stringify({ level: 50, levelProgress: 0, inventory: {} }));
  assert.equal(game.continueRun(1), true);
  assert.deepEqual(CheckpointSystem.atRisk(game.run.player), { levels: 0, toLevel: 95, floor: 95 });
});

test('a Totem breaks instead of a level, one per fall, and never at a checkpoint or on Casual', () => {
  for (const [difficulty, level, held, kept, left] of [[3, 88, 2, 88, 1], [3, 88, 0, 87, 0], [3, 85, 2, 85, 2], [2, 37, 1, 37, 0], [1, 7, 1, 7, 1]]) {
    const game = newRun('melee');
    const { run } = game;
    enter(game, difficulty);
    while (run.player.level < level) levelUp(run.player);
    run.player.levelProgress = 5;
    run.player.inventory.add(TOTEM.id, held);
    const breaks = held > left;
    assert.equal(CheckpointSystem.totemHolds(run.player), breaks);
    game.recordDeath();
    assert.equal(run.totemLevel, breaks ? level : null);
    game.changeState('End', { result: 'loss' });
    assert.equal(game.currentState.totemLevel, breaks ? level : null);
    game.reviveRun();
    const { player } = game.run;
    assert.deepEqual([player.level, player.inventory.count(TOTEM.id)], [kept, left], `difficulty ${difficulty} level ${level}`);
    if (kept === level) assert.equal(player.levelProgress, 5);
    assert.equal(game.run.totemLevel, null);
  }
});
