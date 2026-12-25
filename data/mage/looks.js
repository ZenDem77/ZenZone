const hood = (fill, tip = -1.1) => ({ shape: 'symmetric', stance: 'hood', size: -tip - 1, fill, points: [[0.36, 0], [0.6, 0.36], [0.38, 0.8], [-0.2, 0.84], [-0.7, 0.46], [tip, 0.06], [tip - 0.1, 0]] });
const rim = (stroke, width = 3) => ({ shape: 'line', points: [[0.34, -0.5], [0.16, 0], [0.34, 0.5]], stroke, width });
const gem = (fill, glow, x = -0.16) => ({ shape: 'poly', fill, width: 1.8, points: [[x + 0.2, 0], [x, 0.14], [x - 0.24, 0], [x, -0.14]], glow: { radius: 0.62, color: glow, opacity: 0.6 } });
const pads = (fill, r = 0.36) => ({ shape: 'circle', x: -0.08, y: 0.86, r, mirror: true, fill });
const flameSign = [
  { shape: 'blob', points: [[-0.34, 0.32], [-0.06, 0.18], [0.44, 0.34], [-0.02, 0.44], [-0.3, 0.52]], stroke: '#d9541e', width: 1.6 },
];
const waveSign = [0.26, 0.42, 0.58].map((y) => ({ shape: 'line', points: [[-0.36, y], [-0.12, y - 0.07], [0.12, y + 0.05], [0.36, y - 0.02]], stroke: '#2a97a0', width: 1.7 }));
const flakeSign = [
  { shape: 'line', points: [[-0.3, 0.42], [0.3, 0.42]], stroke: '#4f8fc4', width: 1.7 },
  { shape: 'line', points: [[-0.15, 0.18], [0.15, 0.66]], stroke: '#4f8fc4', width: 1.7 },
  { shape: 'line', points: [[0.15, 0.18], [-0.15, 0.66]], stroke: '#4f8fc4', width: 1.7 },
];
const corners = (fill) => [-1, 1].flatMap((side) => [
  { shape: 'poly', fill, width: 1.6, points: [[side * 0.84, 1.02], [side * 0.5, 1.02], [side * 0.84, 0.66]], mirror: true },
]);

const smokeWing = [0, 1, 2].map((index) => ({
  shape: 'blob',
  at: [-0.3, 0.66],
  stance: index === 2 ? 'wing' : undefined,
  mirror: true,
  flap: { rate: 0.42 + index * 0.05, angle: 0.08 },
  fill: ['#2c2024', '#4a3238', '#6b444a'][index],
  points: [[0.16, 0], [0.1 - index * 0.1, 0.66], [-0.3 - index * 0.12, 1.55 - index * 0.32], [-0.66 - index * 0.06, 1.16 - index * 0.26], [-0.92 + index * 0.12, 1.02 - index * 0.3], [-0.5, 0.36], [-0.16, 0]],
}));
const wingBolt = (points) => ({ shape: 'line', at: [-0.3, 0.66], mirror: true, flap: { rate: 0.42, angle: 0.08 }, stroke: '#ffe0b0', width: 2.6, points, pulse: { rate: 1.4, depth: 0.65 } });
const iceWing = [0, 1, 2, 3].map((index) => ({
  shape: 'poly',
  at: [-0.32, 0.62],
  stance: index === 3 ? 'wing' : undefined,
  mirror: true,
  flap: { rate: 0.34, angle: 0.05 },
  fill: index % 2 ? '#eafaff' : '#a9d8f2',
  points: [[0.14 - index * 0.14, 0], [0.16 - index * 0.3, 0.8], [0.02 - index * 0.4, 1.62 - index * 0.26], [-0.22 - index * 0.3, 0.78 - index * 0.12], [-0.12 - index * 0.14, 0]],
}));

export const MAGE_LOOKS = {
  emberMage: {
    color: '#ef6a2c',
    accent: '#ffb27a',
    cape: { width: 0.72, flare: 1, length: 1.8, color: '#4a2320', trim: '#ff8f3d', trimWidth: 4, ragged: 0.34 },
    under: [pads('#5e2a20', 0.38)],
    over: [hood('#5e2a20'), rim('#ffb27a', 3.5), gem('#ffd9a8', '#ff8f3d')],
    weapon: {
      cover: '#5e2a20', edge: '#ff8f3d', page: '#fff0da', ink: '#b5502a', spine: '#2e1512',
      orb: { color: '#ff8f3d', core: '#fff3d8', glow: 0.72 },
      signs: flameSign,
      hand: { color: '#8a3a22' },
    },
  },
  pyromancer: {
    color: '#56210f',
    accent: '#ff9f57',
    cape: { width: 0.82, flare: 1.2, length: 2.05, color: '#2c1512', trim: '#ff7a2c', trimWidth: 6, ragged: 0.42 },
    under: [
      { shape: 'symmetric', stance: 'mantle', fill: '#7a3318', points: [[0.3, 0], [0.42, 0.7], [-0.02, 1.2], [-0.62, 1.02], [-1.06, 0.42], [-1.1, 0]] },
      pads('#3a1a12', 0.34),
    ],
    over: [
      hood('#7a3318', -1.18),
      rim('#ffb27a', 4),
      { shape: 'poly', mirror: true, fill: '#3a1a12', width: 2, points: [[0.3, 0.6], [0.62, 0.78], [0.2, 1.02], [-0.2, 0.86]] },
      gem('#ffc98c', '#ff7a2c'),
    ],
    weapon: {
      size: 0.68, cover: '#33302f', edge: '#ff9f57', page: '#ffe9cc', ink: '#a8421c', spine: '#151313',
      orb: { color: '#ff7a2c', core: '#ffeec8', glow: 0.82, radius: 0.19 },
      signs: flameSign,
      charms: corners('#8d8880'),
      hand: { color: '#3a1a12' },
    },
  },
  cataclyst: {
    color: '#ffc2a0',
    accent: '#ffb066',
    cape: { width: 0.8, flare: 1.3, length: 2.35, color: '#2c2024', trim: '#ff8f3d', trimWidth: 6, ragged: 0.36 },
    under: [...smokeWing, wingBolt([[-0.06, 0.2], [-0.3, 0.5], [-0.16, 0.68], [-0.44, 1.02]])],
    over: [
      { shape: 'symmetric', stance: 'hood', size: 0.16, fill: '#3d2a2c', points: [[0.5, 0], [0.44, 0.44], [0, 0.66], [-0.55, 0.5], [-0.8, 0]] },
      { shape: 'rays', stance: 'crown', count: 7, from: 0.5, to: [0.94, 0.74], spread: 0.24, fill: '#ff8f3d' },
      { shape: 'rays', count: 7, from: 0.46, to: [0.72, 0.56], spread: 0.2, fill: '#fff0cf', stroke: null },
      { shape: 'circle', r: 0.34, fill: '#3d2a2c', stroke: null },
      gem('#fff0cf', '#ff8f3d', 0.02),
    ],
    aura: {
      stance: 'halo',
      parts: [{ shape: 'circle', r: 0.1, stroke: null, glow: { radius: 2.4, color: '#ff9f57', opacity: 0.3 }, pulse: { rate: 0.9, depth: 0.4 } }],
      motes: { count: 10, color: '#ffb066', size: 2.6, radius: 1.6, rate: 0.6, rise: 1.8 },
    },
    weapon: {
      size: 0.7, cover: '#221a1c', edge: '#ff8f3d', page: '#ffcf8f', ink: '#a5320e', spine: '#ff7a2c',
      orb: { color: '#ffb066', core: '#ffffff', glow: 1, radius: 0.2 },
      signs: flameSign,
      charms: [{ shape: 'line', mirror: true, points: [[-0.8, 0.94], [-0.3, 0.98], [0.1, 0.92], [0.8, 0.96]], stroke: '#ffcf6a', width: 2.4, pulse: { rate: 0.8, depth: 0.5 } }, ...corners('#4a3a3c')],
      hand: { color: '#3d2a2c' },
    },
  },
  tideMage: {
    color: '#167f8c',
    accent: '#8ae6df',
    cape: { width: 0.74, flare: 1.12, length: 1.85, color: '#134a56', trim: '#8ae6df', trimWidth: 3.5 },
    under: [
      { shape: 'blob', mirror: true, stance: 'mantle', fill: '#176a74', points: [[0.42, 0.6], [0.5, 1.1], [0.02, 1.42], [-0.5, 1.22], [-0.42, 0.62]] },
    ],
    over: [hood('#176a74'), rim('#c9fbf5', 3.5), gem('#e2fffc', '#5fd6cf')],
    weapon: {
      cover: '#14505c', edge: '#8ae6df', page: '#f0fffd', ink: '#2a97a0', spine: '#0a2c36',
      orb: { color: '#5fd6cf', core: '#ffffff', glow: 0.72 },
      signs: waveSign,
      charms: [0, 2.1, 4.2].map((turn) => ({ shape: 'circle', spin: 1.1, x: Math.cos(turn) * 1.34, y: Math.sin(turn) * 1.34, r: 0.13, fill: '#8ae6df', width: 1.5 })),
      hand: { color: '#176a74' },
    },
  },
  cryomancer: {
    color: '#8fb0dc',
    accent: '#d6ecff',
    cape: { width: 0.86, flare: 1.2, length: 2.05, color: '#2b4a7a', trim: '#f4fbff', trimWidth: 7, ragged: 0.2 },
    under: [
      { shape: 'rays', count: 16, from: 0.92, to: [1.36, 1.22], spread: 0.23, fill: '#f4fbff' },
      ...[0.42, 0.1, -0.22].map((x, index) => ({ shape: 'poly', mirror: true, fill: '#bfe4fa', width: 2, points: [[x + 0.14, 0.82], [x + 0.02, 1.5 - index * 0.12], [x - 0.12, 0.84]] })),
    ],
    over: [hood('#3c639a', -1.16), rim('#f4fbff', 5), gem('#ffffff', '#9fd4ff')],
    weapon: {
      size: 0.68, cover: '#3a78a8', edge: '#e2f6ff', page: '#ffffff', ink: '#4f8fc4', spine: '#1c3f66',
      orb: { color: '#9fd8f5', core: '#ffffff', glow: 0.8, radius: 0.19 },
      signs: flakeSign,
      charms: [...corners('#d6f1ff'), { shape: 'poly', mirror: true, fill: '#d6f1ff', width: 1.6, points: [[-0.3, 1.02], [-0.16, 1.36], [-0.02, 1.02]] }],
      hand: { color: '#3c639a' },
    },
  },
  winterborn: {
    color: '#18265c',
    accent: '#a9d8f2',
    cape: { width: 0.84, flare: 1.35, length: 2.4, color: '#101a42', trim: '#a9d8f2', trimWidth: 5 },
    under: [...iceWing],
    over: [
      { shape: 'symmetric', stance: 'hood', size: 0.16, fill: '#233a80', points: [[0.5, 0], [0.44, 0.44], [0, 0.66], [-0.55, 0.5], [-0.8, 0]] },
      { shape: 'rays', stance: 'crown', count: 8, from: 0.5, to: [1, 0.72], spread: 0.17, fill: '#d6f1ff' },
      { shape: 'circle', r: 0.44, fill: '#233a80' },
      gem('#ffffff', '#a9d8f2', 0.02),
    ],
    aura: {
      stance: 'halo',
      parts: [{ shape: 'circle', r: 0.1, stroke: null, glow: { radius: 2.4, color: '#a9d8f2', opacity: 0.26 }, pulse: { rate: 0.5, depth: 0.4 } }],
      motes: { count: 9, color: '#eafaff', size: 2.2, radius: 1.85, rate: 0.32, star: true },
    },
    weapon: {
      size: 0.7, cover: '#1d2f6e', edge: '#d6f1ff', page: '#d9f3ff', ink: '#3f7fc0', spine: '#0c1434',
      orb: { color: '#c4e8fb', core: '#ffffff', glow: 1, radius: 0.2 },
      signs: flakeSign,
      charms: [...corners('#ffffff'), { shape: 'line', points: [[-0.6, 0.12], [0.6, 0.12]], mirror: true, stroke: '#ffffff', width: 1.4 }],
      hand: { color: '#233a80' },
    },
  },
};

