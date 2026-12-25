import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run, storage } from './helpers/headless.mjs';
import { JOURNEY_NAMES } from '../data/menuText.js';
import { CLASSES, getClass } from '../data/classes.js';
import { CLASS_LOOKS } from '../data/classLooks.js';
import { GLOSSARY_TERMS } from '../data/glossary.js';
import { GUIDE_MOMENTS } from '../data/guide.js';
import { LOADING_TIPS } from '../data/loading.js';
import { TUTORIAL_LESSONS } from '../data/tutorial.js';
import { LessonList } from '../tutorial/LessonList.js';
import { TutorialHub } from '../tutorial/TutorialHub.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Game } from '../Game.js';

const HIDDEN = /\bmoons?\b|moonl|crescent|unbroken|zanshin|unseen|petals?\b|\bsense|flicker|perfect parry|moon draw|\bscroll\b|training yard|one breath|four cuts|\bhard\b.*class|\?\?\?/i;
const OWN = /ronin|katana|duelist|blademaster|kensei/i;

const recorded = () => {
  const words = new Set();
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const note = (text) => { words.add(String(text)); };
  const spy = new Proxy(context, { get: (target, key) => (key === 'fillText' || key === 'strokeText' ? note : target[key]), set: () => true });
  canvas.getContext = (kind) => (kind === '2d' ? spy : null);
  storage.clear();
  const game = new Game(canvas);
  game.loading.instant = true;
  game.start();
  return { game, words };
};

const look = (game, seconds = 0.5) => {
  for (let time = 0; time < seconds; time += 0.1) {
    run(game, 0.1);
    game.render();
  }
};

const strings = (value) => {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
};

const visit = (simple) => {
  const { game, words } = recorded();
  game.tutorialProgress.simpleMode = simple;
  look(game);
  game.changeState('ClassSelect');
  const select = game.currentState;
  for (let page = 0; page < CLASSES.length; page++) {
    for (const card of select.cards) {
      Object.assign(game.input.mouse, { x: card.x + card.width / 2, y: card.y + card.height / 2 });
      look(game, 0.3);
    }
    press(game, 'ArrowRight');
    look(game, 0.6);
  }
  select.choose('katana');
  look(game);
  game.changeState('NameJourney', { classId: 'katana', slot: 1 });
  look(game);
  game.changeState('TutorialHub', { returnTo: 'menu', classId: 'melee' });
  const { hub } = game.currentState;
  for (let index = 0; index < CLASSES.length + 1; index++) {
    look(game, 0.2);
    Object.assign(game.input.mouse, { x: hub.classButton.x + hub.classButton.width / 2, y: hub.classButton.y + hub.classButton.height / 2 });
    press(game, 'Mouse0');
    look(game, 0.2);
    game.input.mouse.buttons.clear();
  }
  hub.page = 'glossary';
  look(game);
  return { words: [...words], hub };
};

test('the menus show the class like any other and hint at nothing', () => {
  for (const simple of [false, true]) {
    const { words } = visit(simple);
    assert.ok(words.length > 100, 'the screens were drawn');
    assert.ok(words.some((word) => /ronin/i.test(word)), 'the card is shown');
    assert.deepEqual(words.filter((word) => HIDDEN.test(word) && !JOURNEY_NAMES.some((name) => word.includes(name))), []);
  }
});

test('the card has everything the other cards have', () => {
  const classDef = getClass('katana');
  for (const other of CLASSES) {
    for (const key of ['name', 'weapon', 'range', 'spaceSkill', 'focus']) assert.equal(typeof classDef[key], typeof other[key], key);
    assert.ok(classDef.paths.every(({ name, focus, next }) => name && focus.role.standard && focus.text.simple && next.name));
  }
  assert.ok(Object.keys(CLASS_LOOKS).length > 0);
});

test('the card draws a plain figure and says nothing good about the class', () => {
  const { card, focus, paths, spaceSkill } = getClass('katana');
  assert.ok(card.figure.look.over.length > 0);
  assert.deepEqual(Object.keys(card.looks), ['duelist', 'blademaster', 'kensei']);
  for (const text of strings([focus, paths.map(({ focus: path }) => path), spaceSkill])) assert.ok(!/fast|quick|swift|strong|sharp|powerful|high|master/i.test(text), text);
});

test('the lessons in the menu never offer the class and never name it', () => {
  const { game } = recorded();
  const hub = new TutorialHub(game.tutorialProgress);
  const { x, y, width, height } = hub.classButton;
  const offered = new Set();
  for (let index = 0; index < CLASSES.length * 2; index++) {
    offered.add(hub.classId);
    Object.assign(game.input.mouse, { x: x + width / 2, y: y + height / 2 });
    game.input.pressed.push({ code: 'Mouse0', time: 0 });
    hub.handleInput(game.input);
    game.input.endTick();
  }
  assert.deepEqual([...offered].sort(), CLASSES.filter(({ ownGuide }) => !ownGuide).map(({ id }) => id).sort());
  for (const classDef of CLASSES.filter(({ ownGuide }) => !ownGuide)) {
    for (const lesson of LessonList.for(classDef.id)) {
      const texts = strings([lesson.title, ...lesson.steps.map(({ title, text, hint }) => [title, text, hint])]).map((text) => TutorialText.format(text, TutorialText.values(classDef)));
      assert.deepEqual(texts.filter((text) => OWN.test(text) || /moon draw|perfect parry|unbroken/i.test(text)), [], lesson.id);
    }
  }
});

test('glossary, loading tips and the normal guide hold no hint', () => {
  for (const text of [GLOSSARY_TERMS, LOADING_TIPS].flatMap(strings)) assert.ok(!HIDDEN.test(text), text);
  const values = TutorialText.values(getClass('katana'));
  for (const { id, pages } of GUIDE_MOMENTS) {
    for (const entry of pages.flatMap(({ title, text }) => [title, text]).filter(Boolean)) {
      for (const simple of [false, true]) assert.ok(!HIDDEN.test(TutorialText.pick(entry, simple, values)), id);
    }
  }
});

test('lessons opened during a run of this class use plain words', () => {
  const classDef = getClass('katana');
  const values = TutorialText.values(classDef);
  const lessons = LessonList.for('katana');
  assert.ok(lessons.length < TUTORIAL_LESSONS.length);
  assert.deepEqual(lessons.map(({ number }) => number), lessons.map((_, index) => index + 1));
  for (const lesson of lessons) {
    assert.ok(lesson.steps.length > 0, lesson.id);
    for (const step of lesson.steps) {
      for (const simple of [false, true]) {
        const shown = [step.title, step.text, step.hint].filter(Boolean).map((text) => TutorialText.pick(text, simple, values));
        assert.deepEqual(shown.filter((text) => HIDDEN.test(text)), [], `${lesson.id}: ${step.title?.standard}`);
        assert.ok(shown.every((text) => !text.includes('undefined')), shown.join(' | '));
      }
    }
  }
});
