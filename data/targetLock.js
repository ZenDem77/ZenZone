export const TARGET_LOCK = {
  leave: 420,
  take: 340,
  fighting: 90,
  point: 26,
  pointFor: 0.12,
  marker: { gap: 9, arm: 11, line: 3.4, ink: '#1b1416', color: '#efe6d8', turn: 0.35, pop: 0.18, grow: 22, opacity: 0.9, full: { gap: 3, arm: 15, line: 5.4, rate: 16, kick: 20, beat: 1.05, swell: 5, drip: { rate: 0.75, long: 26, size: 3.6, ink: '#140305', color: '#7d101c' } } },
};

export const SHOOTER_LOCK = {
  ...TARGET_LOCK,
  take: 335,
  leave: 365,
  lead: { most: 50, rate: 12 },
  sight: { step: 24, radius: 8, hidden: 1000, hiddenFor: 0.6 },
  aim: { holdTime: 0.2, preview: { fill: 0.12, line: 3, opacity: 0.85 } },
};

export const SUMMONER_LOCK = { ...SHOOTER_LOCK, take: 238, leave: 268 };

export const MAGE_LOCK = { ...SHOOTER_LOCK, take: 288, leave: 318 };

export const AIM_TEXT = {
  explain: { standard: 'Hold the key to aim.', simple: 'Hold the key to aim.' },
  card: { standard: 'Hold to aim', simple: 'Hold to aim' },
};
