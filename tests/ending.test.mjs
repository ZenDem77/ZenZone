import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { layWeaponDown, readyForEnding, reachMercy, until } from './helpers/adventure.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { BossIntro } from '../cinematics/BossIntro.js';
import { EndingDirector } from '../cinematics/ending/EndingDirector.js';
import { ENDING_SCENES, ENDING_TEXT } from '../data/ending.js';
import { EXPRESSIONS } from '../data/expressions.js';
import { SMILING_FACES, ZEN_FACES } from '../data/zenFaces.js';
import { ZEN_LINES } from '../data/zenLines.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const win = ({ game, boss, player }) => {
  boss.skills?.clear?.();
  player.guard(game.clock, Infinity);
  if (boss.ultimate) boss.ultimate.used = true;
  boss.hp = 1;
  DamageSystem.deal(null, boss, { clock: game.clock, flat: 1e7 });
  run(game, 0.05);
  assert.equal(boss.alive, false);
};

const facesIn = (value) => (typeof value === 'string' ? [value] : Object.values(value).flatMap(facesIn));

test('Zen has no smile before the ending', () => {
  const { peace, ...rest } = ZEN_FACES;
  for (const id of facesIn(rest)) {
    assert.ok(EXPRESSIONS[id], id);
    assert.ok(!SMILING_FACES.includes(id), id);
    assert.equal(EXPRESSIONS[id].mouth, 'flat');
  }
  for (const difficulty of [1, 2, 3]) {
    const { game, boss, player } = zenRoom(difficulty);
    player.guard(game.clock, Infinity);
    for (let i = 0; i < 25 * 60; i++) {
      if (i === 12 * 60) boss.hp = boss.maxHp * 0.45;
      if (i % 50 === 0) press(game, 'Mouse0');
      game.update();
      assert.equal(EXPRESSIONS[boss.expression.id].mouth, 'flat', boss.expression.id);
    }
  }
});

test('he closes his eyes and turns away when the player falls', () => {
  const { game, boss, player } = zenRoom(1);
  player.hp = 0;
  let turned = false;
  const toward = Math.atan2(player.y - boss.y, player.x - boss.x);
  const { x, y } = boss;
  until(game, () => { turned ||= boss.expression.id === ZEN_FACES.mourning && Math.cos(boss.angle - toward) < 0.5; return turned; }, 2);
  assert.ok(turned);
  assert.ok(until(game, () => Math.hypot(boss.x - x, boss.y - y) > 30 || game.currentStateName === 'End', 4));
  assert.ok(until(game, () => game.currentStateName === 'End', 6));
});

test('his lines play once for each difficulty, and rematch lines take turns', () => {
  const { game } = zenRoom(1);
  const journey = game.run;
  journey.story.heard.length = 0;
  assert.equal(BossIntro.linesFor(journey), ZEN_LINES.intro[1]);
  assert.equal(BossIntro.linesFor(journey), null);
  journey.story.ended = true;
  const [first, second] = ZEN_LINES.rematch;
  assert.deepEqual([1, 2, 3].map(() => BossIntro.linesFor(journey)), [first, second, first]);
});

test('the half HP line plays once on Apex and never on other difficulties', () => {
  for (const [difficulty, expected] of [[2, false], [3, true]]) {
    const { game, state, boss, player } = zenRoom(difficulty);
    player.guard(game.clock, Infinity);
    if (boss.ultimate) boss.ultimate.used = true;
    boss.hp = boss.maxHp * 0.45;
    let starts = 0;
    let last = null;
    for (let i = 0; i < 20 * 60; i++) {
      game.update();
      if (state.plea && state.plea !== last) starts++;
      last = state.plea;
    }
    assert.equal(starts, expected ? 1 : 0);
  }
});

test('the true ending needs Apex, the name and the finished story', () => {
  const cases = [
    { difficulty: 3, named: true, story: true, ending: true },
    { difficulty: 3, named: false, story: true, step: 'pages' },
    { difficulty: 3, named: true, story: false, step: 'pages' },
    { difficulty: 2, named: true, story: true, next: 'Crossing' },
  ];
  for (const { difficulty, named, story, ending = false, step = null, next = 'End' } of cases) {
    const visit = zenRoom(difficulty);
    const { game, state } = visit;
    readyForEnding(game, { named, story });
    game.run.keepsakes.push('matt');
    if (ending) {
      reachMercy(visit);
      layWeaponDown(visit);
    } else {
      win(visit);
    }
    assert.equal(state.ending !== null, ending);
    assert.equal(game.run.story.ended, ending);
    assert.equal(game.run.keepsakes.includes('zen'), ending);
    assert.ok(until(game, () => game.currentStateName === next, 100));
    if (next === 'End') assert.equal(game.currentState.storyStep?.id ?? null, step);
    game.render();
  }
});

test('closing the game during the ending loses nothing', () => {
  const visit = zenRoom(3);
  const { game, state } = visit;
  readyForEnding(game);
  reachMercy(visit);
  layWeaponDown(visit);
  const crystals = game.run.player.inventory.serialize();
  assert.ok(until(game, () => state.ending.id === 'laugh', 10));
  game.exitRun(false);
  game.continueRun(1);
  assert.equal(game.run.story.ended, true);
  assert.ok(game.run.bossesDefeated.includes(3));
  assert.deepEqual(game.run.keepsakes, ['zen']);
  assert.deepEqual(game.run.player.inventory.serialize(), crystals);
});

test('Enter skips one scene at a time', () => {
  const visit = zenRoom(3);
  const { game, state } = visit;
  readyForEnding(game);
  reachMercy(visit);
  game.run.story.morning = true;
  layWeaponDown(visit);
  const { ending } = state;
  for (const { id } of ENDING_SCENES.slice(0, -1)) {
    assert.equal(ending.id, id);
    run(game, 0.5);
    press(game, 'Enter');
    run(game, 0.05);
  }
  assert.equal(ending.id, 'title');
});

test('a broken or unsupported scene falls back to its next version', () => {
  const log = [];
  const scene = (name, { supported = true, breaks = null, ready = true } = {}) => class {
    static get supported() { return supported; }
    constructor() { this.age = 0; }
    prepare() { if (breaks === 'prepare') throw new Error(name); }
    get ready() { return ready; }
    start() { if (breaks === 'start') throw new Error(name); log.push(name); }
    update(dt) { if (breaks === 'update') throw new Error(name); this.age += dt; }
    render() { if (breaks === 'render') throw new Error(name); }
    skip() { this.age = 1; }
    get finished() { return this.age >= 0.1; }
    dispose() { log.push(`${name} gone`); }
  };
  const stage = { update() {}, stopSound() {} };
  const { warn } = console;
  console.warn = () => {};
  for (const breaks of ['prepare', 'start', 'update', 'render']) {
    log.length = 0;
    const director = new EndingDirector(stage, {
      scenes: [{ id: 'walk', versions: ['missing', 'none', 'slow', 'bad', 'good'] }, { id: 'lost', versions: ['none'] }, { id: 'end', versions: ['last'] }],
      classes: { none: scene('none', { supported: false }), slow: scene('slow', { ready: false }), bad: scene('bad', { breaks }), good: scene('good'), last: scene('last') },
    });
    for (let i = 0; i < 40 && !director.finished; i++) {
      director.update(1 / 60);
      director.render({ save() {}, restore() {} });
    }
    assert.ok(director.finished, breaks);
    assert.ok(log.includes('good') && log.includes('last'), breaks);
  }
  console.warn = warn;
});

test('the ending can be watched again from the save book and returns to the same page', () => {
  const visit = zenRoom(3);
  const { game } = visit;
  readyForEnding(game);
  game.run.story.ended = true;
  game.exitRun(true);
  game.changeState('SaveDetail', { slot: 1 });
  run(game, 0.2);
  const { book } = game.currentState;
  book.selectTab(book.indexOf('memories'));
  const before = SaveCopy(game);
  book.activeTab.request = 'ending';
  run(game, 1 / 60);
  assert.equal(game.currentStateName, 'Ending');
  assert.ok(until(game, () => game.currentStateName === 'SaveDetail', 100));
  assert.equal(game.currentState.book.activeTab.definition.id, 'memories');
  assert.deepEqual(SaveCopy(game), before);
});

const SaveCopy = () => globalThis.localStorage.getItem('zenzone.save.1');

test('after the ending he is calm, and his defeat plays as usual', () => {
  const visit = zenRoom(3);
  const { game, state, player } = visit;
  Object.assign(game.run.story, { ended: true, laidDown: true });
  game.changeState('BossRoom', { player });
  assert.equal(game.currentState.boss.peaceful, true);
  state.intro.finish(false);
  win({ game, boss: state.boss, player });
  assert.equal(state.ending, null);
  assert.equal(state.outro.playing, true);
});

test('a lesson opened from the pause menu keeps the last fight and the ending where they were', () => {
  const visit = zenRoom(3);
  const { game, state } = visit;
  readyForEnding(game);
  const visitLesson = () => {
    press(game, 'Escape');
    run(game, 0.1);
    assert.equal(state.paused, true);
    game.startLessonFromRun({ lessonId: 'moving' });
    run(game, 0.5);
    game.resumeSuspendedRun();
    assert.equal(game.currentState, state);
    press(game, 'Escape');
    run(game, 0.2);
    assert.equal(state.hubOpen, false);
    assert.equal(state.paused, true);
    press(game, 'Escape');
    run(game, 0.2);
    assert.equal(state.paused, false);
    game.render();
  };
  reachMercy(visit);
  const { mercy } = state;
  visitLesson();
  assert.equal(state.mercy, mercy);
  layWeaponDown(visit);
  run(game, 1);
  const { id, scene } = state.ending;
  const { time } = scene;
  visitLesson();
  assert.equal(state.ending.id, id);
  assert.equal(state.ending.scene, scene);
  assert.ok(scene.time > time);
  assert.ok(until(game, () => game.currentStateName === 'End', 110));
  assert.equal(game.run.story.morning, true);
});
