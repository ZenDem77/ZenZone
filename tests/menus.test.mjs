import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { PORTAL_DIVE } from '../data/menuScene.js';
import { SaveSystem } from '../systems/SaveSystem.js';

const click = (game, target) => {
  Object.assign(game.input.mouse, { x: target.x + target.width / 2, y: target.y + target.height / 2 });
  press(game, 'Mouse0');
  game.update();
  game.render();
  game.input.mouse.buttons.clear();
};

const type = (game, text) => {
  game.input.typed.push(...text);
  game.update();
};

const dive = (game) => run(game, PORTAL_DIVE.duration + 0.1);

const saved = (name = 'First Light') => {
  const game = newRun('melee');
  const { player } = game.run;
  game.run.name = name;
  player.level = 12;
  player.inventory.add('shard1', 7);
  game.run.titles.earn('hunter');
  game.now = () => 5000;
  game.exitRun(true);
  return game;
};

const openSave = (game, slot) => {
  game.changeState('SaveDetail', { slot });
  run(game, 1);
  return game.currentState;
};

test('there are six save slots and every card fits the screen without touching another', () => {
  const { cards } = saved().states.SlotSelect;
  assert.equal(CONFIG.save.slotCount, 6);
  assert.equal(cards.length, 6);
  for (const [index, card] of cards.entries()) {
    assert.ok(card.x >= 0 && card.x + card.width <= CONFIG.canvas.width && card.y + card.height <= CONFIG.canvas.height);
    for (const other of cards.slice(index + 1)) {
      assert.ok(card.x + card.width <= other.x || other.x + other.width <= card.x || card.y + card.height <= other.y);
    }
  }
});

test('a new game goes from the menu to a class, a slot and a name, then through the portal', () => {
  const game = saved();
  click(game, game.currentState.entry('newGame').button);
  assert.equal(game.currentStateName, 'ClassSelect');
  click(game, game.currentState.cards[1]);
  assert.equal(game.currentStateName, 'SlotSelect');
  click(game, game.currentState.cards[4]);
  assert.equal(game.currentStateName, 'NameJourney');
  const { prompt } = game.currentState;
  type(game, Array(40).fill('Backspace'));
  assert.equal(prompt.entry.value, '');
  type(game, '  Moon   and star that never ends');
  assert.equal(prompt.entry.value.length, CONFIG.save.nameLength);
  assert.equal(prompt.entry.name, 'Moon and star that n');
  press(game, 'Enter');
  game.update();
  dive(game);
  assert.equal(game.currentStateName, 'Map');
  assert.deepEqual([game.run.slot, game.run.classId, game.run.name], [5, 'ranged', 'Moon and star that n']);
});

test('replacing a save needs a second click, and backing out of naming keeps the old save', () => {
  const game = saved();
  game.changeState('SlotSelect', { mode: 'new', classId: 'ranged' });
  const [card] = game.currentState.cards;
  click(game, card);
  assert.equal(game.currentStateName, 'SlotSelect');
  click(game, card);
  assert.equal(game.currentStateName, 'NameJourney');
  press(game, 'Escape');
  game.update();
  assert.equal(game.currentStateName, 'SlotSelect');
  assert.equal(SaveSystem.load(1).name, 'First Light');
});

test('opening a save shows its real build on every page without changing the save', () => {
  const game = saved();
  const before = storage.get('zenzone.save.1');
  game.changeState('SlotSelect', { mode: 'load' });
  click(game, game.currentState.cards[0]);
  assert.equal(game.currentStateName, 'SaveDetail');
  run(game, 1);
  const { book, preview } = game.currentState;
  assert.equal(preview.player.level, 12);
  assert.equal(preview.player.inventory.count('shard1'), 7);
  book.tabs.forEach((_, index) => {
    book.selectTab(index);
    for (let y = 80; y < 640; y += 24) click(game, { x: 880, y, width: 0, height: 0 });
  });
  assert.equal(game.currentStateName, 'SaveDetail');
  assert.equal(game.run, null);
  assert.equal(storage.get('zenzone.save.1'), before);
});

test('a save can be entered from its book, and Esc goes back to the slots', () => {
  const game = saved();
  openSave(game, 1);
  press(game, 'Escape');
  run(game, 1);
  assert.equal(game.currentStateName, 'SlotSelect');
  click(game, openSave(game, 1).enterButton);
  dive(game);
  assert.equal(game.currentStateName, 'Map');
  assert.deepEqual([game.run.slot, game.run.player.level, game.run.name], [1, 12, 'First Light']);
});

test('renaming, copying and deleting work from the save book', () => {
  const game = saved();
  const state = openSave(game, 1);
  click(game, state.renameButton);
  type(game, Array(24).fill('Backspace'));
  type(game, 'Second Dawn');
  press(game, 'Enter');
  game.update();
  assert.equal(SaveSystem.load(1).name, 'Second Dawn');
  assert.ok(SaveSystem.load(1).snapshot);
  click(game, state.copyButton);
  const copy = SaveSystem.load(2);
  assert.deepEqual([copy.name, copy.level], ['Second Dawn II', 12]);
  assert.equal(storage.get('zenzone.save.2.checkpoint.1'), storage.get('zenzone.save.1.checkpoint.1'));
  click(game, state.deleteButton);
  assert.ok(SaveSystem.load(1));
  click(game, state.deleteButton);
  assert.equal(SaveSystem.load(1), null);
  assert.ok(SaveSystem.load(2));
  assert.equal(game.currentStateName, 'SlotSelect');
});

test('copying stops when all six slots are full', () => {
  saved();
  for (let slot = 2; slot <= 6; slot++) assert.equal(SaveSystem.copy(1, `Copy ${slot}`), slot);
  assert.equal(SaveSystem.copy(1, 'One too many'), null);
});

test('names and times survive a fall and a revive, and old saves without them still load', () => {
  const game = saved();
  game.continueRun(1);
  game.now = () => 9000;
  game.recordDeath();
  game.reviveRun();
  assert.deepEqual([game.run.name, game.run.savedAt], ['First Light', 9000]);
  const { name, savedAt, ...old } = JSON.parse(storage.get('zenzone.save.1'));
  assert.deepEqual([name, savedAt], ['First Light', 9000]);
  storage.set('zenzone.save.1', JSON.stringify(old));
  assert.deepEqual([SaveSystem.load(1).name, SaveSystem.load(1).savedAt], ['', 0]);
  openSave(game, 1);
  game.render();
});

test('Continue opens the save played last', () => {
  const game = saved();
  SaveSystem.copy(1, 'Older');
  const older = JSON.parse(storage.get('zenzone.save.2'));
  storage.set('zenzone.save.2', JSON.stringify({ ...older, savedAt: 8000 }));
  game.changeState('Menu');
  click(game, game.currentState.entry('resume').button);
  dive(game);
  assert.equal(game.run.slot, 2);
});

test('menu settings change volume, comfort and Simple Mode and are saved', () => {
  const game = saved();
  click(game, game.currentState.entry('settings').button);
  const { settingsPanel } = game.currentState;
  click(game, settingsPanel.comfortControl.flashButton);
  click(game, settingsPanel.simpleButton);
  assert.equal(SaveSystem.loadSettings().reduceFlashes, true);
  assert.equal(SaveSystem.loadTutorialProgress().simpleMode, true);
  click(game, settingsPanel.comfortControl.flashButton);
  click(game, settingsPanel.doneButton);
  assert.equal(settingsPanel.active, false);
});

test('the end screen works while a guide tip from the fight is still waiting', () => {
  const game = saved();
  game.startRun('melee', 2);
  game.guide.request('welcome');
  game.guide.request('levelUp');
  game.changeState('End', { result: 'loss' });
  run(game, 0.2);
  const [{ button }] = game.currentState.buttons;
  assert.ok(button.enabled);
  game.render();
});
