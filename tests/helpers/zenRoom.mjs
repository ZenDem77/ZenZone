import { newRun, run } from './headless.mjs';
import { getClass } from '../../data/classes.js';

const LEVELS = [18, 45, 90];

export const zenRoom = (difficulty, { classId = 'melee', level = LEVELS[difficulty - 1], seed = 1, path = null, sky = true } = {}) => {
  const game = newRun(classId, seed);
  const { player } = game.run;
  const [branch] = getClass(classId).paths;
  game.run.difficulty = difficulty;
  player.levelCap = 100;
  player.level = level;
  if (branch) player.setPath(path ?? [branch.id, branch.next.id, branch.finals[0].id].slice(0, [0, 1, 3][difficulty - 1]));
  player.hp = player.maxHp;
  game.changeState('BossRoom', { player });
  const state = game.currentState;
  state.intro.finish(false);
  if (sky && state.boss.styled) state.openSky?.();
  run(game, 0.05);
  return { game, state, player, boss: state.boss };
};
