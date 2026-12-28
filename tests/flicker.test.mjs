import test from 'node:test';
import assert from 'node:assert/strict';
import { bossRoom } from './helpers/bossRoom.mjs';
import { BLADEMASTER, KENSEI, aim, arena, flicker, foe, hold, lost, release, wait } from './helpers/ronin.mjs';
import { FLICKER_SCENE } from '../data/katana/flicker.js';
import { MOON } from '../data/katana/moon.js';
import { SOUNDS } from '../data/sounds.js';
import { FlickerScene } from '../cinematics/flicker/FlickerScene.js';
import { SceneMode } from '../systems/SceneMode.js';

const near = (actual, expected, message = '', slack = 0.02) => assert.ok(Math.abs(actual - expected) <= slack, `${message} ${actual} != ${expected}`);
const start = (setup) => {
  setup.player.pathSkill.use(setup.game.clock, setup.state, { x: 0, y: 0 });
  return setup.state.ultimateScene;
};

test('Flicker stops the fight for 1.7s, and for 0.8s when it is used again within 5s', () => {
  const setup = arena(BLADEMASTER);
  const { player, game } = setup;
  foe(setup, 100);
  const clock = game.clock;
  const first = flicker(setup);
  assert.equal(first.kind, 'full');
  near(first.duration, 1.7, 'the whole scene');
  near(first.beats.cut - first.beats.slow, 0.55, 'slow motion');
  assert.equal(game.clock, clock, 'no time passes in the fight');
  player.pathSkill.readyAt = game.clock;
  const again = flicker(setup);
  assert.equal(again.kind, 'quick');
  near(again.duration, 0.8, 'the short version');
  near(again.beats.cut - again.beats.slow, 0.2, 'short slow motion');
  wait(setup, FLICKER_SCENE.again + 0.1);
  player.pathSkill.readyAt = game.clock;
  assert.equal(flicker(setup).kind, 'full');
});

test('the damage, the moon and the numbers arrive together when the blade clicks home', () => {
  const setup = arena(BLADEMASTER);
  const { player, moon } = setup;
  const enemy = foe(setup, 100);
  const from = player.x;
  const scene = start(setup);
  wait(setup, scene.beats.click - 0.03);
  assert.equal(lost(setup, enemy), 0);
  assert.equal(moon.points, 0);
  assert.ok(player.x > from + 200, 'he already stands behind them');
  wait(setup, 0.06);
  near(lost(setup, enemy), 1.1, 'one hit', 1e-6);
  assert.equal(moon.points, MOON.gains.flicker);
  assert.ok(player.pathSkill.cooldownRemaining(setup.game.clock) > 13);
});

test('every picture of both versions draws in all directions, with and without enemies', () => {
  [[300, 0], [0, -300], [-220, 160], [10, 300]].forEach(([x, y], index) => {
    const setup = arena(index % 2 ? KENSEI : BLADEMASTER, { minors: 4 });
    const { game, player, state } = setup;
    aim(setup, x, y);
    for (let i = 0; i < index * 3; i++) foe(setup, 60 + i * 24, (i % 3) * 40 - 40, { tier: ['common', 'elite', 'legend'][i % 3] });
    ['full', 'quick'].forEach((kind) => {
      player.pathSkill.readyAt = game.clock;
      const scene = start(setup);
      assert.equal(scene.kind, kind);
      while (state.ultimateScene) {
        game.render();
        wait(setup, 1 / 30);
      }
    });
  });
});

test('a held heavy attack keeps its charge through Flicker, and keys pressed at the end still count', () => {
  const setup = arena(BLADEMASTER, { moon: 6 });
  const { player, game, state } = setup;
  hold(setup);
  wait(setup, 0.6);
  assert.ok(player.heavy.charging);
  const scene = start(setup);
  assert.ok(scene);
  wait(setup, scene.duration + 0.05);
  assert.equal(state.ultimateScene, null);
  assert.ok(player.heavy.charging, 'the charge is still there');
  release(setup);
  wait(setup, 0.5);
  player.pathSkill.readyAt = game.clock;
  const second = start(setup);
  wait(setup, second.duration - 0.1);
  game.input.pressed.push({ code: 'Mouse2', time: game.clock });
  const before = player.x;
  wait(setup, 0.3);
  assert.notEqual(player.x, before, 'the dash came out');
});

test('leaving in the middle of Flicker does not carry it into the next place', () => {
  const setup = arena(BLADEMASTER);
  const { game, player } = setup;
  start(setup);
  wait(setup, 0.7);
  ['BossRoom', 'Map'].forEach((place) => {
    game.changeState(place, { resume: true, player });
    wait(setup, 0.5);
    assert.equal(game.currentState.ultimateScene ?? null, null, place);
    assert.equal(player.pathSkill.pending, null);
    game.render();
    start({ ...setup, state: game.currentState });
    wait(setup, 0.3);
  });
});

test('every beat of Flicker has its own sound, and the last one waits for the click', () => {
  const setup = arena(BLADEMASTER);
  foe(setup, 100);
  const heard = [];
  let time = 0;
  setup.state.sound = (name) => heard.push({ name, time });
  start(setup);
  for (; setup.state.ultimateScene; time += 1 / 60) wait(setup, 1 / 60);
  const { cues } = FLICKER_SCENE;
  [...cues.full.map(({ name }) => name), cues.cut.name, cues.last, cues.home.name, cues.open].forEach((name) => {
    assert.ok(SOUNDS[name], `${name} exists`);
    assert.ok(heard.some((sound) => sound.name === name), `${name} plays`);
  });
  assert.equal(heard.filter(({ name }) => name === cues.cut.name).length, FLICKER_SCENE.full.copies);
  near(heard.find(({ name }) => name === cues.open).time, 1.52, 'the opening', 0.035);
});

test('losing or changing the skill while Flicker is being rehearsed causes no trouble', () => {
  const setup = arena(BLADEMASTER);
  const { game, state, player } = setup;
  const steps = game.rehearsals.steps(state);
  assert.ok(steps.length > 5);
  player.setPath([], 0);
  assert.equal(player.pathSkill ?? null, null);
  steps.forEach((step) => step());
  player.setPath(BLADEMASTER, 0);
  assert.equal(game.rehearsals.steps(state).length, 0, 'once is enough');
});

test('the ink page has grass outside and none on the stone floor of a dungeon', () => {
  const outside = flicker(arena(BLADEMASTER));
  assert.ok(outside.ink.tufts.length > 0);
  const { state, player } = bossRoom('matt', { classId: 'katana' });
  player.setPath(BLADEMASTER, 0);
  assert.equal(flicker({ state, player, game: state.game }).ink.tufts.length, 0);
});
