export const ARENA_PASH = {
  id: 'pash',
  kind: 'pash',
  level: 75,
  hits: 262,
  rank: 'B',
  finished: false,
  color: '#f0d9a0',
  sign: 'fist',
  floor: { deep: '#141228', glow: '#a08a5c', mist: '#f4e6c0', drifts: true },
  stun: { method: 'bar', time: 9, gains: { heavy: 0.06, parry: 0.135, dodge: 0.085, strikeBack: 0.3, sentBack: 0.16, normal: 0.006 }, apart: { heavy: 0.5 } },
  hint: { standard: 'Parry and evade to fill his bar. Five hits break his breath.', simple: 'Parry him. Hit him 5 times when he breathes in.' },
  stars: [
    { kind: 'win', text: { standard: 'Win the fight', simple: 'Win' } },
    { kind: 'win', text: { standard: 'Win the fight', simple: 'Win' } },
    { kind: 'win', text: { standard: 'Win the fight', simple: 'Win' } },
  ],
};
