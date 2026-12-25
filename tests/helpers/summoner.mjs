import { newRun, run } from './headless.mjs';
import { DamageSystem } from '../../systems/DamageSystem.js';

export const PACK = ['houndmaster', 'packAlpha', 'wildSovereign'];
export const TITAN = ['warden', 'beastbound', 'titanWarden'];
export const HEART = ['warden', 'beastbound', 'wildheart'];

export const arena = (path = [], { minors = 0, level = 80, seed = 1 } = {}) => {
  const game = newRun('summon', seed);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
  state.water.inWater = () => false;
  const { player } = state;
  player.levelCap = 100;
  player.level = level;
  player.setPath(path, minors);
  player.hp = player.maxHp;
  game.input.mouse.x = 1000;
  game.input.mouse.y = 360;
  const setup = { game, state, player, beasts: player.beasts };
  aim(setup, 200);
  return setup;
};

export const aim = ({ player }, x, y = 0) => {
  player.aimPoint = { x: player.x + x, y: player.y + y };
  player.aimAngle = Math.atan2(y, x);
};

export const foe = ({ state, player }, x, y = 0, { tier = 'elite', calm = false } = {}) => {
  const enemy = state.spawner.createEnemy(tier, { x: player.x + x, y: player.y + y });
  Object.assign(enemy, { maxHp: 1e9, hp: 1e9, level: player.level, state: calm ? 'idle' : 'chasing', update() {}, applyStagger() {}, recoil() {} });
  state.enemies.push(enemy);
  return enemy;
};

export const lost = ({ player }, enemy) => (1e9 - enemy.hp) / DamageSystem.calculate(player, enemy, 'normal');

export const call = (setup, fraction = 1) => {
  const { game, state, player } = setup;
  player.heavyShape(state);
  const { heavyBaseMultiplier, maxMultiplier } = player.heavy.settings;
  player.onHeavyRelease(game.clock, state, { fraction, multiplier: heavyBaseMultiplier + (maxMultiplier - heavyBaseMultiplier) * fraction });
};

export const wait = ({ game }, seconds) => run(game, seconds);
