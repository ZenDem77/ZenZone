import { newRun, press, run } from './headless.mjs';
import { STORY_BLOSSOM } from '../../data/items.js';
import { MERCY } from '../../data/storyScenes.js';
import { DamageSystem } from '../../systems/DamageSystem.js';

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
  if (!story) return;
  quests.finished.push('campfires', 'echoes');
  Object.assign(game.run.story, { door: true, night: true });
  game.run.player.inventory.add(STORY_BLOSSOM.id, 1);
};

export const until = (game, ready, seconds = 20) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) {
    game.update();
    game.render();
  }
  return ready();
};

export const reachMercy = ({ game, player }) => {
  game.changeState('BossRoom', { player });
  const state = game.currentState;
  state.intro.finish(false);
  run(game, 0.05);
  const { boss } = state;
  if (boss.ultimate) boss.ultimate.used = true;
  player.guard(game.clock, Infinity);
  DamageSystem.deal(null, boss, { clock: game.clock, flat: 1e7 });
  until(game, () => state.mercy, 3);
  return state;
};

export const layWeaponDown = ({ game }) => {
  const state = game.currentState;
  until(game, () => state.mercy.promptAlpha > 0, MERCY.promptAfter + 2);
  press(game, 'KeyF');
  return until(game, () => state.ending, MERCY.lay.duration + 1);
};
