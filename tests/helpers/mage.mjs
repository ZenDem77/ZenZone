import { newRun, run } from './headless.mjs';
import { DamageSystem } from '../../systems/DamageSystem.js';

export const EMBER = ['emberMage', 'pyromancer', 'cataclyst'];
export const TIDE = ['tideMage', 'cryomancer', 'winterborn'];

export const aim = ({ player }, x, y = 0) => {
  player.aimPoint = { x: player.x + x, y: player.y + y };
  player.aimAngle = Math.atan2(y, x);
};

export const arena = (path = [], { minors = 0, level = 80, seed = 1 } = {}) => {
  const game = newRun('mage', seed);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
  state.water.inWater = () => false;
  state.map.blocksEntity = () => false;
  state.map.blocksCircle = () => false;
  const { player } = state;
  player.levelCap = 100;
  player.level = level;
  player.setPath(path, minors);
  player.hp = player.maxHp;
  game.input.mouse.x = 1000;
  game.input.mouse.y = 360;
  const setup = { game, state, player };
  aim(setup, 200);
  return setup;
};

export const foe = ({ state, player }, x, y = 0, { tier = 'elite', hp = 1e9 } = {}) => {
  const enemy = state.spawner.createEnemy(tier, { x: player.x + x, y: player.y + y });
  Object.assign(enemy, { maxHp: hp, hp, level: player.level, state: 'chasing', brain: null, recoil() {} });
  enemy.tier = { ...enemy.tier, moveSpeed: 0, attackWeights: {} };
  enemy.updateChase = () => {};
  state.enemies.push(enemy);
  return enemy;
};

export const lost = ({ player }, enemy) => (enemy.maxHp - enemy.hp) / DamageSystem.calculate(player, enemy, 'normal');

export const heavy = (setup, x, y = 0, fraction = 1) => {
  const { game, state, player } = setup;
  aim(setup, x, y);
  player.heavyShape(state);
  const { heavyBaseMultiplier, maxMultiplier } = player.heavy.settings;
  player.onHeavyRelease(game.clock, state, { fraction, multiplier: heavyBaseMultiplier + (maxMultiplier - heavyBaseMultiplier) * fraction });
};

export const bolt = (setup, x, y = 0) => {
  aim(setup, x, y);
  setup.player.attack(setup.game.clock, setup.state);
};

export const wait = ({ game }, seconds) => run(game, seconds);
