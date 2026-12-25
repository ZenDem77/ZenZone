import test from 'node:test';
import assert from 'node:assert/strict';
import { graphics, press, run } from './helpers/headless.mjs';
import { fakeGl } from './helpers/fakeGl.mjs';
import { layWeaponDown, reachMercy, readyForEnding, until } from './helpers/adventure.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { EndingStage } from '../cinematics/ending/EndingStage.js';
import { MorningPlay } from '../cinematics/morning/MorningPlay.js';
import { MorningScene } from '../cinematics/morning/MorningScene.js';
import { MorningSet } from '../cinematics/morning/MorningSet.js';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { MORNING } from '../data/morning/script.js';
import { SOLID_MORNING } from '../data/morning/solid.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';
import { StoryLog } from '../world/StoryLog.js';

const context = {};
['save', 'restore', 'drawImage', 'translate', 'scale', 'fillRect'].forEach((name) => { context[name] = () => {}; });
const looks = CLASSES.flatMap(({ id, paths }) => [
  { id, path: [] },
  ...paths.flatMap(({ id: first, next, finals }) => [[first], [first, next.id], ...finals.map((final) => [first, next.id, final.id])].map((path) => ({ id, path }))),
]);
const withGl = (action) => {
  const made = [];
  graphics.make = () => made[made.push(fakeGl()) - 1];
  try {
    action(made);
  } finally {
    graphics.make = () => null;
  }
};
const prepare = (set, game) => set.steps(game, game.run).forEach((step) => {
  for (let i = 0; i < 50 && step() === LoadingScreen.WAIT; i++);
});
const stageFor = (game, set, armed = false) => new EndingStage({ classId: game.run.classId, path: game.run.player.path, run: game.run, armed, morning: set, sound() {}, startSound() {}, stopSound() {} });
const left = (gl) => [...gl.fake.living].filter(([, count]) => count !== 0);
const quietly = (action) => {
  const { warn } = console;
  console.warn = () => {};
  try {
    action();
  } finally {
    console.warn = warn;
  }
};
const lastWin = (story = {}) => {
  const visit = zenRoom(3);
  readyForEnding(visit.game);
  Object.assign(visit.game.run.story, story);
  return visit;
};
const rematch = (story) => {
  const visit = lastWin({ ended: true, laidDown: true, ...story });
  const { game, state, player } = visit;
  game.changeState('BossRoom', { player });
  state.intro.finish(false);
  player.guard(game.clock, Infinity);
  if (state.boss.ultimate) state.boss.ultimate.used = true;
  DamageSystem.deal(null, state.boss, { clock: game.clock, flat: 1e7 });
  run(game, 0.05);
  assert.ok(until(game, () => state.ending, 15));
  return visit;
};
const enterThrough = ({ game, state }) => {
  for (let i = 0; i < 8 && state.ending; i++) {
    press(game, 'Enter');
    run(game, 0.4);
  }
};

test('the first true ending cannot be skipped and is remembered only at its end', () => {
  const visit = lastWin();
  const { game, state } = visit;
  reachMercy(visit);
  layWeaponDown(visit);
  enterThrough(visit);
  assert.equal(state.ending.id, 'fall');
  assert.ok(until(game, () => state.ending?.id === 'morning', 40));
  enterThrough(visit);
  assert.equal(state.ending.id, 'morning');
  assert.equal(game.run.story.morning, false);
  assert.ok(until(game, () => game.currentStateName === 'End', 70));
  assert.equal(game.run.story.morning, true);
});

test('a save that saw the old ending gets the morning once without a skip, then with one', () => {
  const old = rematch({ morning: false });
  assert.equal(old.state.ending.id, 'morning');
  enterThrough(old);
  assert.equal(old.state.ending.id, 'morning');
  assert.ok(until(old.game, () => old.game.currentStateName === 'End', 60));
  assert.equal(old.game.run.story.morning, true);
  const seen = rematch({ morning: true });
  assert.equal(seen.state.ending.stage.hero.unarmed, false);
  enterThrough(seen);
  assert.ok(until(seen.game, () => seen.game.currentStateName === 'End', 2));
});

test('Esc and leaving the window pause the ending, sound included', () => {
  const visit = rematch({ morning: false });
  const { game, state } = visit;
  run(game, 3);
  for (const stop of [() => press(game, 'Escape'), () => state.loseFocus()]) {
    stop();
    run(game, 0.1);
    assert.equal(state.paused, true);
    assert.equal(state.holdsScore, true);
    assert.deepEqual(state.beds, {});
    const { time } = state.ending.scene;
    run(game, 2);
    game.render();
    assert.equal(state.ending.scene.time, time);
    press(game, 'Escape');
    run(game, 0.5);
    assert.equal(state.paused, false);
    assert.ok(state.ending.scene.time > time);
  }
});

test('the save remembers the morning, and older saves have not seen it', () => {
  const log = new StoryLog({ ended: true });
  assert.equal(log.morning, false);
  log.morning = true;
  assert.equal(new StoryLog(log.serialize()).morning, true);
});

test('the tracks stay out of the way until the hero walks down', () => {
  assert.equal(MorningPlay.companion(3).shown, false);
  assert.ok(MorningPlay.prints(11).second <= MORNING.prints.from);
  assert.ok(MorningPlay.prints(37.4).second > MORNING.prints.from + 5);
});

test('every look draws in 3D and leaves nothing on the graphics card', () => {
  const { game } = lastWin();
  for (const { id, path } of looks) {
    withGl((made) => {
      game.exitRun(false);
      game.startRun(id, 1);
      game.run.player.path = path;
      const set = new MorningSet();
      prepare(set, game);
      assert.equal(set.trouble, null, `${id} ${path}: ${set.trouble?.stack}`);
      assert.equal(set.ready, true);
      const { view } = stageFor(game, set, path.length % 2 === 0);
      for (let time = 0; time < 60; time += 1.7) view.render(context, time);
      assert.equal(view.version, 'solid');
      set.free();
      assert.deepEqual(left(made[0]), []);
    });
  }
});

test('the 2D version carries on from the same moment when the 3D stops', () => {
  const { game } = lastWin();
  for (const fail of [(set, gl) => { gl.fake.lost = true; }, (set) => { set.picture.render = () => { throw new Error('stopped'); }; }]) {
    withGl((made) => {
      const set = new MorningSet();
      prepare(set, game);
      const { view } = stageFor(game, set);
      const times = [];
      const { render } = view.flat;
      view.flat.render = (ctx, time) => { times.push(time); render.call(view.flat, ctx, time); };
      view.render(context, 20);
      assert.deepEqual(times, []);
      fail(set, made[0]);
      quietly(() => [20.1, 20.2].forEach((time) => view.render(document.createElement('canvas').getContext('2d'), time)));
      assert.deepEqual(times, [20.1, 20.2]);
      set.free();
    });
  }
});

test('without WebGL or on a slow device the 2D version plays', () => {
  const { game } = lastWin();
  const none = new MorningSet();
  prepare(none, game);
  assert.equal(none.ready, false);
  withGl((made) => {
    const slow = new MorningSet();
    const { timeOf } = game;
    game.timeOf = (action) => { action(); return 1; };
    prepare(slow, game);
    game.timeOf = timeOf;
    assert.equal(slow.ready, false);
    assert.deepEqual(left(made[0]), []);
  });
});

test('a slower device keeps the 3D with a simpler picture', () => {
  const { game } = lastWin();
  const { levels } = SOLID_MORNING;
  withGl((made) => {
    const set = new MorningSet();
    const { timeOf } = game;
    game.timeOf = (action) => { action(); return levels.indexOf(set.picture.level) < levels.length - 1 ? 1 : 0; };
    prepare(set, game);
    game.timeOf = timeOf;
    assert.equal(set.ready, true);
    assert.equal(set.picture.level, levels.at(-1));
    assert.equal(set.sharpness, 1);
    const { view } = stageFor(game, set);
    for (let time = 0; time < 60; time += 3) view.render(context, time);
    assert.equal(view.version, 'solid');
    set.free();
    assert.deepEqual(left(made[0]), []);
  });
});

test('the picture starts as sharp as the screen can show', () => {
  const { levels } = SOLID_MORNING;
  assert.equal(MorningSet.firstLevel(1), levels.find(({ size }) => size === 1.5));
  assert.equal(MorningSet.firstLevel(3), levels[0]);
  const set = new MorningSet();
  set.picture = { lost: false, level: { size: 1.5 } };
  [[1, 1], [1.25, 1.25], [3, 1.5], [0.5, 1]].forEach(([scale, sharp]) => {
    set.scale = scale;
    assert.equal(set.sharpness, sharp);
  });
});

test('a sharper canvas keeps the mouse in place and goes back after the ending', () => {
  const visit = rematch({ morning: false });
  const { game, state } = visit;
  const { width, height } = CONFIG.canvas;
  Object.defineProperty(state.morning, 'sharpness', { configurable: true, get: () => 1.5 });
  run(game, 0.1);
  assert.deepEqual([game.canvas.width, game.canvas.height], [width * 1.5, height * 1.5]);
  game.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width, height });
  game.input.updateMouse({ clientX: width / 2, clientY: height / 4 });
  assert.deepEqual([game.input.mouse.x, game.input.mouse.y], [width / 2, height / 4]);
  game.changeState('Menu');
  assert.deepEqual([game.canvas.width, game.canvas.height], [width, height]);
});

test('every footstep sounds when its print lands, and nothing in the scene jumps', () => {
  const steps = MorningPlay.steps();
  assert.ok(steps.length > 12);
  steps.forEach(({ time, at }) => {
    assert.ok(time < MORNING.duration);
    assert.ok(Math.abs(MorningPlay.hero(time).at[2] - at[2]) < 0.1, `${time}`);
  });
  const heard = [];
  const scene = new MorningScene({ sound: (name) => heard.push(name), startSound() {}, stopSound() {} });
  scene.cues.forEach(([, play]) => play());
  assert.equal(heard.filter((name) => name === 'morningStep').length, steps.length);
  for (let time = MORNING.hero.along[0][0]; time < 60; time += 1 / 60) {
    const [before, after] = [MorningPlay.hero(time), MorningPlay.hero(time + 1 / 60)];
    ['yaw', 'pitch', 'wind', 'rise'].forEach((part) => assert.ok(Math.abs(after[part] - before[part]) < 0.2, `${part} at ${time}`));
  }
});
