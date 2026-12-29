import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run } from './helpers/headless.mjs';
import { CLASSES, getClass } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { CLASS_CRYSTAL, FINAL_CRYSTAL, UPGRADE_CRYSTAL } from '../data/items.js';
import { TUTORIAL_LESSONS } from '../data/tutorial.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { LessonList } from '../tutorial/LessonList.js';

const click = (game, x, y) => {
  Object.assign(game.input.mouse, { x, y });
  press(game, 'Mouse0');
  game.update();
  game.render();
  game.input.mouse.buttons.clear();
};

const openPage = (path, { level = 100, rank = 0, difficulty = 3 } = {}) => {
  const game = newRun('katana');
  const state = game.currentState;
  const { player } = game.run;
  game.run.difficulty = difficulty;
  Object.assign(player, { difficulty, levelCap: 100, level });
  player.setPath(path, rank);
  player.hp = player.maxHp;
  state.enemies = [];
  state.openCharacterScreen();
  run(game, 0.6);
  const book = state.characterScreen;
  book.selectTab(book.indexOf('class'));
  book.activeTab.onOpen(state.characterContext());
  run(game, 1 / 60);
  game.render();
  return { game, state, player, book, tab: book.activeTab };
};

test('every class can be chosen from Class Select with keys and with the mouse', () => {
  for (const [index, classDef] of CLASSES.entries()) {
    const game = newRun('melee');
    game.changeState('ClassSelect');
    const state = game.currentState;
    run(game, 0.5);
    if (index % 2) {
      for (let step = 0; step < CLASSES.length && state.classDef !== classDef; step++) {
        press(game, 'ArrowRight');
        run(game, 1 / 60);
      }
      press(game, 'Enter');
      run(game, 1 / 60);
    } else {
      state.showGroup(classDef.group);
      const row = state.list.rect(state.classes.indexOf(classDef));
      click(game, row.x + row.width / 2, row.y + row.height / 2);
      assert.equal(state.classDef, classDef);
      click(game, state.chooseButton.x + 20, state.chooseButton.y + 20);
    }
    assert.equal(game.currentStateName, 'SlotSelect', classDef.id);
    assert.equal(game.currentState.classId, classDef.id);
  }
});

test('the class with one path fits the page, with nothing on top of anything else', () => {
  const { book, tab, player } = openPage(['duelist'], { rank: 1 });
  const rect = book.contentRect;
  const nodes = tab.nodes(rect, player);
  const [branch] = getClass('katana').paths;
  assert.equal(nodes.length, ClassSystem.branchStages(branch).length + branch.minors.length);
  for (const { x, y, radius } of nodes) assert.ok(x - radius >= rect.x && x + radius <= rect.x + rect.width && y - radius >= rect.y && y + radius <= rect.y + rect.height);
  nodes.forEach((node, index) => nodes.slice(index + 1).forEach((other) => assert.ok(Math.hypot(node.x - other.x, node.y - other.y) >= node.radius + other.radius - 1, `${node.key} and ${other.key}`)));
});

test('the page always explains one step: the next one, the one pointed at, or the last one owned', () => {
  const cases = [[[], 'duelist'], [['duelist'], 'blademaster'], [['duelist', 'blademaster', 'kensei'], 'kensei']];
  for (const [path, id] of cases) {
    const { tab, book, player } = openPage(path, { rank: [0, 2, 2, 4][path.length], level: path.length === 1 ? 50 : 100 });
    const nodes = tab.nodes(book.contentRect, player);
    assert.equal(tab.resting(nodes, player)?.stage?.id, id);
  }
  const other = newRun('melee');
  const { player } = other.run;
  other.run.difficulty = 3;
  other.currentState.openCharacterScreen();
  const book = other.currentState.characterScreen;
  const tab = book.pages.find(({ definition }) => definition.id === 'class');
  assert.equal(tab.resting(tab.nodes(book.contentRect, player), player), null);
});

test('the whole path can be bought step by step and never offers a switch', () => {
  const { game, state, player, tab, book } = openPage([]);
  [CLASS_CRYSTAL, FINAL_CRYSTAL].forEach(({ id }) => player.inventory.add(id, 9));
  player.inventory.add(UPGRADE_CRYSTAL.id, 99);
  const buy = () => {
    run(game, 1 / 60);
    const { x, y, width, height } = tab.upgradeButton;
    click(game, x + width / 2, y + height / 2);
  };
  for (let index = 0; index < 20 && (player.path.length < 3 || player.minorRank < 4); index++) {
    if (tab.selected === null) tab.onOpen(state.characterContext());
    assert.notEqual(tab.selected, null, `step ${player.path.length}, ${player.minorRank} minors`);
    assert.ok(!tab.isSwitching(player));
    buy();
  }
  assert.deepEqual(player.path, ['duelist', 'blademaster', 'kensei']);
  assert.equal(player.minorRank, 4);
  tab.onOpen(state.characterContext());
  run(game, 1 / 60);
  assert.equal(tab.selected, null);
  assert.equal(tab.upgradeButton.label, 'Path complete');
  assert.ok(!/switch/i.test(tab.status(player, null).label));
  assert.ok(book.active);
});

test('lessons that do not fit a class are left out and the rest are numbered in order', () => {
  for (const classDef of CLASSES) {
    const lessons = LessonList.for(classDef.id);
    assert.deepEqual(lessons.map(({ number }) => number), lessons.map((_, index) => index + 1));
    assert.equal(lessons.length === TUTORIAL_LESSONS.length, !classDef.ownGuide);
    assert.ok(lessons.every(({ steps }) => steps.length > 0));
  }
});
