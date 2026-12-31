export const DOMAIN_CUTS = { multiplier: 0.6, every: 0.24, length: 300, finisher: 0.2, shadow: 0.15, queue: 3 };

export const DOMAIN_STEP = { past: 86, travel: 0.07, gone: 0.09, finisher: 0.18, turn: 32, turns: [0, 24, -24, 48, -48, 72, -72, 98, -98, 126, -126, 156, -156, 180] };

export const DOMAIN_ROWS = [
  { id: 'thousand', keys: 'LLLE', multiplier: 1.6, hits: 8 },
  { id: 'gallows', keys: 'LELE', multiplier: 1, hits: 1, extend: 0.6 },
  { id: 'execution', keys: 'EELL', multiplier: 1.2, hits: 1, low: 0.3, lowMultiplier: 2.4, delay: 0.1 },
];
