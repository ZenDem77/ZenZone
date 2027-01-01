import { YORI } from '../yori/fight.js';
import { YORI_INFO, YORI_INFO_VALUES } from '../yori/info.js';

export const ARENA_YORI = {
  id: 'yori',
  kind: 'yori',
  level: 80,
  hits: 260,
  rank: 'B',
  finished: true,
  color: '#c9485a',
  sign: 'star',
  place: 'oldStar',
  floor: { deep: '#120d14', glow: '#8a4a4a', mist: '#e8cdb8' },
  stun: { method: 'blades', time: 10, count: 4, wear: 40 / 260, marks: YORI.star.at },
  info: YORI_INFO,
  infoValues: YORI_INFO_VALUES,
  ranks: { half: 150, full: 100, gold: 70 },
  stars: [
    { kind: 'win', text: { standard: 'Beat Yori', simple: 'Beat Yori' }, short: { standard: 'Yori beaten', simple: 'Yori beaten' } },
    { kind: 'answers', need: YORI.star.at.length, text: { standard: 'Parry or evade both giant shurikens and win', simple: 'Stop both giant shurikens and win' }, short: { standard: 'Both sent back', simple: 'Both sent back' } },
    { kind: 'time', need: 150, text: { standard: 'Win within {need} seconds', simple: 'Win in {need}s' }, short: { standard: 'Within {need} seconds', simple: 'In {need}s' } },
  ],
  reward: 'totem',
};
