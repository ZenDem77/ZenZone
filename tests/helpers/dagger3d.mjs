import assert from 'node:assert/strict';
import { STEPS, arena, foe, near, run, wait } from './dagger.mjs';
import { graphics } from './headless.mjs';
import { fakeGl } from './fakeGl.mjs';
import { Comfort } from '../../systems/Comfort.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';

export const TICK = 1 / 60;

export const ready = ({ game, state }) => {
  game.ultimates.steps(state).forEach((step) => { for (let i = 0; i < 50 && step() === LoadingScreen.WAIT; i++); });
  assert.ok(game.ultimates.isReady(state));
};

export const solid = (action, { flat = false, make = () => arena(STEPS.umbra) } = {}) => {
  const made = [];
  graphics.make = () => made[made.push(fakeGl()) - 1];
  SceneMode.flat = flat;
  try {
    const setup = make();
    made.length = 0;
    const enemy = Object.assign(setup.state.boss ?? foe(setup, 120), { maxHp: HUGE, hp: HUGE });
    if (!flat) ready(setup);
    return action({ ...setup, setup, enemy, made });
  } finally {
    graphics.make = () => null;
    SceneMode.flat = false;
    Comfort.reduceFlashes = false;
  }
};

export const press = (setup) => {
  const { game, state, player } = setup;
  Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
  run(game, TICK);
  return state.ultimateScene;
};

export const play = (setup, watch = () => {}) => {
  const { game, state } = setup;
  let frames = 0;
  for (; state.ultimateScene && frames < 500; frames++) {
    watch(state.ultimateScene, frames);
    run(game, TICK);
    game.render();
  }
  return (frames + 1) * TICK;
};

export const last = (setup, prepare = () => {}) => {
  play(setup);
  wait(setup, 1.1);
  prepare();
  setup.player.current.set(1);
  return press(setup);
};

export const HUGE = 1e9;
export const close = (actual, expected, slack, message = '') => assert.ok(near(actual, expected, slack), `${message} ${actual} != ${expected}`);
