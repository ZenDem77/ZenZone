import { newRun, run } from './headless.mjs';

export const onMap = (difficulty = 1, level = 15) => {
  const game = newRun('melee');
  const { player } = game.run;
  game.run.difficulty = difficulty;
  player.levelCap = 100;
  player.level = level;
  player.hp = player.maxHp;
  game.changeState('Map', { resume: true, player, rescale: true });
  const state = game.currentState;
  state.enemies = [];
  run(game, 1);
  return { game, state, player };
};

export const readyForEnding = (game, { named = true, story = true } = {}) => {
  const { companion, quests } = game.run;
  companion.found = true;
  companion.named = named;
  if (story) quests.finished.push('echoes');
};

export const until = (game, ready, seconds = 20) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) {
    game.update();
    game.render();
  }
  return ready();
};
