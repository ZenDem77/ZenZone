import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { CLASSES, getClass } from '../data/classes.js';
import { GUIDE_MOMENTS } from '../data/guide.js';
import { KEYBOARD_WORDS } from '../data/touchWords.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { SkillPages } from '../systems/SkillPages.js';
import { TouchMode } from '../systems/TouchMode.js';
import { LessonList } from '../tutorial/LessonList.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { SkillCluster } from '../ui/SkillCluster.js';

const plain = document.querySelector;
afterEach(() => {
  TouchMode.on = false;
  document.querySelector = plain;
});

const release = () => { document.querySelector = (selector) => (selector === 'meta[name="release"]' ? {} : null); };
const stages = () => getClass('dagger').paths.flatMap(ClassSystem.branchStages);
const strings = (value) => {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.entries(value).filter(([key]) => !['type', 'color', 'colors', 'id', 'cast', 'scene', 'solid'].includes(key)).flatMap(([, child]) => strings(child)) : [];
};
const spoken = () => {
  const { focus, spaceSkill, paths } = getClass('dagger');
  const parts = stages().flatMap(({ name, passive, skill, ultimate, extras }) => [name, ...[passive, skill, ultimate, ...Object.values(extras ?? {})].filter(Boolean).flatMap(({ name: called, text, label }) => [called, text, label])]);
  return [focus, spaceSkill, ...parts, ...paths[0].minors.flatMap(({ name, text }) => [name, text])].flatMap(strings);
};

test('a released game does not show the class yet, and a save with it still opens', () => {
  const ids = (released) => ClassSystem.shown(released).map(({ id }) => id);
  assert.deepEqual(ids(false), CLASSES.map(({ id }) => id));
  assert.equal(CLASSES.at(-1).id, 'dagger');
  assert.deepEqual(ids(true), ids(false).filter((id) => id !== 'dagger' || getClass('dagger').finished));
  const hidden = getClass('dagger').finished !== true;
  const game = newRun('dagger');
  game.exitRun(true);
  release();
  game.changeState('ClassSelect');
  const state = game.currentState;
  state.showGroup('advanced');
  assert.equal(state.classes.some(({ id }) => id === 'dagger'), !hidden);
  for (let index = 0; index < 9; index++) state.step(1);
  run(game, 0.2);
  game.render();
  assert.equal(state.classDef.id === 'dagger', !hidden);
  assert.equal(SaveSystem.load(1).classId, 'dagger');
  assert.equal(game.continueRun(1), true);
  assert.equal(game.run.player.classDef.id, 'dagger');
});

test('Class Select says what the class does and hides what players should find out', () => {
  const { focus, group, ownGuide, spaceSkill } = getClass('dagger');
  assert.equal(group, 'advanced');
  assert.equal(ownGuide, true);
  assert.equal(focus.strengths.length, 4);
  const said = [focus, spaceSkill].flatMap(strings).join(' ');
  for (const wanted of [/one enemy|one target/i, /far away/i, /double/i, /no cooldown|always ready/i, /everyone|everybody/i]) assert.match(said, wanted);
  assert.doesNotMatch(said, /\bbar\b|\blinks?\b|last second|combo|row|snap|last link|shackle|zen\b/i);
});

test('the texts of the path keep the secrets the guide is there for', () => {
  const texts = spoken().join('\n');
  assert.doesNotMatch(texts, /shadows? (?:fills?|loads?|charges?)|wait until|twice as hard|turns white|combos? make|stronger with|even zen|best order/i);
  assert.match(strings(stages().at(-1).ultimate.text).join(' '), /Last Link/);
});

test('every step has a name, an icon and texts in both versions, and none compares classes', () => {
  const others = CLASSES.filter(({ id }) => id !== 'dagger').flatMap(({ name, paths }) => [name, ...paths.flatMap(ClassSystem.branchStages).map((stage) => stage.name)]);
  for (const text of spoken()) for (const name of others) assert.ok(!new RegExp(`\\b${name}\\b`).test(text), `${name}: ${text}`);
  for (const text of spoken()) assert.doesNotMatch(text, /than (?:any|other|the other)|unlike|other classes/i);
  const [first, second, last] = stages();
  for (const { name, glyph } of [first, second, last.ultimate]) assert.ok(name && glyph?.length > 0, name);
  for (const holder of [first.passive, second.skill, last.ultimate, ...Object.values(second.extras)]) {
    assert.ok(holder.name && holder.text.standard && holder.text.simple, holder.name);
    if (/\b[EQ]\b|Space|[Cc]lick/.test(holder.text.standard)) assert.ok(holder.text.touch.standard && holder.text.touch.simple, holder.name);
  }
});

test('no text of the class names a key on a phone', () => {
  TouchMode.on = true;
  const classDef = getClass('dagger');
  const values = TutorialText.values(classDef);
  const moments = GUIDE_MOMENTS.flatMap(({ pages }) => pages.flatMap(({ title, text }) => [title, text]));
  const lessons = LessonList.for('dagger').flatMap(({ steps }) => steps.flatMap(({ title, text, hint }) => [title, text, hint]));
  const own = [classDef.focus.role, classDef.focus.text, ...classDef.focus.strengths, ...stages().flatMap(({ passive, skill, ultimate, extras }) => [passive, skill, ultimate, ...Object.values(extras ?? {})].filter(Boolean).map(({ text }) => text))];
  for (const entry of [...moments, ...lessons, ...own].filter(Boolean)) {
    for (const simple of [false, true]) {
      const said = TutorialText.pick(entry, simple, values);
      assert.doesNotMatch(said, KEYBOARD_WORDS, said);
      assert.doesNotMatch(said, /undefined|NaN/, said);
    }
  }
});

test('the Skills page shows the numbers the class really has', () => {
  const { player } = newRun('dagger').currentState;
  player.setPath(['shadowbound', 'stormbound', 'umbra'], 4);
  const pages = SkillPages.of(player);
  const part = (slot, id) => pages.find((page) => page.slot === slot).parts.find((entry) => entry.id === id);
  const value = (slot, id, label) => part(slot, id).rows.find((row) => row.label === label).value;
  assert.equal(value('attack', 'string', 'Cuts 1, 2, 3'), '40% each');
  assert.equal(value('heavy', 'charge', 'No link: damage'), '50%');
  assert.deepEqual(['spark', 'surge', 'bolt'].map((id) => value('heavy', id, 'Damage')), ['100%', '210%', '400%']);
  assert.equal(part('defend', 'guard').name, 'Chain Guard');
  assert.equal(part('skill', 'shackle').name, 'Shackle');
  assert.equal(part('ultimate', 'nowhere').name, 'Nowhere to Run');
});

test('the buttons show the marks of the class at every step', () => {
  const game = newRun('dagger');
  const { player } = game.currentState;
  const cluster = new SkillCluster();
  for (const slot of ['dash', 'attack', 'defend']) assert.ok(cluster.glyph(slot, player) === player.classDef.skillGlyphs[slot], slot);
  player.setPath(['shadowbound', 'stormbound', 'umbra']);
  assert.ok(cluster.glyph('skill', player)?.length > 0);
  assert.ok(cluster.glyph('ultimate', player)?.length > 0);
  assert.ok(cluster.glyph('skill', player) !== cluster.glyph('ultimate', player));
});
