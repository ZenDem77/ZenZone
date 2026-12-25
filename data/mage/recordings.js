import { clip, record } from '../clips.js';

export const MAGE_RECORDINGS = {
  mageHit: record(0.28, 0.6, clip('body', 0.7, { rate: 1.25 }), clip('tinkle', 0.3, { rate: 1.2, length: 0.2 })),
  mageHeavyHit: record(0.34, 0.5, clip('body', 0.8, { rate: 0.95 }), clip('shatter', 0.3, { rate: 1.4, length: 0.3 })),
  arcaneBurst: record(0.4, 0.6, clip('tinkle', 0.6), clip('airSweep', 0.5, { rate: 1.1 })),
  arcanePop: record(0.5, 0.55, clip('shatter', 0.6, { rate: 1.1 }), clip('tinkle', 0.7), clip('magicPulse', 0.5, { rate: 1.1 })),
  mageBlink: record(0.4, 0.6, clip('warp', 0.5, { rate: 1.5, length: 0.5 }), clip('airSweep', 0.6, { rate: 1.4 })),
  fireBolt: record(0.3, 0.16, clip('flare', 0.7, { rate: 1.3, length: 0.5 })),
  fireHit: record(0.26, 0.5, clip('flare', 0.6, { rate: 1.6, length: 0.3 }), clip('body', 0.4, { rate: 1.1 })),
  burnTick: record(0.14, 0.1, clip('ember', 0.7, { rate: 1.3, length: 0.3 })),
  fireHop: record(0.34, 0.21, clip('flare', 0.8, { rate: 0.95, length: 0.7 })),
  lightningFall: record(0.75, 0.5, clip('spark', 0.8), clip('thunderCrack', 0.55, { rate: 1.25, length: 0.7 })),
  lightningJump: record(0.32, 0.5, clip('spark', 0.8, { rate: 1.25, length: 0.35 })),
  fireBlast: record(0.5, 0.45, clip('fireBurst', 0.9), clip('blast', 0.5, { rate: 1.15, length: 0.8 })),
  wildfire: record(0.5, 0.5, clip('fireSurge', 0.9), clip('fireLoop', 0.4, { start: 0.4, length: 4.4, attack: 0.4 })),
  wildfireBlast: record(0.72, 0.4, clip('blast', 0.9, { rate: 0.85 }), clip('fireBurst', 0.9, { rate: 0.8 }), clip('rockFall', 0.4, { rate: 0.9, start: 0.08 })),
  iceBloom: record(0.85, 0.5, clip('iceFreeze', 0.7, { rate: 1.15, length: 0.8 }), clip('coldWind', 0.4, { rate: 1.2, length: 0.6 })),
  iceClose: record(0.3, 0.5, clip('iceCrack', 0.7, { rate: 1.25, length: 0.4 })),
  iceBreak: record(0.5, 0.45, clip('shatter', 0.9), clip('iceBurst', 0.6, { rate: 1.1, length: 0.8 })),
  cinderfall: record(0.84, 0.45, clip('boom', 0.95, { rate: 0.8 }), clip('rockBreak', 0.9, { rate: 0.7 }), clip('fireRoar', 0.7, { rate: 0.85, length: 2.4 })),
  stillwater: record(0.82, 0.45, clip('glacierBreak', 0.9, { length: 2.2 }), clip('shatter', 1, { rate: 0.8 }), clip('iceBurst', 0.9, { rate: 0.75 }), clip('tinkle', 0.6, { rate: 0.8, start: 0.12 })),
};
