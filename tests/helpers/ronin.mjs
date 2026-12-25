import { newRun, run } from './headless.mjs';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { DamageSystem } from '../../systems/DamageSystem.js';

export const DUELIST = ['duelist'];
export const BLADEMASTER = ['duelist', 'blademaster'];
export const KENSEI = ['duelist', 'blademaster', 'kensei'];
const HUGE = 1e9;

export const arena = (path = [], { minors = 0, level = 80, seed = 1, moon = 0 } = {}) => {
  const game = newRun('katana', seed);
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
  player.moon.set(moon);
  const setup = { game, state, player, moon: player.moon };
  aim(setup, 300);
  return setup;
};

export const aim = ({ game }, x, y = 0) => {
  Object.assign(game.input.mouse, { x: 640 + x, y: 360 + y });
  run(game, 1 / 60);
};

export const foe = ({ state, player }, x, y = 0, { tier = 'elite', hp = HUGE, stays = true } = {}) => {
  const enemy = state.spawner.createEnemy(tier, { x: player.x + x, y: player.y + y });
  Object.assign(enemy, { maxHp: HUGE, hp, level: player.level, state: 'chasing' });
  if (stays) Object.assign(enemy, { update() {}, recoil() {} });
  state.enemies.push(enemy);
  return enemy;
};

export const lost = ({ player }, enemy) => (enemy.maxHp - enemy.hp) / DamageSystem.calculate(player, enemy, 'normal') * (player.passive?.damageDealt() ?? 1);

export const wait = ({ game }, seconds) => run(game, seconds);

export const flicker = (setup) => {
  const { game, state, player } = setup;
  player.pathSkill.use(game.clock, state, { x: 0, y: 0 });
  const scene = state.ultimateScene;
  for (let left = 200; state.ultimateScene && left > 0; left--) wait(setup, 1 / 60);
  return scene;
};

export const hold = ({ game }) => {
  game.input.mouse.buttons.add('Mouse0');
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
};

export const release = (setup) => {
  setup.game.input.mouse.buttons.delete('Mouse0');
  wait(setup, 1 / 60);
};

export const tap = (setup) => {
  hold(setup);
  wait(setup, 1 / 60);
  release(setup);
};

export const strike = ({ game, state, player }, enemy, attackType) => CombatSystem.resolveHit(enemy, player, { attackType, clock: game.clock, world: state });

export const guard = (setup, seconds = 0) => {
  setup.game.input.pressed.push({ code: 'Space', time: setup.game.clock });
  wait(setup, 1 / 60);
  if (seconds > 0) setup.player.defend.elapsed = seconds;
};

export const dash = (setup) => {
  setup.game.input.pressed.push({ code: 'Mouse2', time: setup.game.clock });
  wait(setup, 1 / 60);
};

export const textBoxes = (draw) => {
  const boxes = [];
  const saved = [];
  let place = { x: 0, y: 0, scale: 1 };
  const width = (text) => text.length * 0.45 * Number(/([\d.]+)px/.exec(tools.font)[1]);
  const tools = {
    font: '10px sans-serif',
    save: () => saved.push({ ...place }),
    restore: () => { place = saved.pop(); },
    translate: (x, y) => { place = { ...place, x: place.x + x * place.scale, y: place.y + y * place.scale }; },
    scale: (x) => { place = { ...place, scale: place.scale * x }; },
    measureText: (text) => ({ width: width(text) }),
    fillText: (text, x, y) => {
      const [wide, high] = [width(text) / 2, width('M')].map((half) => half * place.scale);
      const [atX, atY] = [place.x + x * place.scale, place.y + y * place.scale];
      boxes.push({ text, left: atX - wide, right: atX + wide, top: atY - high, bottom: atY + high });
    },
  };
  draw(new Proxy(tools, { get: (target, key) => target[key] ?? (() => ({ addColorStop() {} })), set: (target, key, value) => { target[key] = value; return true; } }));
  return boxes;
};
