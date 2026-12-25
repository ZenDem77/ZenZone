import test from 'node:test';
import assert from 'node:assert/strict';
import { BLADEMASTER, KENSEI, aim, arena, foe, lost, wait } from './helpers/ronin.mjs';
import { graphics } from './helpers/headless.mjs';
import { fakeGl } from './helpers/fakeGl.mjs';
import { FlickerPlay } from '../cinematics/flicker/FlickerPlay.js';
import { MoonlessPlay } from '../cinematics/ultimates/solid/plays/MoonlessPlay.js';
import { FLICKER_SCENE } from '../data/katana/flicker.js';
import { MOON } from '../data/katana/moon.js';
import { SceneMode } from '../systems/SceneMode.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';

const near = (actual, expected, message = '', slack = 0.02) => assert.ok(Math.abs(actual - expected) <= slack, `${message} ${actual} != ${expected}`);
const quiet = (action) => {
  const { warn } = console;
  console.warn = () => {};
  try {
    return action();
  } finally {
    console.warn = warn;
  }
};
const solid = (path, action) => {
  const made = [];
  graphics.make = () => made[made.push(fakeGl()) - 1];
  try {
    const setup = arena(path, { minors: 4 });
    const enemy = foe(setup, 100);
    setup.game.ultimates.steps(setup.state).forEach((step) => { for (let i = 0; i < 50 && step() === LoadingScreen.WAIT; i++); });
    assert.ok(setup.game.ultimates.isReady(setup.state));
    action({ ...setup, enemy, setup, made });
  } finally {
    graphics.make = () => null;
    SceneMode.flat = false;
    FLICKER_SCENE.solid = true;
  }
};
const start = ({ game, state, player }) => {
  player.pathSkill.readyAt = game.clock;
  player.pathSkill.use(game.clock, state, { x: 0, y: 0 });
  return state.ultimateScene;
};
const finish = (setup, watch = () => {}) => {
  let frames = 0;
  for (; setup.state.ultimateScene && frames < 300; frames++) {
    watch(setup.state.ultimateScene, frames);
    wait(setup, 1 / 60);
    setup.game.render();
  }
  return frames / 60;
};

test('a Blademaster sees Flicker in 3D, with the same length, damage and moon as in 2D', () => solid(BLADEMASTER, ({ setup, player, moon, enemy, game }) => {
  assert.equal(player.ultimate ?? null, null, 'no ultimate yet');
  const clock = game.clock;
  const scene = start(setup);
  assert.ok(scene.view);
  assert.ok(scene.view.picture.play instanceof FlickerPlay);
  let covered = 0;
  near(finish(setup, () => { covered += scene.covers ? 1 : 0; }), 1.7, 'length', 0.035);
  assert.ok(covered / 60 > 1.3, 'most of it is 3D');
  assert.equal(game.clock, clock);
  near(lost(setup, enemy), 2.5, 'damage', 1e-6);
  assert.equal(moon.points, MOON.gains.flicker);
}));

test('the short repeat, the 2D setting and the one switch in the data all stay in 2D', () => solid(BLADEMASTER, ({ setup }) => {
  start(setup);
  finish(setup);
  const again = start(setup);
  assert.equal(again.kind, 'quick');
  assert.equal(again.view, null);
  finish(setup);
  wait(setup, FLICKER_SCENE.again + 0.1);
  FLICKER_SCENE.solid = false;
  const flat = start(setup);
  assert.equal(flat.kind, 'full');
  assert.equal(flat.view, null);
  finish(setup);
  wait(setup, FLICKER_SCENE.again + 0.1);
  FLICKER_SCENE.solid = true;
  SceneMode.flat = true;
  assert.equal(start(setup).view, null);
  finish(setup);
}));

test('Flicker and Moonless Night share one 3D set without disturbing each other', () => solid(KENSEI, ({ setup, player, state, game, made }) => {
  const count = made.length;
  start(setup);
  finish(setup);
  player.ultimate.resume({ charge: 1, readyAt: -Infinity });
  assert.equal(player.ultimate.use(game.clock, state), true);
  const { play } = state.ultimateScene.view.picture;
  assert.ok(play instanceof MoonlessPlay && !(play instanceof FlickerPlay));
  for (let i = 0; i < 400 && state.ultimateScene; i++) {
    wait(setup, 1 / 60);
    if (i % 6 === 0) game.render();
  }
  player.pathSkill.usedAt = -Infinity;
  assert.ok(start(setup).view.picture.play instanceof FlickerPlay);
  finish(setup);
  assert.equal(made.length, count, 'nothing is loaded twice');
}));

test('every direction and a crowd draw in 3D, and the camera ends straight above the fight', () => solid(BLADEMASTER, ({ setup, player, state }) => {
  for (let i = 0; i < 12; i++) foe(setup, 80 + i * 26, (i % 3) * 50 - 50, { tier: ['common', 'elite', 'legend'][i % 3] });
  [[0, -300], [0, 300], [-300, 20], [240, 180]].forEach(([x, y]) => {
    aim(setup, x, y);
    player.pathSkill.usedAt = -Infinity;
    const scene = start(setup);
    const { picture } = scene.view;
    finish(setup, () => {
      if (!picture.eye) return;
      assert.ok([...picture.eye.at, ...picture.eye.forward].every(Number.isFinite));
      assert.ok(picture.eye.at[1] > 0.3, 'never below the ground');
    });
    assert.ok(picture.see(scene.beats.click, scene.shown).forward[1] < -0.999, 'straight above');
  });
  assert.equal(state.ultimateScene, null);
}));

test('when the 3D breaks in the middle, Flicker goes on in 2D and still hits once', () => [
  (scene) => { scene.view.picture.render = () => { throw new Error('broken'); }; },
  (scene) => { Object.defineProperty(scene.view.picture, 'lost', { get: () => true }); },
].forEach((harm) => solid(BLADEMASTER, ({ setup, enemy, game }) => quiet(() => {
  const scene = start(setup);
  near(finish(setup, (_, frame) => { if (frame === 40) harm(scene); }), 1.7, 'length', 0.035);
  assert.equal(scene.view, null);
  near(lost(setup, enemy), 2.5, 'damage', 1e-6);
  assert.equal(game.ultimates.picture, null);
  wait(setup, FLICKER_SCENE.again + 0.1);
  assert.equal(start(setup).view, null);
  finish(setup);
}))));
