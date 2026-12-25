import { ZEN_ULTIMATE } from '../zenUltimate.js';

export const END_OF_WORLD = { clip: 'end-of-the-world', seconds: 16.584, gain: 6, seam: 0.03, spare: 0.5 };

const { clip, seconds, gain, seam, spare } = END_OF_WORLD;
const { duration } = ZEN_ULTIMATE.warning;

export const endOfWorld = (ends) => ({ kind: 'clip', at: 0, clip, from: seconds - ends, length: ends, fadeIn: seam, fadeOut: seam, gain });

export const endOfWorldWarning = (ends, level) => ({
  seconds: duration + spare,
  level: [[0, level]],
  layers: [{ kind: 'clip', at: 0, clip, from: seconds - ends - duration, length: duration + spare, fadeIn: 0.25, fadeOut: seam, gain }],
});
