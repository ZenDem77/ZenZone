const WORDS = {
  verySlow: { standard: 'Very slow', simple: 'Very slow' },
  slow: { standard: 'Slow', simple: 'Slow' },
  average: { standard: 'Average', simple: 'Average' },
  fast: { standard: 'Fast', simple: 'Fast' },
  veryFast: { standard: 'Very fast', simple: 'Very fast' },
};

export const SPEED_WORDS = {
  attackSpeed: [
    { upTo: 0.45, word: WORDS.veryFast },
    { upTo: 0.6, word: WORDS.fast },
    { upTo: 0.8, word: WORDS.average },
    { upTo: 1, word: WORDS.slow },
    { upTo: Infinity, word: WORDS.verySlow },
  ],
  moveSpeed: [
    { upTo: 175, word: WORDS.verySlow },
    { upTo: 195, word: WORDS.slow },
    { upTo: 207, word: WORDS.average },
    { upTo: 212, word: WORDS.fast },
    { upTo: Infinity, word: WORDS.veryFast },
  ],
};
