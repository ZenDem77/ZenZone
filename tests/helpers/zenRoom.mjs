import { newRun, run } from './headless.mjs';
import { CLASSES } from '../../data/classes.js';

const LEVELS = [18, 45, 90];

export const zenRoom = (difficulty, { classId = 'melee', level = LEVELS[difficulty - 1], seed = 1 } = {}) => {
  const game = newRun(classId, seed);
  const { player } = game.run;
  const [branch] = CLASSES.find(({ id }) => id === classId).paths;
  game.run.difficulty = difficulty;
  player.levelCap = 100;
  player.level = level;
  player.setPath([branch.id, branch.next.id, branch.finals[0].id].slice(0, [0, 1, 3][difficulty - 1]));
  player.hp = player.maxHp;
  game.changeState('BossRoom', { player });
  const state = game.currentState;
  state.intro.finish(false);
  run(game, 0.05);
  return { game, state, player, boss: state.boss };
};
