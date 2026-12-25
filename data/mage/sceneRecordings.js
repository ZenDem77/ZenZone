import { clip, record } from '../clips.js';

export const MAGE_SCENE_RECORDINGS = {
  cinderGather: record(0.6, 0.55, clip('fireSurge', 0.8, { rate: 0.7, length: 1.1, attack: 0.1 }), clip('stoneGrind', 0.5, { rate: 0.7, start: 0.2, length: 0.9 })),
  cinderBook: record(0.5, 0.3, clip('flare', 0.8, { rate: 0.8, start: 0.12 }), clip('ember', 0.8, { rate: 1, start: 0.2, length: 0.6 })),
  cinderInk: record(0.6, 0.5, clip('fireBurst', 0.9, { rate: 0.9 }), clip('spark', 0.6, { rate: 0.9 })),
  cinderPebble: record(0.55, 0.45, clip('blast', 0.6, { rate: 1.2, start: 0.1, length: 0.7 }), clip('rockBreak', 0.7, { rate: 1.1, start: 0.1 })),
  cinderBolt: record(0.55, 0.45, clip('thunderCrack', 0.9, { rate: 0.95, length: 1.1 }), clip('spark', 0.6)),
  cinderFall: record(0.7, 0.55, clip('fireRoar', 0.9, { rate: 0.8, length: 0.9 }), clip('gust', 0.7, { rate: 0.7, length: 0.7 })),
  cinderSlow: record(0.5, 0.6, clip('fireRoar', 0.7, { rate: 0.4, length: 1.35, attack: 0.25 }), clip('stoneGrind', 0.6, { rate: 0.4, length: 1.3, attack: 0.3 })),
  cinderVein: record(0.45, 0.55, clip('rockBreak', 0.6, { rate: 1.3, length: 0.3 }), clip('flare', 0.6, { rate: 1.1, length: 0.4 })),
  cinderTouch: record(0.4, 0.75, clip('stoneGrind', 0.6, { rate: 1.1, length: 0.22 })),
  cinderCrush: record(1, 0.5, clip('rockslide', 0.9, { from: 3.15, rate: 0.9, length: 1.8, attack: 0.05 }), clip('fireBurst', 0.9, { rate: 0.65 }), clip('rockBreak', 0.8, { rate: 0.65 })),
  cinderfallSolid: record(1.5, 0.55, clip('boom', 1, { rate: 0.75 }), clip('slam', 0.8, { rate: 0.6 }), clip('rockBreak', 1, { rate: 0.6 }), clip('fireRoar', 0.9, { rate: 0.75, start: 0.02, length: 2.4 })),

  stillGather: record(0.45, 0.65, clip('coldWind', 0.7, { rate: 0.8, length: 1.1, attack: 0.2 }), clip('shimmer', 0.5, { rate: 0.8, length: 1, attack: 0.2 })),
  stillBook: record(0.45, 0.6, clip('iceFreeze', 0.8, { rate: 1.1, length: 0.8 }), clip('tinkle', 0.5, { rate: 1.1, start: 0.12 })),
  stillInk: record(0.55, 0.5, clip('shatter', 0.9), clip('iceCrack', 0.7, { rate: 0.9, length: 0.5 })),
  stillJet: record(0.6, 0.45, clip('steamRoar', 0.6, { rate: 1.3, length: 0.5, attack: 0.03 }), clip('seaRumble', 0.8, { rate: 1.5, length: 0.6, attack: 0.03 })),
  stillWave: record(0.85, 0.45, clip('seaRumble', 1, { rate: 1, length: 0.9, attack: 0.1 }), clip('gust', 0.6, { rate: 0.8, length: 0.8 })),
  stillSlow: record(0.5, 0.6, clip('glacierGroan', 0.8, { rate: 0.8, length: 1.35, attack: 0.25 }), clip('seaRumble', 0.6, { rate: 0.5, length: 1.3, attack: 0.1 })),
  stillIce: record(0.55, 0.45, clip('glacierCracks', 0.8, { rate: 1.2, length: 0.6 }), clip('iceFreeze', 0.8, { rate: 1.2, length: 0.6 })),
  stillTouch: record(0.45, 0.65, clip('iceCrack', 0.9, { rate: 1.1, length: 0.3 })),
  stillBreak: record(0.8, 0.45, clip('glacierBreak', 0.9, { rate: 0.95, length: 1.8 }), clip('shatter', 1, { rate: 0.75 }), clip('iceBurst', 0.9, { rate: 0.8 })),
  stillRain: record(0.6, 0.5, clip('tinkle', 0.9), clip('tinkle', 0.7, { rate: 1.2, start: 0.2 }), clip('tinkle', 0.6, { rate: 0.85, start: 0.42 })),
  stillwaterSolid: record(1.7, 0.55, clip('boom', 0.8, { rate: 0.9 }), clip('glacierBreak', 1, { rate: 0.8, length: 2.2 }), clip('shatter', 1, { rate: 0.65 }), clip('iceBurst', 0.9, { rate: 0.65 }), clip('seaRumble', 0.7, { rate: 0.9, length: 1.2 })),
};
