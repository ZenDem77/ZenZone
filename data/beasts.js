const SMOKE = '#4b1a2d';
const DEEP = '#2b0d1a';
const PALE = '#a5636a';
const EDGE = '#f1dcc6';
const EYE = '#fff8e2';

const shell = (parts) => [...parts.map((part) => ({ ...part, fill: null, stroke: EDGE, width: 3.6 })), ...parts.map((part) => ({ fill: SMOKE, ...part, stroke: null }))];
const paw = (from, size, late = 0) => ({ shape: 'blob', at: from, mirror: true, step: { reach: 0.3, late }, fill: DEEP, stroke: EDGE, width: 1.8, points: [[size, 0], [size * 0.9, size * 0.5], [-size, size * 0.42], [-size, -size * 0.42], [size * 0.9, -size * 0.5]] });
const eyes = (x, y, r) => ({ shape: 'circle', x, y, r, mirror: true, fill: EYE, stroke: null, glow: { radius: r * 3.4, color: '#ffe9c8', opacity: 0.55 } });
const jagged = (points) => ({ shape: 'poly', points: [...points, ...points.filter(([, y]) => y !== 0).reverse().map(([x, y]) => [x, -y])] });

const dog = ({ wide, tail, muzzle, ear }) => ({
  legs: [paw([0.74, 0.4 * wide], 0.36), paw([-0.72, 0.42 * wide], 0.38, 0.5)],
  parts: [
    ...shell([
      { shape: 'blob', at: [-1, 0], flap: { rate: 1.3, angle: 0.28 }, points: [[0.2, -0.12], [-0.3, -0.24 * tail], [-0.85, -0.38 * tail], [-1.5, 0], [-0.85, 0.38 * tail], [-0.3, 0.24 * tail], [0.2, 0.12]] },
      { shape: 'symmetric', points: [[0.7, 0], [0.5, 0.4 * wide], [-0.1, 0.36 * wide], [-0.7, 0.46 * wide], [-1.12, 0.28 * wide], [-1.2, 0]] },
      jagged([[1, 0], [0.92, 0.5 * wide], [0.52, 0.74 * wide], [0.46, 0.5 * wide], [0.06, 0.62 * wide], [0.1, 0.34 * wide], [-0.2, 0]]),
      { shape: 'poly', at: [0.96, 0.24], mirror: true, points: [[0.24, 0], [-0.3 - ear, 0.36 + ear], [-0.22, -0.06]] },
      { shape: 'symmetric', at: [1.02, 0], points: [[muzzle, 0], [muzzle * 0.92, 0.16], [0.44, 0.2], [0.22, 0.42], [-0.2, 0.44], [-0.42, 0]] },
    ]),
    { shape: 'blob', at: [-1, 0], flap: { rate: 1.3, angle: 0.28 }, fill: PALE, stroke: null, points: [[-0.86, -0.15], [-1.36, 0], [-0.86, 0.15], [-0.66, 0]] },
    { shape: 'symmetric', fill: DEEP, stroke: null, points: [[0.62, 0], [0.4, 0.26 * wide], [0, 0.13], [-0.5, 0.19], [-1, 0.1], [-1.1, 0]] },
    { shape: 'poly', at: [0.96, 0.24], mirror: true, fill: DEEP, stroke: null, points: [[0.08, 0.05], [-0.2 - ear * 0.7, 0.25 + ear * 0.7], [-0.14, 0.02]] },
    { shape: 'symmetric', at: [1.02, 0], fill: PALE, stroke: null, points: [[muzzle * 0.8, 0], [muzzle * 0.7, 0.08], [0.3, 0.08], [0.1, 0]] },
    { shape: 'circle', x: 1 + muzzle * 0.94, y: 0, r: 0.09, fill: DEEP, stroke: null },
    eyes(1.32, 0.2, 0.09),
  ],
});

const claws = (x, y, color, width) => [-0.11, 0, 0.11].map((side) => ({ shape: 'line', at: [x, y], mirror: true, stroke: color, width, points: [[0.02, side], [0.2, side * 1.35]] }));

const BEAR = {
  legs: [paw([0.72, 0.68], 0.4), paw([-0.78, 0.62], 0.4, 0.5)],
  parts: [
    ...shell([
      { shape: 'circle', x: -1.14, y: 0, r: 0.15 },
      { shape: 'symmetric', points: [[0.72, 0], [0.6, 0.66], [0, 0.8], [-0.7, 0.82], [-1.12, 0.46], [-1.18, 0]] },
      jagged([[1.02, 0], [0.9, 0.52], [0.6, 0.86], [0.42, 0.72], [0.12, 0.9], [0.06, 0.6], [-0.1, 0]]),
      { shape: 'circle', x: 0.84, y: 0.4, r: 0.17, mirror: true },
      { shape: 'symmetric', at: [1.02, 0], points: [[0.6, 0], [0.56, 0.2], [0.3, 0.26], [0.16, 0.44], [-0.26, 0.46], [-0.44, 0]] },
    ]),
    { shape: 'symmetric', fill: DEEP, stroke: null, points: [[0.66, 0], [0.46, 0.4], [0.1, 0.46], [-0.4, 0.3], [-0.96, 0.24], [-1.06, 0]] },
    { shape: 'circle', x: 0.84, y: 0.41, r: 0.085, mirror: true, fill: PALE, stroke: null },
    { shape: 'symmetric', at: [1.02, 0], fill: PALE, stroke: null, points: [[0.5, 0], [0.46, 0.15], [0.24, 0.15], [0.14, 0]] },
    { shape: 'circle', x: 1.53, y: 0, r: 0.075, fill: DEEP, stroke: null },
    eyes(1.24, 0.21, 0.065),
  ],
  trims: {
    warden: [
      { shape: 'line', points: [[0.72, -0.5], [0.8, 0], [0.72, 0.5]], stroke: EDGE, width: 7 },
      { shape: 'line', points: [[0.72, -0.5], [0.8, 0], [0.72, 0.5]], stroke: '#c79a45', width: 4.5 },
    ],
    beastbound: [
      { shape: 'line', points: [[0.72, -0.5], [0.8, 0], [0.72, 0.5]], stroke: '#c79a45', width: 4.5 },
      ...[-0.5, -0.24, 0.02].map((x) => ({ shape: 'line', mirror: true, stroke: '#f3e7a0', width: 3.4, points: [[x + 0.12, 0.3], [x - 0.14, 0.66]], pulse: { rate: 0.7, depth: 0.45 } })),
    ],
    titanWarden: [
      ...[[-0.62, 0.42, 0.3], [-0.1, 0.52, 0.32], [0.42, 0.5, 0.27]].map(([x, y, size]) => ({ shape: 'poly', at: [x, y], mirror: true, fill: '#8b8d86', stroke: '#33302f', width: 2, points: [[size, 0.02], [size * 0.3, size * 0.8], [-size * 0.8, size * 0.6], [-size, -size * 0.3], [0, -size * 0.75]] })),
      { shape: 'poly', at: [-0.36, 0], fill: '#a4a69d', stroke: '#33302f', width: 2, points: [[0.36, 0], [0, 0.22], [-0.42, 0], [0, -0.22]] },
      { shape: 'line', points: [[0.72, -0.44], [0.84, 0], [0.72, 0.44]], stroke: '#f0b463', width: 4 },
    ],
    wildheart: [
      { shape: 'blob', at: [-0.2, 0], fill: '#ffd2d9', stroke: null, glow: { radius: 0.9, color: '#ff9fb0', opacity: 0.6 }, pulse: { rate: 1.1, depth: 0.35 }, points: [[-0.42, 0], [0.06, 0.4], [0.32, 0.34], [0.34, 0.12], [0.16, 0], [0.34, -0.12], [0.32, -0.34], [0.06, -0.4]] },
      { shape: 'line', points: [[0.72, -0.5], [0.8, 0], [0.72, 0.5]], stroke: '#ffc2cc', width: 4.5 },
      ...claws(0.92, 0.7, '#ffe3e7', 3),
    ],
  },
};

export const BEAST_RULES = {
  most: 6,
  leash: 500,
  calmAfter: 4,
  stuckAfter: 0.8,
  repath: 0.45,
  turnRate: 13,
  slack: 26,
  fade: { in: 0.22, out: 0.45 },
  follow: { distance: 66, spread: 0.62, settle: 18 },
  opacity: 0.92,
  growth: 6,
  shadow: { color: '#1a0d16', opacity: 0.3 },
  smoke: { color: '#4a1a2e', count: 5, gap: 0.05, size: 0.5, opacity: 0.32, drift: 0.35 },
  spots: { tries: 12, step: 20 },
};

export const BEASTS = {
  wolf: {
    radius: 20,
    speed: 350,
    most: 2,
    life: 12,
    strike: { multiplier: 0.45, every: 1, reach: 16, windup: 0.13, duration: 0.3, lunge: 18, sound: 'wolfBite' },
    look: dog({ wide: 1, tail: 1, muzzle: 0.86, ear: 0.06 }),
  },
  hound: {
    radius: 14,
    speed: 390,
    most: 4,
    life: 10,
    strike: { multiplier: 0.15, every: 1, reach: 14, windup: 0.1, duration: 0.26, lunge: 15, sound: 'houndBite' },
    look: dog({ wide: 0.86, tail: 0.6, muzzle: 1, ear: 0.18 }),
  },
  bear: {
    radius: 32,
    speed: 300,
    most: 1,
    strike: {
      multiplier: 1.1,
      sideShare: 0.6,
      every: 1.2,
      reach: 40,
      windup: 0.2,
      duration: 0.42,
      lunge: 14,
      sound: 'bearSwipe',
      range: 110,
      arc: 100,
      sweep: { color: '#ffe3c4', life: 0.24, width: 15, marks: 4, gap: 0.17, opacity: 0.85 },
    },
    look: BEAR,
  },
};
