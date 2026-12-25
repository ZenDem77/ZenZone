import { KATANA_CLASS_COLOR } from './figure.js';

const INK = '#1f2a3a';
const SHEATH = [[0.62, 0.72], [-0.2, 0.98], [-1.05, 1.04], [-1.7, 0.92]];
const HANDLE = [[0.7, 0.7], [1.3, 0.42]];

const tails = (color, count, length) => ({ tails: count, flare: 0.3, length, width: 0.3, color, trim: color, trimWidth: 2 });

export const KATANA_CARD = {
  angle: 0.35,
  figure: {
    color: KATANA_CLASS_COLOR,
    look: {
      over: [
        { shape: 'line', points: SHEATH, stroke: INK, width: 10 },
        { shape: 'line', points: SHEATH, stroke: '#4d4468', width: 5 },
        { shape: 'line', points: HANDLE, stroke: INK, width: 9 },
        { shape: 'line', points: HANDLE, stroke: '#cdc6da', width: 4 },
        { shape: 'line', points: [[0.56, 0.48], [0.78, 0.92]], stroke: INK, width: 5 },
      ],
    },
  },
  looks: {
    duelist: { color: '#a99be0', cape: tails('#5b4e9b', 1, 1.5) },
    blademaster: { color: '#5a4f8f', cape: tails('#b9b0d8', 1, 1.6) },
    kensei: { color: '#d9d2f2', cape: tails('#8f82cc', 2, 1.6) },
  },
};
