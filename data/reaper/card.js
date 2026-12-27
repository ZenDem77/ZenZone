import { REAPER_CLASS_COLOR } from './figure.js';

const INK = '#17100f';
const POLE = [[1.5, 0.9], [-1.7, 0.98]];
const BLADE = [[1.36, 0.94], [1.9, 0.1], [1.42, -1.1], [1.36, -0.2], [1.02, 0.62]];

const tails = (color, count, length) => ({ tails: count, flare: 0.3, length, width: 0.34, color, trim: color, trimWidth: 2 });

export const REAPER_CARD = {
  angle: 0.35,
  figure: {
    color: REAPER_CLASS_COLOR,
    look: {
      over: [
        { shape: 'symmetric', fill: '#4a4548', points: [[0.5, 0], [0.62, 0.36], [0.4, 0.78], [-0.2, 0.84], [-0.72, 0.48], [-1.2, 0.06], [-1.3, 0]] },
        { shape: 'line', points: [[0.66, -0.26], [0.72, -0.12]], stroke: '#efe6d8', width: 5 },
        { shape: 'line', points: [[0.72, 0.12], [0.66, 0.26]], stroke: '#efe6d8', width: 5 },
        { shape: 'line', points: POLE, stroke: INK, width: 9 },
        { shape: 'line', points: POLE, stroke: '#5b4a3f', width: 4.5 },
        { shape: 'poly', points: BLADE, fill: '#8f8b8c' },
      ],
    },
  },
  looks: {
    laughing: { color: '#4a4043', cape: tails('#35292d', 2, 1.5) },
    psycho: { color: '#372a2f', cape: tails('#5a1118', 2, 1.7) },
    death: { color: '#f6dcd9', cape: tails('#cfc4b3', 3, 1.9) },
  },
};
