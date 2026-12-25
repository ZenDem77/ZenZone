import { clip, record } from './clips.js';

export const SUMMON_RECORDINGS = {
  bellBolt: record(0.26, 0.6, clip('handBell', 0.5, { rate: 1.6, length: 0.4 }), clip('swing', 0.5, { rate: 1.3 })),
  bellHit: record(0.3, 0.5, clip('body', 0.8, { rate: 1.1 }), clip('handBell', 0.3, { rate: 0.8, length: 0.35 })),
  beastCall: record(0.38, 0.6, clip('handBell', 0.9, { rate: 0.85 }), clip('wolfHowl', 0.75, { rate: 1.1, start: 0.12, length: 1.3 })),
  beastLand: record(0.4, 0.5, clip('airSweep', 0.6, { rate: 0.8 }), clip('rockFall', 0.5, { rate: 1.2, start: 0.02 }), clip('snarl', 0.4, { rate: 1.1, start: 0.04 })),
  pounceHit: record(0.4, 0.4, clip('slash', 0.7, { rate: 0.9 }), clip('body', 0.8), clip('snarl', 0.4, { rate: 1.2 })),
  wolfBite: record(0.32, 0.5, clip('snarl', 0.5, { rate: 1.35, length: 0.22 }), clip('slice', 0.5, { rate: 1.1 })),
  houndBite: record(0.3, 0.6, clip('snarl', 0.5, { rate: 1.9, length: 0.14 })),
  houndYip: record(0.24, 0.6, clip('wolfHowl', 0.6, { rate: 2.3, length: 0.3 })),
  packRush: record(0.5, 0.5, clip('handBell', 0.6, { rate: 1.1 }), clip('wolfPack', 0.6, { rate: 1.3, length: 0.9 }), clip('rockFall', 0.5, { rate: 1.3, start: 0.1 }), clip('gust', 0.5, { rate: 1.2, length: 0.6 })),
  packLand: record(0.58, 0.45, clip('slam', 0.8), clip('snarl', 0.7, { rate: 0.9 }), clip('rockBreak', 0.6, { rate: 0.95 })),
  bearSwipe: record(0.28, 0.5, clip('growl', 0.7, { rate: 0.75 }), clip('airSweep', 0.7, { rate: 0.75 })),
  bearSlam: record(0.56, 0.45, clip('slam', 0.9, { rate: 0.8 }), clip('rockBreak', 0.8, { rate: 0.8 }), clip('growl', 0.5, { rate: 0.65 }), clip('handBell', 0.25, { rate: 0.4, length: 1 })),
  tradePlaces: record(0.55, 0.5, clip('handBell', 0.7, { rate: 0.9 }), clip('warp', 0.5, { rate: 1.2 }), clip('slam', 0.8, { rate: 0.85, start: 0.05 }), clip('rockBreak', 0.6, { rate: 0.85, start: 0.05 })),
  clawWave: record(0.3, 0.5, clip('slash', 0.8, { rate: 0.95 }), clip('airSweep', 0.7, { rate: 0.95 }), clip('growl', 0.3, { rate: 1.1 })),
  greatHunt: record(0.74, 0.5, clip('wolfPack', 0.9, { length: 2.4 }), clip('rockslide', 0.7, { from: 3.15, length: 1.6, attack: 0.05 }), clip('slam', 0.8, { rate: 0.75, start: 0.02 })),
  fallingMountain: record(0.84, 0.45, clip('boom', 0.9, { rate: 0.8 }), clip('rockBreak', 1, { rate: 0.7 }), clip('beastRoar', 0.6, { rate: 0.75 }), clip('handBell', 0.5, { rate: 0.3 })),
  oneHeart: record(0.82, 0.5, clip('beastRoar', 0.7, { rate: 0.95 }), clip('slash', 0.9, { rate: 0.75 }), clip('blast', 0.7, { rate: 0.9 })),
};
