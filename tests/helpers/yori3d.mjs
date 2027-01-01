import { stand } from './pash.mjs';
import { load, pathOf, solidly } from './pash3d.mjs';
import { quietly } from './solid.mjs';
import { yoriFight } from './yori.mjs';
import { StarGather } from '../../cinematics/yori/StarGather.js';

export const KINDS = ['gather', 'answer', 'cut'];
const STEP = 1 / 60;

export const gathering = ({ at = [0, 220], prepared = true, second = false, classId = 'melee', before = () => {}, ...options } = {}) => {
  const fight = yoriFight({ classId, path: pathOf(classId), ...options });
  const { boss, state, player, game } = fight;
  before(fight);
  if (prepared && state.breath) load(state.breath.steps(state));
  stand(fight, 200);
  const { center } = state.map;
  Object.assign(player, { x: center.x + at[0], y: center.y + at[1], guardUntil: Infinity });
  player.hp = player.maxHp;
  if (second) Object.assign(boss, { phase: 2, starsDone: 1, cracked: true });
  boss.hp = boss.maxHp * (second ? 0.25 : 0.75);
  for (let index = 0; index < 60 && !state.ultimateScene; index++) game.update();
  if (!(state.ultimateScene instanceof StarGather)) throw new Error('The ultimate did not start');
  return { ...fight, scene: state.ultimateScene };
};

export const staged = ({ kind = 'gather', ...options } = {}) => {
  const fight = gathering(options);
  if (kind === 'gather') return fight;
  const { game, state, player } = fight;
  while (state.ultimateScene) game.update();
  player.guardUntil = -Infinity;
  for (let index = 0; index < 150 && !state.ultimateScene; index++) {
    if (kind === 'answer' && !player.defend && state.goldHitIn(player) < 0.15) game.input.pressed.push({ code: 'Space', time: game.clock });
    game.update();
  }
  if (state.ultimateScene?.kind !== kind) throw new Error(`Expected ${kind}, not ${state.ultimateScene?.kind}`);
  return { ...fight, scene: state.ultimateScene };
};

export const run = (fight, each = () => {}) => {
  const { scene, state, game } = fight;
  let time = 0;
  while (state.ultimateScene === scene && time < 8) {
    game.update();
    time += STEP;
    each(scene.time);
    game.render();
  }
  return time;
};

export { load, quietly, solidly };
