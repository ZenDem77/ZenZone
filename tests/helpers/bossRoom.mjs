import { newRun, run } from './headless.mjs';
import { DUNGEON_RANKS, DUNGEON_THEMES } from '../../data/dungeons.js';

export const bossRoom = (id, { rank = 'B', classId = 'melee', skipIntro = true, seed = 1 } = {}) => {
  const game = newRun(classId, seed);
  const { player } = game.run;
  game.run.difficulty = 3;
  player.level = 80;
  player.hp = player.maxHp;
  const { rooms } = DUNGEON_RANKS[rank];
  const theme = Object.keys(DUNGEON_THEMES).find((key) => DUNGEON_THEMES[key].boss === id);
  const progress = { floor: rooms, picks: Array(rooms + 1).fill(0), cleared: false, fallen: [], looted: false, held: {}, pending: 0, offers: 0 };
  const gate = { id: 1, rank, theme, x: 0, y: 0, seed: 5, level: 80, progress };
  game.run.gates.open = [gate];
  game.changeState('Dungeon', { player, gate });
  const state = game.currentState;
  if (skipIntro) {
    state.intro.skip();
    run(game, 0.1);
  }
  return { game, state, player, boss: state.boss, gate };
};
