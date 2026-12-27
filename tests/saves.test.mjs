import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { UPGRADE_CRYSTAL } from '../data/items.js';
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

const openElsewhere = (slot = 1) => storage.set(SaveSystem.openKey(slot), 'another tab');

test('a save opened in another tab is never overwritten by the older tab', () => {
  const game = newRun();
  game.run.player.level = 7;
  assert.equal(game.saveRun(), true);
  const newer = JSON.parse(storage.get(SaveSystem.slotKey(1)));
  newer.level = 9;
  storage.set(SaveSystem.slotKey(1), JSON.stringify(newer));
  const before = [...storage].filter(([key]) => key.startsWith(CONFIG.save.slotKeyPrefix));
  openElsewhere();
  assert.equal(game.saveRun(), false);
  assert.equal(SaveSystem.saveRevive(game.run), false);
  assert.equal(SaveSystem.saveGuide(1, {}), false);
  assert.equal(SaveSystem.saveScroll(1, {}), false);
  assert.deepEqual([...storage].filter(([key]) => key.startsWith(CONFIG.save.slotKeyPrefix)), before);
  assert.equal(game.saveFailed, false);
});

const tapOn = (game, button) => {
  const { x, y, width, height } = game.otherTab.big.toScreen(button);
  Object.assign(game.input.mouse, { x: x + width / 2, y: y + height / 2 });
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  game.update();
};

test('the older tab stops with a message, and Play here takes the newest save back', () => {
  const game = newRun();
  game.saveRun();
  const newer = JSON.parse(storage.get(SaveSystem.slotKey(1)));
  newer.level = 9;
  storage.set(SaveSystem.slotKey(1), JSON.stringify(newer));
  openElsewhere();
  game.checkTab();
  assert.equal(game.otherTab.active, true);
  const { clock } = game;
  for (let i = 0; i < 60; i++) game.update();
  assert.equal(game.clock, clock);
  game.render();
  tapOn(game, game.otherTab.playButton);
  assert.equal(game.otherTab.active, false);
  assert.equal(game.run.player.level, 9);
  assert.equal(SaveSystem.holds(1), true);
  assert.equal(game.saveRun(), true);
});

test('Main menu leaves without saving, also from a lesson opened during the run', () => {
  const game = newRun();
  game.saveRun();
  const stored = storage.get(SaveSystem.slotKey(1));
  game.startLessonFromRun({});
  openElsewhere();
  game.checkTab();
  tapOn(game, game.otherTab.menuButton);
  assert.equal(game.currentStateName, 'Menu');
  assert.equal(game.run, null);
  assert.equal(game.suspended, null);
  assert.equal(storage.get(SaveSystem.slotKey(1)), stored);
});

test('a save deleted in another tab does not come back', () => {
  const game = newRun();
  game.saveRun();
  SaveSystem.deleteSlot(1, 1);
  openElsewhere();
  game.checkTab();
  assert.equal(storage.has(SaveSystem.slotKey(1)), false);
  tapOn(game, game.otherTab.playButton);
  assert.equal(game.currentStateName, 'Menu');
  assert.equal(storage.has(SaveSystem.slotKey(1)), false);
});
