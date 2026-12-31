import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { ITEMS } from '../data/items.js';
import { KEEPSAKE_IDS } from '../data/keepsakes.js';
import { TITLES } from '../data/titles.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';
import { SaveInventoryTab } from '../ui/saves/SaveInventoryTab.js';

afterEach(() => {
  TouchMode.on = false;
  TouchTargets.clear();
});

const tap = (game, { x, y, width = 0, height = 0 }) => {
  Object.assign(game.input.mouse, { x: x + width / 2, y: y + height / 2 });
  press(game, 'Mouse0');
  game.update();
  game.render();
  game.input.mouse.buttons.clear();
};

const key = (game, code) => {
  press(game, code);
  game.update();
};

const fill = (slot, classDef, { level = 90, difficulty = 3, full = true, name = 'W'.repeat(CONFIG.save.nameLength) } = {}) => {
  const game = newRun(classDef.id);
  const { run: journey } = game;
  const { player } = journey;
  journey.name = name;
  journey.slot = slot;
  journey.difficulty = difficulty;
  Object.assign(player, { difficulty, levelCap: 100, level });
  player.setPath(ClassSystem.fullPath(classDef.paths.at(-1), 3, classDef.paths.at(-1).finals.at(-1)));
  player.hp = player.maxHp;
  if (full) {
    Object.values(ITEMS).forEach((item, index) => player.inventory.add(item.id, 3 + index * 11));
    Object.keys(TITLES).forEach((id) => journey.titles.earn(id));
    journey.bossesDefeated.push(1, 2, 3);
    journey.companion.found = true;
    journey.keepsakes.push(...KEEPSAKE_IDS);
    Object.assign(journey.story, { fires: ['matt', 'qyrie', 'terence', 'frank'], door: true, ended: true });
    journey.quests.finished.push('pages');
  }
  game.now = () => 5000;
  game.exitRun(true);
  return game;
};

const insideScreen = (where) => {
  assert.ok(TouchTargets.list.length > 0, where);
  for (const { x, y, width, height } of TouchTargets.list) {
    assert.ok(x >= ScreenFit.edge && x + width <= ScreenFit.right && y >= 0 && y + height <= CONFIG.canvas.height, `${where}: ${[x, y, width, height]}`);
  }
};

const openBook = (classDef = CLASSES[0]) => {
  const game = fill(1, classDef);
  game.changeState('SaveDetail', { slot: 1 });
  run(game, 0.3);
  return { game, state: game.currentState, book: game.currentState.book };
};

test('choosing a class or a slot only selects it, and the big button is the only thing that goes on', () => {
  const game = fill(1, CLASSES[0]);
  game.changeState('ClassSelect');
  const classes = game.currentState;
  classes.classes.forEach((classDef, index) => {
    tap(game, classes.list.rect(index));
    assert.equal(game.currentState, classes);
    assert.equal(classes.classDef, classDef);
  });
  tap(game, classes.chooseButton);
  const slots = game.currentState;
  assert.deepEqual([game.currentStateName, slots.mode, slots.slot], ['SlotSelect', 'new', 2]);
  for (const card of slots.cards) {
    tap(game, card);
    assert.equal(game.currentState, slots);
    assert.equal(slots.slot, card.slot);
    assert.ok(!slots.deletePrompt.active);
  }
});

test('the red X goes one step back and keeps what was chosen', () => {
  const game = fill(1, CLASSES[0]);
  game.changeState('ClassSelect');
  game.currentState.select(CLASSES.at(-1));
  tap(game, game.currentState.chooseButton);
  tap(game, game.currentState.closeButton);
  assert.equal(game.currentStateName, 'ClassSelect');
  assert.equal(game.currentState.classDef, CLASSES.at(-1));
  tap(game, game.currentState.closeButton);
  assert.equal(game.currentStateName, 'Menu');
  game.changeState('SlotSelect', { mode: 'load' });
  assert.equal(game.currentState.slot, 1);
  tap(game, game.currentState.openButton);
  assert.equal(game.currentStateName, 'SaveDetail');
  tap(game, game.currentState.closeButton);
  assert.deepEqual([game.currentStateName, game.currentState.slot], ['SlotSelect', 1]);
  tap(game, game.currentState.closeButton);
  assert.equal(game.currentStateName, 'Menu');
});

test('an empty slot on the Saves screen leads to a class and then straight to the name, in that slot', () => {
  const game = fill(1, CLASSES[0]);
  game.changeState('SlotSelect', { mode: 'load' });
  tap(game, game.currentState.cards[3]);
  assert.ok(!game.currentState.opensBook);
  tap(game, game.currentState.mainButton);
  assert.deepEqual([game.currentStateName, game.currentState.slot], ['ClassSelect', 4]);
  key(game, 'Escape');
  assert.deepEqual([game.currentStateName, game.currentState.mode, game.currentState.slot], ['SlotSelect', 'load', 4]);
  key(game, 'Enter');
  key(game, 'Enter');
  assert.deepEqual([game.currentStateName, game.currentState.slot], ['NameJourney', 4]);
});

test('a save can be played straight from the Saves screen', () => {
  const game = fill(1, CLASSES[0], { full: false });
  game.changeState('SlotSelect', { mode: 'load' });
  tap(game, game.currentState.mainButton);
  run(game, 4);
  assert.deepEqual([game.currentStateName, game.run.slot], ['Map', 1]);
});

test('arrow keys walk through all six slots and stop at the edges', () => {
  const game = fill(1, CLASSES[0]);
  game.changeState('SlotSelect', { mode: 'load', slot: 1 });
  const seen = ['ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowUp', 'KeyA'].map((code) => {
    key(game, code);
    return game.currentState.slot;
  });
  assert.deepEqual(seen, [2, 5, 5, 6, 6, 3, 2]);
});

for (const saved of [CLASSES.slice(0, CONFIG.save.slotCount), CLASSES.slice(-CONFIG.save.slotCount)]) test(`six saves with everything unlocked fit, and nothing needs scrolling: ${saved[0].id} to ${saved.at(-1).id}`, () => {
  const kept = saved.flatMap((classDef, index) => {
    fill(index + 1, classDef);
    return [...storage].filter(([name]) => name.startsWith(`zenzone.save.${index + 1}`));
  });
  const game = newRun('melee');
  kept.forEach(([name, value]) => storage.set(name, value));
  TouchMode.on = true;
  for (const simple of [false, true]) {
    game.tutorialProgress.simpleMode = simple;
    game.changeState('SlotSelect', { mode: 'load' });
    run(game, 0.3);
    assert.equal(game.currentState.cards.filter(({ data }) => data).length, saved.length);
    game.render();
    insideScreen('saves');
    for (const classDef of saved) {
      game.changeState('SaveDetail', { slot: saved.indexOf(classDef) + 1 });
      run(game, 0.3);
      const { book } = game.currentState;
      assert.equal(book.tabs.length, 7);
      book.tabs.forEach((tab, index) => {
        book.selectTab(index);
        run(game, 0.3);
        game.render();
        insideScreen(`${classDef.id} ${tab.definition.id}`);
        const { x, y, width, height } = MenuLayout.content;
        const last = MenuLayout.panel.y + MenuLayout.panel.height;
        for (const target of TouchTargets.list.filter((entry) => entry.x >= x && entry.y >= y && entry.y < last && entry.x + entry.width <= x + width)) {
          assert.ok(target.y + target.height <= y + height + 1, `${classDef.id} ${tab.definition.id}`);
        }
      });
    }
  }
});

test('every page of the Save Book opens by tap and by key, and keys turn title pages first', () => {
  const { game, state, book } = openBook();
  book.tabs.forEach((_, index) => {
    tap(game, book.tabRect(index));
    assert.equal(book.activeIndex, index);
  });
  book.selectTab(0);
  book.tabs.slice(1).forEach((_, index) => {
    key(game, 'ArrowDown');
    assert.equal(book.activeIndex, index + 1);
  });
  key(game, 'ArrowDown');
  assert.equal(book.activeIndex, book.tabs.length - 1);
  book.selectTab(book.indexOf('titles'));
  const { pager } = book.activeTab;
  key(game, 'ArrowRight');
  assert.deepEqual([pager.page, book.activeTab.definition.id], [1, 'titles']);
  while (pager.canTurn(1)) key(game, 'ArrowRight');
  key(game, 'ArrowRight');
  assert.equal(book.activeTab.definition.id, book.tabs[book.indexOf('titles') + 1].definition.id);
  assert.equal(game.currentState, state);
});

test('every title can be read in the Save Book', () => {
  const { game, book } = openBook();
  const tab = book.tabs[book.indexOf('titles')];
  book.selectTab(book.indexOf('titles'));
  const seen = new Set();
  for (const { value } of tab.groups.options) {
    tab.show(value);
    for (;;) {
      tab.shown.forEach(({ id }) => seen.add(id));
      run(game, 1 / 60);
      game.render();
      if (!tab.turn(1)) break;
    }
  }
  assert.deepEqual([...seen].sort(), Object.keys(TITLES).sort());
});

test('every item the game has fits the Save Book satchel, and a tap explains it', () => {
  assert.ok(Object.keys(ITEMS).length <= SaveInventoryTab.room);
  const { game, book } = openBook();
  book.selectTab(book.indexOf('inventory'));
  const tab = book.activeTab;
  tap(game, tab.slotRect(MenuLayout.content, 4));
  assert.ok(tab.chosen);
  assert.equal(game.currentStateName, 'SaveDetail');
});

test('a keepsake explains itself when tapped, and a second tap shows her charm again', () => {
  const { game, book } = openBook();
  book.selectTab(book.indexOf('companion'));
  const tab = book.activeTab;
  tap(game, tab.slot(MenuLayout.content, 1));
  assert.equal(tab.chosen, KEEPSAKE_IDS[1]);
  tap(game, tab.slot(MenuLayout.content, 1));
  assert.equal(tab.chosen, null);
});

test('Copy says why it cannot copy when every slot is full', () => {
  const { game, state } = openBook();
  while (SaveSystem.emptySlot() !== null) tap(game, state.copyButton);
  assert.equal(state.copyButton.enabled, false);
  run(game, 4);
  assert.equal(state.note, null);
  tap(game, state.copyButton);
  assert.match(state.note, /No empty slot/);
});
