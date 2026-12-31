import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { GLOSSARY_TERMS } from '../data/glossary.js';
import { CONFIG } from '../data/config.js';
import { CHARACTER_TABS } from '../data/characterTabs.js';
import { SkillPages } from '../systems/SkillPages.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { PathText } from '../ui/character/PathText.js';
import { DamageNumber } from '../effects/DamageNumber.js';
import { StatSystem } from '../systems/StatSystem.js';
import { WholeNumber } from '../systems/WholeNumber.js';
import { StatsTab } from '../ui/character/StatsTab.js';

const WHOLE = ['maxHp', 'damage', 'defense', 'moveSpeed'];
const number = (text) => Number(text.replace('+', '').replaceAll(',', ''));

test('numbers are rounded up and get commas', () => {
  assert.equal(WholeNumber.text(4.75), '5');
  assert.equal(WholeNumber.text(999.2), '1,000');
  assert.equal(WholeNumber.text(15000), '15,000');
  assert.equal(WholeNumber.text(1234567.01), '1,234,568');
  assert.equal(WholeNumber.text(20.0000000004), '20');
  assert.equal(WholeNumber.text(0), '0');
});

test('stats, the HP text and damage numbers are whole and have commas', () => {
  for (const classDef of CLASSES) for (const level of [1, 20, 50, 100]) for (const key of WHOLE) {
    assert.match(StatSystem.format(key, StatSystem.levelValue(classDef, key, level)), /^\d{1,3}(,\d{3})*$/, `${classDef.name} ${key} at ${level}`);
  }
  assert.equal(StatSystem.hpText({ hp: 1234.2, maxHp: 15000 }), 'HP 1,235 / 15,000');
  assert.equal(new DamageNumber({ value: 8609, style: {} }).text, '8,609');
  assert.equal(StatSystem.format('attackSpeed', 0.75), '0.75s');
  assert.equal(StatSystem.format('penetration', 0.076), '7.6%');
});

test('a level gain is the difference between the two numbers shown', () => {
  for (const classDef of CLASSES) for (let level = 1; level < 100; level++) for (const key of WHOLE) {
    const [from, to] = [level, level + 1].map((at) => StatSystem.levelValue(classDef, key, at));
    const gain = StatSystem.gain(key, from, to);
    assert.equal(number(StatSystem.format(key, from)) + (gain ? number(gain) : 0), number(StatSystem.format(key, to)), `${classDef.name} ${key} at ${level}`);
    assert.notEqual(gain, '+0');
  }
});

test('the start value and the levels add up to the stat on the Stats page', () => {
  const { currentState: state } = newRun('melee');
  const { player } = state;
  const tab = new StatsTab({ id: 'stats', label: 'Stats' });
  player.modifiers = [];
  for (const level of [1, 2, 37, 90]) {
    player.level = level;
    for (const key of WHOLE) {
      const shown = tab.parts(player, key, state).reduce((sum, [, value]) => sum + number(value), 0);
      assert.equal(shown, number(StatSystem.format(key, StatSystem.value(player, key))), `${key} at ${level}`);
    }
  }
});

test('no text gives the walking speed in pixels', () => {
  assert.equal(CONFIG.stats.find(({ key }) => key === 'moveSpeed').unit, '');
  const { definition } = GLOSSARY_TERMS.find(({ id }) => id === 'movement speed');
  assert.doesNotMatch(definition.standard, /pixel|px/);
});

test('multipliers are shown as percents with commas', () => {
  assert.equal(WholeNumber.percent(2.4), '240%');
  assert.equal(WholeNumber.percent(1.1), '110%');
  assert.equal(WholeNumber.percent(0.15), '15%');
  assert.equal(WholeNumber.percent(10), '1,000%');
  assert.equal(TutorialText.format('{power%} for {time}s, {missing%}', { power: 10, time: 2 }), '1,000% for 2s, {missing%}');
});

test('no skill, path, note or guide text shows a multiplier with an x', () => {
  const old = /(^|[^\w])x\d|\d(\.\d+)?x\b|undefined|NaN|\{/;
  for (const { id } of CLASSES) {
    const { player } = newRun(id).currentState;
    const { classDef } = player;
    const say = (entry, values) => [false, true].forEach((simple) => assert.doesNotMatch(TutorialText.pick(entry, simple, values), old));
    player.level = 90;
    const paths = classDef.paths.flatMap((path) => [path, path.next, ...(path.finals ?? []), ...(path.next?.finals ?? [])].filter(Boolean));
    paths.forEach((stage) => ['passive', 'skill', 'ultimate'].forEach((slot) => {
      if (stage[slot]?.text) assert.doesNotMatch(PathText.describe(stage[slot], classDef), old, `${stage.id} ${slot}`);
    }));
    SkillPages.of(player).flatMap(({ parts }) => parts).forEach(({ name, text, notes, rows }) => assert.doesNotMatch([name, text.standard, text.simple, ...notes.map(({ standard }) => standard), ...rows.flatMap(({ label, value }) => [label, value])].join(' | '), old, `${id} ${name}`));
    GLOSSARY_TERMS.forEach(({ definition }) => say(definition, { ...TutorialText.values(classDef), wording: id }));
  }
});

test('exp has commas on the Level page', () => {
  const { currentState: state } = newRun('melee');
  const { player } = state;
  player.level = 60;
  player.levelCap = 100;
  player.difficulty = 3;
  player.inventory.add('core3', 50);
  const definition = CHARACTER_TABS.find(({ id }) => id === 'level');
  const tab = new definition.tab(definition);
  tab.onOpen({ player, state });
  assert.match(tab.selectionInfo(player, state).text, /\d,\d{3}/);
  assert.doesNotMatch(tab.selectionInfo(player, state).text, /\d{4}/);
});
