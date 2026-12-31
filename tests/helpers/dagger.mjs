import { newRun, run } from './headless.mjs';
import { aim, dash, foe, guard, hold, lost, release, strike, tap, wait } from './ronin.mjs';

export { aim, dash, foe, guard, hold, lost, release, strike, tap, wait };
export const STEPS = { assassin: [], shadowbound: ['shadowbound'], stormbound: ['shadowbound', 'stormbound'], umbra: ['shadowbound', 'stormbound', 'umbra'] };
const CLICK = 0.36;

export const quiet = (state) => {
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
};

export const empty = (state) => {
  state.water.inWater = () => false;
  state.map.sanctuaries = [];
  state.map.blocksEntity = () => false;
  state.map.blocksCircle = () => false;
  state.map.resolveCircle = () => {};
};

export const arena = (path = [], { minors = 0, level = 80, seed = 1, current = 0, open = true, shadows = true } = {}) => {
  const game = newRun('dagger', seed);
  const state = game.currentState;
  quiet(state);
  if (open) empty(state);
  const { player } = state;
  player.levelCap = 100;
  player.level = level;
  player.setPath(path, minors);
  player.hp = player.maxHp;
  player.current?.set(current);
  if (!shadows && player.shadows) player.shadows.leave = () => {};
  const setup = { game, state, player };
  aim(setup, 300);
  return setup;
};

export const clicks = (setup, count = 1, each = () => {}) => {
  for (let index = 0; index < count; index++) {
    tap(setup);
    wait(setup, CLICK - 1 / 60);
    each(index);
  }
};

export const grows = (setup, enemy, act) => {
  const before = lost(setup, enemy);
  act();
  return lost(setup, enemy) - before;
};

export const near = (value, wanted, slack = 1e-6) => Math.abs(value - wanted) <= slack;

export const turnBetween = (from, to) => Math.abs(Math.atan2(Math.sin(to - from), Math.cos(to - from))) * (180 / Math.PI);

export { run };

export const sceneEnds = ({ game, state }) => {
  for (let left = 600; state.ultimateScene && left > 0; left--) run(game, 1 / 60);
};

export const pressQ = (setup) => {
  const { game } = setup;
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
  run(game, 1 / 60);
  sceneEnds(setup);
};

export const openDomain = (setup) => {
  const { ultimate } = setup.player;
  Object.assign(ultimate, { charge: 1, readyAt: -Infinity });
  pressQ(setup);
  return setup.player.domain;
};

export const pressE = ({ game }) => game.input.pressed.push({ code: 'KeyE', time: game.clock });

export const send = (setup, keys, pace = 0.24) => {
  for (const key of keys) {
    const { clock } = setup.game;
    if (key === 'L') tap(setup);
    else {
      pressE(setup);
      wait(setup, 1 / 60);
    }
    while (setup.game.clock < clock + pace - 1e-9) wait(setup, 1 / 60);
  }
};
