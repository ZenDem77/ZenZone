import { clip, record } from './clips.js';

export const ARENA_RECORDINGS = {
  stunCrack: record(0.7, 0.7, clip('shatter', 0.75, { rate: 0.8 }), clip('iceCrack', 0.6, { rate: 0.7 })),
  stunWave: record(0.5, 0.7, clip('waterPour', 0.35, { rate: 0.8, attack: 0.05, length: 0.9 })),
  arenaSink: record(0.6, 0.7, clip('waterGulp', 0.7, { rate: 0.75 }), clip('bigBubbles', 0.5, { rate: 0.8, start: 0.3 })),
  arenaWake: record(0.5, 0.7, clip('waterPour', 0.5, { rate: 0.9, attack: 0.3, length: 1.2 }), clip('wetDrop', 0.6, { start: 0.9 })),
  arenaWon: record(0.5, 0.9, clip('shimmer', 0.35, { rate: 0.8, attack: 0.2 })),
  moonRipple: record(0.5, 0.8, clip('wetDrop', 0.7, { rate: 0.75 })),
  recordCrack: record(0.6, 0.7, clip('iceCrack', 0.6, { rate: 1.1 }), clip('shatter', 0.45, { rate: 1.25, start: 0.22 })),
  recordRise: record(0.5, 0.9, clip('shimmer', 0.45, { rate: 0.9, attack: 0.15 })),
  moonGold: record(0.5, 0.9, clip('glint', 0.45, { rate: 0.8, start: 0.25 }), clip('shimmer', 0.4, { rate: 0.65, attack: 0.4 })),
  glassHush: record(0.45, 0.9, clip('coldWind', 0.4, { rate: 0.8, length: 1.6 })),
  glassDrop: record(0.6, 0.8, clip('wetDrop', 0.9, { rate: 0.8 })),
  glassShapes: record(0.6, 0.9, clip('glacierGroan', 0.4, { rate: 0.45, length: 2.4, attack: 0.9 })),
  glassName: record(0.55, 0.9, clip('shimmer', 0.4, { rate: 0.7, attack: 0.3 }), clip('glint', 0.35, { rate: 0.7 })),
};
