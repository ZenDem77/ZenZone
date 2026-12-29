import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { CLASS_SELECT_TEXT } from '../data/menuText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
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
  assert.deepEqual(words('attackSpeed'), { melee: 'Average', ranged: 'Average', summon: 'Slow', mage: 'Average', katana: 'Fast', scythe: 'Very fast' });
  assert.deepEqual(words('moveSpeed'), { melee: 'Slow', ranged: 'Fast', summon: 'Average', mage: 'Average', katana: 'Very fast', scythe: 'Average' });
  assert.equal(SpeedWords.pick('maxHp', 20), null);
});

test('the advanced cards show the real class, with strengths in both wordings', () => {
  const game = newRun('melee');
  game.changeState('ClassSelect');
  const state = game.currentState;
  state.showGroup('advanced');
  run(game, 0.5);
  game.render();
  for (const { classDef, puppet, values } of state.cards) {
    assert.ok(puppet instanceof classDef.entity, classDef.id);
    assert.ok(classDef.focus.strengths.length >= 3, classDef.id);
    for (const text of classDef.focus.strengths) {
      for (const simple of [false, true]) assert.doesNotMatch(TutorialText.pick(text, simple, values), /undefined|\{/);
    }
  }
});
