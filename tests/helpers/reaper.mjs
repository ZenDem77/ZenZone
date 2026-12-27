import { newRun, run } from './headless.mjs';
import { aim, dash, foe, guard, hold, release, strike, tap, wait } from './ronin.mjs';

export { aim, dash, foe, guard, hold, release, strike, tap, wait };
export const LAUGHING = ['laughing'];
export const PSYCHO = ['laughing', 'psycho'];
export const DEATH = ['laughing', 'psycho', 'death'];

export const arena = (path = [], { minors = 0, level = 80, seed = 1, blood = 0 } = {}) => {
  const game = newRun('scythe', seed);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
  state.water.inWater = () => false;
  state.map.blocksEntity = () => false;
  state.map.blocksCircle = () => false;
  state.map.resolveCircle = () => {};
  const { player } = state;
  player.levelCap = 100;
  player.level = level;
  player.setPath(path, minors);
  player.hp = player.maxHp;
  player.blood.set(blood);
  const setup = { game, state, player };
  aim(setup, 300);
  return setup;
};

export const cut = (setup) => {
  setup.game.input.pressed.push({ code: 'KeyE', time: setup.game.clock });
  wait(setup, 1 / 60);
};

export const click = (setup) => {
  tap(setup);
  wait(setup, 0.44);
};

export const slash = (setup) => {
  cut(setup);
  wait(setup, 0.44);
};

export const chain = (setup, keys) => {
  for (const key of keys) (key === 'L' ? click : slash)(setup);
  run(setup.game, 0.4);
};
