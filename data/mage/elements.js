const STAR = [[1, 0], [0.24, 0.24], [0, 1], [-0.24, 0.24], [-1, 0], [-0.24, -0.24], [0, -1], [0.24, -0.24]];
const FLAME = [[0, 1], [-0.62, 0.62], [-0.66, 0.02], [-0.22, -0.4], [-0.06, -1.15], [0.4, -0.5], [0.7, 0.08], [0.58, 0.66]];
const DROP = [[0, 0.92], [-0.62, 0.62], [-0.64, 0.02], [-0.16, -0.62], [0, -1.15], [0.16, -0.62], [0.64, 0.02], [0.62, 0.62]];

export const ELEMENT_SIGNS = {
  ring: { gap: 17, spread: 0.62, sway: 0.09, rate: 2.2, size: 7.5, dimmed: 0.3 },
  pop: { duration: 0.22, scale: 1.75 },
  fade: 0.6,
  flames: { count: 5, height: 15, width: 8, rate: 9, opacity: 0.85 },
  drips: { count: 3, rate: 1.3, length: 9, width: 3.4, opacity: 0.85 },
  shell: { corners: 9, grow: 1.24, rough: 0.13, fill: 0.5, line: 3, facets: 4, open: 0.12, warn: 0.5 },
};

export const ELEMENTS = {
  arcane: {
    kind: 'mark',
    max: 3,
    time: 4,
    slow: 0,
    sound: 'mageMark',
    pitch: 0.12,
    colors: { deep: '#8a2f86', mid: '#ff9cec', core: '#ffffff' },
    sign: { shape: 'poly', points: STAR, fill: '#ff9cec', stroke: '#4a1d4c', width: 2 },
    bolt: { multiplier: 1, sound: 'mageBolt', hit: null, tail: 30, wobble: 1.5, rate: 26, head: STAR, spin: 7, size: 11 },
  },
  fire: {
    kind: 'burn',
    max: 3,
    time: 3,
    slow: 0,
    sound: 'burnMark',
    pitch: 0.1,
    tick: { every: 1, damage: 0.1, sound: 'burnTick', sparks: { count: 3, duration: 0.3, speed: 120, size: 4 } },
    colors: { deep: '#a53a12', mid: '#ff8f3d', core: '#fff0cf', smoke: '#3a2420' },
    sign: { shape: 'blob', points: FLAME, fill: '#ff8f3d', stroke: '#3a2420', width: 2 },
    bolt: { multiplier: 0.85, sound: 'fireBolt', hit: 'fireHit', tail: 38, wobble: 4.2, rate: 34, head: FLAME, turn: Math.PI / 2, spin: 0, size: 11 },
    hop: { duration: 0.24, height: 34, size: 8 },
  },
  water: {
    kind: 'soak',
    max: 3,
    time: 4,
    slow: 0.1,
    sound: 'soakMark',
    pitch: -0.12,
    colors: { deep: '#0f5f66', mid: '#5fd6cf', core: '#f2fffd' },
    sign: { shape: 'blob', points: DROP, fill: '#5fd6cf', stroke: '#0c3a44', width: 2 },
    bolt: { multiplier: 0.95, sound: 'waterBolt', hit: 'waterHit', tail: 34, wobble: 2.4, rate: 20, head: DROP, turn: Math.PI / 2, spin: 0, size: 11 },
    ice: {
      linger: 0.7,
      wait: 4,
      bossWait: 10,
      bossShare: 0.5,
      colors: { deep: '#3f86a8', mid: '#bfeaf5', core: '#ffffff', dark: '#173a52' },
    },
  },
};
