import { PASH_INFO, PASH_INFO_VALUES } from '../pash/info.js';

export const ARENA_PASH = {
  id: 'pash',
  kind: 'pash',
  level: 75,
  hits: 262,
  rank: 'B',
  finished: true,
  color: '#f0d9a0',
  sign: 'fist',
  place: 'stonePalm',
  floor: { deep: '#141228', glow: '#a08a5c', mist: '#f4e6c0', drifts: true },
  stun: { method: 'bar', time: 9, gains: { heavy: 0.06, parry: 0.135, dodge: 0.085, strikeBack: 0.3, sentBack: 0.16, normal: 0.006 }, apart: { heavy: 0.5 } },
  info: PASH_INFO,
  infoValues: PASH_INFO_VALUES,
  ranks: { half: 150, full: 100, gold: 70 },
  stars: [
    { kind: 'breath', text: { standard: 'Break every Deep Breath (blue attack) and win', simple: 'Break all his blue attacks and win' }, short: { standard: 'Every breath broken', simple: 'Every breath broken' } },
    { kind: 'unhit', need: 'storm', text: { standard: 'Win without a touch from his Hundred Fists', simple: 'Win and stay out of his fist storm' }, short: { standard: 'No Hundred Fists', simple: 'No fist storm' } },
    { kind: 'time', need: 150, text: { standard: 'Win within {need} seconds', simple: 'Win in {need}s' }, short: { standard: 'Within {need} seconds', simple: 'In {need}s' } },
  ],
  reward: 'totem',
};
