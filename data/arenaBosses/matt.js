export const ARENA_MATT = {
  id: 'matt',
  kind: 'matt',
  level: 75,
  hits: 230,
  rank: 'B',
  finished: false,
  color: '#ffb347',
  sign: 'root',
  floor: { deep: '#0b1026', glow: '#6d5a8f', mist: '#ffcf87' },
  stun: { method: 'bar', time: 12, gains: { normal: 0.008 } },
  hint: { standard: 'Fill his stun bar: parry, evade, dodge, and hit him.', simple: 'Fill the bar to stun him.' },
  stars: [
    { kind: 'win', text: { standard: 'Win the fight', simple: 'Win' } },
    { kind: 'time', need: 120, text: { standard: 'Win within {need} seconds', simple: 'Win in {need}s' } },
    { kind: 'defends', need: 2, text: { standard: 'Parry or evade {need} times', simple: 'Parry or evade {need} times' } },
  ],
};
