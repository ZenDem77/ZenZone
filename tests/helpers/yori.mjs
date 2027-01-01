import { arenaFight, until } from './moonglass.mjs';
import { HomeBlade } from '../../entities/yori/HomeBlade.js';

export const yoriFight = (options = {}) => {
  const fight = arenaFight({ id: 'yori', level: 80, ...options });
  const { game, state, player } = fight;
  const boss = state.foe;
  boss.dormantUntil = -Infinity;
  boss.brain.restUntil = Infinity;
  boss.brain.rest = () => Object.assign(boss.brain, { combo: null, restUntil: Infinity });
  player.guardUntil = -Infinity;
  player.hp = player.maxHp;
  until(game, () => boss.state === 'chasing', 2);
  return { ...fight, boss };
};

export const bladesOf = ({ state }) => state.projectiles.filter((shot) => shot instanceof HomeBlade);

export const answering = (fight, { every = true } = {}) => {
  const { game, player, state } = fight;
  let answered = 0;
  return () => {
    if (!every && answered > 0) return;
    if (state.goldHitIn(player) > 0.2 || player.defend) return;
    answered++;
    game.input.pressed.push({ code: 'Space', time: game.clock });
  };
};
