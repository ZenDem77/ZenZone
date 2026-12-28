import { clip, record } from './clips.js';

export const CROSSING_RECORDINGS = {
  tripLeave: record(0.8, 0.6, clip('warp', 0.8, { rate: 0.8 }), clip('gust', 0.7, { rate: 0.7 }), clip('coldWind', 0.4, { length: 2.4, attack: 0.2 })),
  tripVoid: record(0.8, 0.7, clip('seaRumble', 0.7, { length: 3.4, attack: 0.8 }), clip('coldWind', 0.6, { length: 3.4, attack: 1, rate: 1.2 })),
  tripHoop: record(0.4, 0.6, clip('airSweep', 0.8, { rate: 0.7 }), clip('shimmer', 0.3, { rate: 1.3 })),
  tripLandValley: record(1, 0.6, clip('slam', 0.7, { rate: 0.75 }), clip('gust', 0.7), clip('rockFall', 0.4, { start: 0.1 })),
  tripLandHighland: record(1, 0.6, clip('slam', 0.7, { rate: 0.7 }), clip('iceBurst', 0.5, { rate: 0.8 }), clip('gust', 0.6, { rate: 0.8 })),
  tripValley: record(0.6, 0.9, clip('dawnBirds', 0.6, { length: 2.4, attack: 0.3 })),
  tripHighland: record(0.7, 0.9, clip('coldWind', 0.6, { length: 2.4, attack: 0.4 }), clip('handBell', 0.3, { rate: 0.8 })),
};
