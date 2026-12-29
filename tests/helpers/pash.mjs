import { arenaFight, until } from './moonglass.mjs';

export const pashFight = (options = {}) => {
  const fight = arenaFight({ id: 'pash', level: 75, ...options });
  const { game, state, player } = fight;
  const boss = state.foe;
  boss.dormantUntil = -Infinity;
  boss.brain.restUntil = Infinity;
  player.guardUntil = -Infinity;
  player.hp = player.maxHp;
  until(game, () => boss.state === 'chasing', 2);
  return { ...fight, boss };
};

export const order = ({ boss, state }, moveId) => {
  boss.brain.combo = null;
  boss.perform(moveId, 0, state);
};

export const awake = ({ boss }) => {
  boss.brain.restUntil = 0;
};

export const stand = ({ boss, player, state }, distance, turn = Math.PI / 2, from = state.map.center) => {
  Object.assign(boss, { x: from.x, y: from.y, angle: turn });
  Object.assign(player, { x: from.x + Math.cos(turn) * distance, y: from.y + Math.sin(turn) * distance });
};

export const frames = ({ game }, seconds, each = () => {}) => {
  for (let index = 0; index < Math.round(seconds * 60); index++) {
    game.update();
    each(index);
  }
};

export const hitsOn = (player) => {
  const hits = [];
  const { takeDamage } = player;
  player.takeDamage = (amount, clock, ...rest) => {
    hits.push({ amount, clock });
    takeDamage.call(player, amount, clock, ...rest);
  };
  return hits;
};
