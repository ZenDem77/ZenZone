export const ARENA_FRANK = {
  id: 'frank',
  kind: 'frank',
  level: 75,
  hits: 215,
  rank: 'B',
  finished: false,
  color: '#ffd76b',
  sign: 'sun',
  floor: { deep: '#10102a', glow: '#8a6a55', mist: '#ffe3a0' },
  stun: { method: 'moments', time: 6, at: [0.75, 0.5, 0.25] },
  hint: { standard: 'He is stunned at 75%, 50% and 25% HP.', simple: 'He falls at 75%, 50% and 25% HP.' },
  stars: [
    { kind: 'win', text: { standard: 'Win the fight', simple: 'Win' } },
    { kind: 'unhit', need: 'signature', text: { standard: 'Never get hit by his signature attack', simple: 'Dodge his big attack' } },
    { kind: 'stunHits', need: 20, text: { standard: 'Land {need} hits in one stun', simple: '{need} hits in one stun' } },
  ],
};
