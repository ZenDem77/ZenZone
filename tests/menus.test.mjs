import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { PORTAL_DIVE } from '../data/menuScene.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { change } from './helpers/settings.mjs';

const click = (game, target) => {
  Object.assign(game.input.mouse, { x: target.x + target.width / 2, y: target.y + target.height / 2 });
  press(game, 'Mouse0');
  game.update();
  game.render();
  game.input.mouse.buttons.clear();
};

const hold = (game, target, seconds = 1.6) => {
  Object.assign(game.input.mouse, { x: target.x + target.width / 2, y: target.y + target.height / 2 });
  press(game, 'Mouse0');
  run(game, seconds);
  game.render();
  game.input.mouse.buttons.clear();
  game.update();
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
  const game = saved();
  game.changeState('SlotSelect', { mode: 'load' });
  const { cards } = game.currentState;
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
  click(game, game.currentState.list.rect(1));
  assert.equal(game.currentStateName, 'ClassSelect');
  click(game, game.currentState.chooseButton);
  assert.equal(game.currentStateName, 'SlotSelect');
  assert.equal(game.currentState.slot, 2);
  click(game, game.currentState.cards[4]);
  assert.equal(game.currentStateName, 'SlotSelect');
  click(game, game.currentState.mainButton);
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

test('replacing a save needs a held button, and backing out of naming keeps the old save', () => {
  const game = saved();
  game.changeState('SlotSelect', { mode: 'new', classId: 'ranged' });
  click(game, game.currentState.cards[0]);
  assert.equal(game.currentState.deletePrompt.active, false);
  click(game, game.currentState.mainButton);
  click(game, game.currentState.mainButton);
  assert.equal(game.currentStateName, 'SlotSelect');
  assert.equal(game.currentState.deletePrompt.active, true);
  hold(game, game.currentState.deletePrompt.holdButton);
  assert.equal(game.currentStateName, 'NameJourney');
  press(game, 'Escape');
  game.update();
  assert.equal(game.currentStateName, 'SlotSelect');
  assert.equal(game.currentState.slot, 1);
  assert.equal(SaveSystem.load(1).name, 'First Light');
});

test('opening a save shows its real build on every page without changing the save', () => {
  const game = saved();
  const before = storage.get('zenzone.save.1');
  game.changeState('SlotSelect', { mode: 'load' });
  click(game, game.currentState.openButton);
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
  click(game, state.deleteButton);
  assert.ok(SaveSystem.load(1));
  hold(game, state.deletePrompt.holdButton);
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
  change(game, settingsPanel, 'flashes');
  change(game, settingsPanel, 'simple');
  assert.equal(SaveSystem.loadSettings().reduceFlashes, true);
  assert.equal(SaveSystem.loadTutorialProgress().simpleMode, true);
  change(game, settingsPanel, 'volume', 0.4);
  assert.equal(SaveSystem.loadSettings().volume, 0.4);
  change(game, settingsPanel, 'flashes');
  click(game, settingsPanel.closeButton);
  assert.equal(settingsPanel.active, false);
});

test('every class and path says what it focuses on, in both text versions', () => {
  CLASSES.flatMap((entry) => (entry.focus.strengths ? [entry] : [entry, ...entry.paths])).forEach(({ id, focus }) => {
    ['role', 'text'].forEach((part) => assert.ok(focus?.[part]?.standard && focus[part].simple, `${id} ${part}`));
  });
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

test('a short press, letting go, sliding off or Esc never deletes a save', () => {
  const game = saved();
  const state = openSave(game, 1);
  const { deletePrompt } = state;
  click(game, state.deleteButton);
  hold(game, deletePrompt.holdButton, 1.2);
  hold(game, deletePrompt.holdButton, 1.2);
  assert.equal(deletePrompt.active, true);
  Object.assign(game.input.mouse, { x: deletePrompt.holdButton.x + 5, y: deletePrompt.holdButton.y + 5 });
  press(game, 'Mouse0');
  run(game, 1);
  Object.assign(game.input.mouse, { x: 5, y: 5 });
  run(game, 2);
  game.input.mouse.buttons.clear();
  press(game, 'Enter');
  press(game, 'Escape');
  game.update();
  assert.equal(deletePrompt.active, false);
  click(game, state.deleteButton);
  click(game, deletePrompt.keepButton);
  assert.equal(game.currentStateName, 'SaveDetail');
  assert.equal(SaveSystem.load(1).name, 'First Light');
  assert.equal(SaveSystem.deletedSaves().length, 0);
});

test('a deleted save comes back whole, even when it was the only one', () => {
  const game = saved();
  const before = [storage.get('zenzone.save.1'), storage.get('zenzone.save.1.checkpoint.1')];
  const state = openSave(game, 1);
  click(game, state.deleteButton);
  hold(game, state.deletePrompt.holdButton);
  assert.ok(SaveSystem.slots.every((slot) => SaveSystem.load(slot) === null));
  assert.equal(game.currentStateName, 'SlotSelect');
  game.changeState('Menu');
  click(game, game.currentState.entry('saves').button);
  const slots = game.currentState;
  click(game, slots.deletedButton);
  assert.equal(slots.deletedPanel.active, true);
  click(game, slots.deletedPanel.restoreButtons[0]);
  assert.equal(slots.deletedPanel.active, false);
  assert.deepEqual([JSON.parse(storage.get('zenzone.save.1')), storage.get('zenzone.save.1.checkpoint.1')], [JSON.parse(before[0]), before[1]]);
  assert.equal(slots.cards[0].data.name, 'First Light');
  assert.equal(slots.showsDeleted, false);
});

test('a replaced save can be restored to another slot, and only the last three are kept', () => {
  const game = saved();
  game.changeState('NameJourney', { classId: 'ranged', slot: 1 });
  press(game, 'Enter');
  game.update();
  dive(game);
  game.exitRun(true);
  assert.equal(SaveSystem.load(1).classId, 'ranged');
  assert.equal(SaveSystem.restoreDeleted(0), 2);
  assert.deepEqual([SaveSystem.load(2).name, SaveSystem.load(2).level], ['First Light', 12]);
  for (let index = 0; index < 5; index++) {
    SaveSystem.copy(2, `Copy ${index}`);
    SaveSystem.deleteSlot(3, index);
  }
  assert.deepEqual(SaveSystem.deletedSaves().map(({ save }) => save.name), ['Copy 4', 'Copy 3', 'Copy 2']);
  while (SaveSystem.emptySlot()) SaveSystem.copy(2, 'Full');
  assert.equal(SaveSystem.restoreDeleted(0), null);
  assert.equal(SaveSystem.deletedSaves().length, 3);
});

test('a save that cannot be kept for later is not deleted', () => {
  saved();
  const before = storage.get('zenzone.save.1');
  const { setItem } = localStorage;
  localStorage.setItem = (key, value) => {
    if (key === CONFIG.save.deletedKey) throw new Error('storage is full');
    setItem(key, value);
  };
  assert.equal(SaveSystem.deleteSlot(1), false);
  localStorage.setItem = setItem;
  assert.deepEqual(JSON.parse(storage.get('zenzone.save.1')), JSON.parse(before));
  storage.set(CONFIG.save.deletedKey, '[null,{"save":{}},7]');
  assert.deepEqual(SaveSystem.deletedSaves(), []);
});
