import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { CLASS_SELECT_TEXT } from '../data/menuText.js';
import { SOUNDS } from '../data/sounds.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';
import { StatBars } from '../ui/menu/StatBars.js';
import { SpeedWords } from '../ui/SpeedWords.js';

test('every class is in one group, and the special classes are the advanced ones', () => {
  const groups = CLASS_SELECT_TEXT.groups.map(({ value }) => value);
  for (const { id, group, ownGuide } of CLASSES) {
    assert.ok(groups.includes(group), id);
    assert.equal(group === 'advanced', ownGuide === true, id);
  }
});

test('Class Select says speeds in words, for every class', () => {
  const words = (key) => Object.fromEntries(CLASSES.map(({ id, stats }) => [id, SpeedWords.pick(key, stats[key])]));
  assert.deepEqual(words('attackSpeed'), { melee: 'Average', ranged: 'Average', summon: 'Slow', mage: 'Average', katana: 'Fast', scythe: 'Very fast', dagger: 'Very fast' });
  assert.deepEqual(words('moveSpeed'), { melee: 'Slow', ranged: 'Fast', summon: 'Average', mage: 'Average', katana: 'Very fast', scythe: 'Average', dagger: 'Very fast' });
  assert.equal(SpeedWords.pick('maxHp', 20), null);
});

test('every class shows its real look and every upgrade, with strengths in both wordings', () => {
  const game = newRun('melee');
  game.changeState('ClassSelect');
  const state = game.currentState;
  for (const classDef of CLASSES) {
    state.select(classDef);
    assert.ok(state.player instanceof classDef.entity, classDef.id);
    assert.ok(state.list.puppets.get(classDef.id) instanceof classDef.entity, classDef.id);
    assert.ok(SOUNDS[classDef.swingSound], classDef.id);
    for (const { value } of CLASS_SELECT_TEXT.tabs) {
      state.showTab(value);
      run(game, 0.4);
      game.render();
    }
    const shown = state.panels.upgrades.nodes(MenuLayout.content, classDef).map(({ stage }) => stage.id);
    assert.deepEqual(shown, classDef.paths.flatMap(ClassSystem.branchStages).map(({ id }) => id));
    for (const text of classDef.focus.strengths ?? []) {
      for (const simple of [false, true]) assert.doesNotMatch(TutorialText.pick(text, simple, TutorialText.values(classDef)), /undefined|\{/);
    }
    assert.ok(classDef.paths.length > 1 || classDef.focus.strengths.length >= 3, classDef.id);
  }
});

test('tapping a look puts it on the big hero, and it goes back on its own when something else is chosen', () => {
  const game = newRun('melee');
  game.changeState('ClassSelect');
  const state = game.currentState;
  state.showTab('upgrades');
  run(game, 0.4);
  const tap = (index) => {
    const { rect } = state.panel.nodes(MenuLayout.content, state.classDef)[index];
    Object.assign(game.input.mouse, { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });
    press(game, 'Mouse0');
    run(game, 1 / 30);
    game.input.mouse.buttons.clear();
  };
  const [first, , last] = state.classDef.paths.flatMap(ClassSystem.branchStages);
  tap(2);
  assert.equal(state.figure.lookId, last.id);
  game.render();
  tap(0);
  assert.equal(state.figure.lookId, first.id);
  tap(0);
  assert.equal(state.figure.lookId, null);
  tap(2);
  state.showTab('about');
  run(game, 1 / 30);
  assert.equal(state.figure.lookId, null);
  assert.equal(game.currentStateName, 'ClassSelect');
});

test('the stat bars rank every class by what it really has, and a shorter attack time is a longer bar', () => {
  const byId = Object.fromEntries(CLASSES.map((classDef) => [classDef.id, classDef]));
  assert.ok(StatBars.share(byId.scythe, 'attackSpeed') > StatBars.share(byId.summon, 'attackSpeed'));
  for (const key of StatBars.keys) {
    const shares = CLASSES.map((classDef) => StatBars.share(classDef, key));
    assert.ok(Math.min(...shares) > 0.3 && Math.max(...shares) === 1, key);
  }
});
