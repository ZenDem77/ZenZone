import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { allOnScreen, handsOn } from './helpers/fingers.mjs';
import { CLASSES } from '../data/classes.js';
import { PATCH_NOTES } from '../data/patchNotes.js';
import { PATCH_NOTES_VIEW } from '../data/patchNotesView.js';
import { KEYBOARD_WORDS } from '../data/touchWords.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { PatchNews } from '../systems/PatchNews.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { NotesRail } from '../ui/notes/NotesRail.js';
import { PatchVersions } from '../tools/PatchVersions.mjs';

const TICK = 1 / 60;
afterEach(() => {
  TouchMode.on = false;
  TouchMode.pressing = false;
  TouchTargets.clear();
});

const open = (phone, version = null) => {
  const game = newRun();
  TouchMode.on = phone;
  const hands = handsOn(game, phone);
  game.changeState('Menu');
  hands.show(1);
  const menu = game.currentState;
  assert.equal(menu.freshNotes, PatchNews.fresh);
  hands.tap(menu.notesButton);
  hands.show(0.5);
  assert.equal(game.currentStateName, 'PatchNotes');
  const state = game.currentState;
  if (version) {
    state.show(state.versions.findIndex((notes) => notes.version === version));
    hands.show(TICK);
  }
  return { game, menu, state, ...hands };
};

[false, true].forEach((phone) => {
  test(`the menu opens the patch notes, a category jumps and the red X closes them${phone ? ' on a phone' : ''}`, () => {
    const { game, menu, state, tap, show } = open(phone);
    allOnScreen(game, 'patch notes');
    const { sections } = state.notes;
    sections.forEach((_, index) => {
      tap(NotesRail.rect(index));
      show(1.5);
      assert.equal(state.section, index);
      assert.ok(Math.abs(state.scroll.at - state.scroll.clamp(state.page.anchors[index])) < 1);
    });
    tap(state.closeButton);
    assert.equal(game.currentStateName, 'Menu');
    assert.equal(menu.freshNotes, false);
  });
});

test('the page follows a finger, glides on after a flick and stops at both ends', () => {
  const { game, state } = open(true, '1.1.0');
  const { touch } = game.input;
  const from = { x: state.box.x + 200, y: 600 };
  const drag = (by, steps) => {
    for (let step = 1; step <= steps; step++) {
      touch.move(1, { x: from.x, y: from.y + (by * step) / steps });
      run(game, TICK);
    }
  };
  touch.start(1, from);
  drag(-300, 10);
  assert.ok(Math.abs(state.scroll.at - 300) < 1, `${state.scroll.at}`);
  touch.end(1);
  run(game, 0.5);
  assert.ok(state.scroll.at > 330);
  touch.start(1, from);
  drag(5000, 10);
  touch.end(1);
  run(game, 1);
  assert.equal(state.scroll.at, 0);
  assert.equal(game.currentStateName, 'PatchNotes');
});

test('the wheel, the keys and a held mouse scroll the page', () => {
  const { game, state } = open(false, '1.1.0');
  game.input.wheel = 200;
  run(game, TICK);
  assert.equal(state.scroll.at, 200);
  game.input.keysDown.add('ArrowDown');
  run(game, 0.5);
  game.input.keysDown.delete('ArrowDown');
  assert.ok(state.scroll.at > 400);
  game.input.wheel = 1e6;
  run(game, TICK);
  assert.equal(state.scroll.at, state.scroll.most);
  assert.equal(state.section, state.notes.sections.length - 1);
});

test('arrows turn between versions only when there are more than one', () => {
  const { state, tap, key } = open(false);
  const [now] = state.versions;
  state.versions = [now];
  state.show(0);
  assert.deepEqual(state.arrows, []);
  state.versions = [{ ...now, version: '1.2.0' }, now];
  state.show(0);
  tap(state.olderButton);
  assert.equal(state.notes.version, now.version);
  tap(state.olderButton);
  assert.equal(state.notes.version, now.version);
  key('ArrowRight');
  assert.equal(state.notes.version, '1.2.0');
});

test('versions are newest first and every section is filled and has an icon', () => {
  const versions = PATCH_NOTES.map(({ version }) => version);
  assert.deepEqual(versions, [...versions].sort(PatchVersions.compare).reverse());
  for (const { sections } of PATCH_NOTES) for (const { id, entries } of sections) {
    assert.ok(PATCH_NOTES_VIEW.icons[id] && entries.length > 0, id);
  }
});

test('a version branch without notes is reported, older ones are not', () => {
  const branches = ['main', 'v1.0.9', 'v1.1.0', 'origin/v1.2.0', 'v1.2.0', 'Online-v1.0.0'];
  assert.deepEqual(PatchVersions.missing(branches, [{ version: '1.1.0' }]), ['1.2.0']);
});

test('the Assassin is in the released game and in the notes of 1.1.0', () => {
  assert.ok(ClassSystem.shown(true).some(({ id }) => id === 'dagger'));
  const { sections } = PATCH_NOTES.find(({ version }) => version === '1.1.0');
  const [entry] = sections.find(({ id }) => id === 'classes').entries;
  assert.deepEqual([entry.class, entry.tag], ['dagger', 'New Class']);
  assert.equal(sections.flatMap(({ entries }) => entries).filter((one) => one.class === 'dagger').length, 1);
  assert.doesNotMatch([entry.text, ...entry.points].join(' '), /\bbar\b|\blinks?\b|last second|combo|snap|shackle|zen\b/i);
});

test('the notes name no secrets and no keys', () => {
  const text = JSON.stringify(PATCH_NOTES);
  const hidden = CLASSES.filter(({ finished = true }) => !finished);
  const names = hidden.flatMap(({ name, paths }) => [name, ...paths.flatMap((path) => [path.name, path.next.name, ...path.finals.map((final) => final.name)])]);
  for (const secret of [...names, 'Kiyo', 'python', 'Stillness', 'All Four', 'World Cut', 'true ending']) assert.ok(!text.includes(secret), secret);
  for (const { sections } of PATCH_NOTES) for (const { entries } of sections) for (const entry of entries) {
    for (const words of [entry.text ?? '', ...(entry.points ?? []), ...(entry.changes ?? []).flat()]) assert.ok(!KEYBOARD_WORDS.test(words), words);
    assert.ok(!hidden.some(({ id }) => id === entry.class));
  }
});
