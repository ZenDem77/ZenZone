const DARK = '#1f2a3a';

const hood = (fill, tip = -1.15) => ({ shape: 'symmetric', stance: 'hood', size: -tip - 1, fill, points: [[0.34, 0], [0.62, 0.36], [0.4, 0.82], [-0.2, 0.86], [-0.72, 0.48], [tip, 0.06], [tip - 0.1, 0]] });
const fur = (fill, count, tips) => ({ shape: 'rays', count, from: 0.92, to: tips, spread: 0.23, fill });
const earAt = (at, points, fill, inner) => [
  { shape: 'poly', at, mirror: true, stance: 'ears', fill, points },
  { shape: 'poly', at, mirror: true, fill: inner, stroke: null, points: points.map(([x, y]) => [x * 0.55 - 0.02, y * 0.55 + 0.03]) },
];
const antler = (fill, size) => ({ shape: 'poly', stance: 'antlers', size, mirror: true, fill, points: [[0.12, 0.42], [0, 0.6], [0.1, 0.95 * size], [-0.12, 1.32 * size], [0.02, 1.36 * size], [0.22, 1.08 * size], [0.4, 1.5 * size], [0.54, 1.44 * size], [0.36, 0.98 * size], [0.7, 1.12 * size], [0.76, 0.98 * size], [0.32, 0.78 * size], [0.26, 0.5]] });
const heart = (at, size, fill, glow) => ({ shape: 'blob', stance: 'heart', at, fill, stroke: null, glow: { radius: size * 2.4, color: glow, opacity: 0.8 }, pulse: { rate: 1.1, depth: 0.3 }, points: [[-1, 0], [0.12, 0.92], [0.78, 0.84], [0.84, 0.3], [0.4, 0], [0.84, -0.3], [0.78, -0.84], [0.12, -0.92]].map(([x, y]) => [x * size, y * size]) });

export const SUMMON_LOOKS = {
  houndmaster: {
    color: '#c2476b',
    accent: '#ffc9d6',
    under: [fur('#6d4a3d', 15, [1.38, 1.24, 1.32])],
    over: [
      hood('#8c3350'),
      { shape: 'line', points: [[0.36, -0.52], [0.16, 0], [0.36, 0.52]], stroke: '#f3dfc6', width: 3.5 },
      ...[-0.34, 0, 0.34].map((y) => ({ shape: 'poly', at: [0.74, y], fill: '#f7ead2', width: 1.8, points: [[-0.1, -0.07], [0.2, 0], [-0.1, 0.07]] })),
    ],
    weapon: {
      pole: { color: '#6b4632', wrap: { from: 0.28, to: 0.5, color: '#ffc9d6', width: 7 } },
      hook: { color: '#6b4632' },
      bell: { color: '#e8b154', shade: '#a8702a' },
      charms: [{ shape: 'line', points: [[0.62, 1.08], [0.62, 1.4]], stroke: '#f3dfc6', width: 2 }, { shape: 'poly', at: [0.62, 1.42], fill: '#f7ead2', width: 1.6, points: [[-0.08, -0.05], [0, 0.24], [0.08, -0.05]] }],
    },
  },
  packAlpha: {
    color: '#641c3c',
    accent: '#ff9db4',
    cape: { width: 0.76, flare: 1.05, length: 2, color: '#3b1526', trim: '#d9748c', trimWidth: 3, ragged: 0.4 },
    under: [fur('#4a2b33', 14, [1.44, 1.26])],
    over: [
      hood('#4a1a30', -1.25),
      ...earAt([0.12, 0.5], [[0.26, -0.08], [0.06, 0.62], [-0.34, 0.1]], '#4a1a30', '#d9748c'),
      { shape: 'circle', x: 0.44, y: 0.22, r: 0.1, mirror: true, fill: '#ffe3ea', stroke: null, glow: { radius: 0.4, color: '#ff9db4', opacity: 0.9 } },
    ],
    weapon: {
      bells: 2,
      pole: { color: '#3d2430', wrap: { from: 0.28, to: 0.5, color: '#ff9db4', width: 7 } },
      hook: { color: '#3d2430' },
      bell: { color: '#f0c46a', shade: '#a8702a' },
      hand: { radius: 0.24, color: '#8c3350' },
    },
  },
  wildSovereign: {
    color: '#fbe9e6',
    accent: '#ffc3a8',
    cape: { width: 0.84, flare: 1.35, length: 2.45, color: '#5c2338', trim: '#fff2e0', trimWidth: 6, ragged: 0.3 },
    under: [fur('#fff6ea', 18, [1.52, 1.34, 1.44])],
    over: [
      { shape: 'symmetric', stance: 'hood', size: 0.3, fill: '#c9b59a', points: [[0.52, 0], [0.42, 0.46], [0, 0.66], [-0.55, 0.5], [-0.8, 0]] },
      antler('#fffaf0', 1),
      { shape: 'poly', fill: '#c2476b', points: [[0.3, 0], [0.04, 0.17], [-0.24, 0], [0.04, -0.17]], glow: { radius: 0.7, color: '#ffc3a8', opacity: 0.6 } },
    ],
    aura: {
      stance: 'hounds',
      parts: [0, 2.094, 4.189].flatMap((turn) => {
        const at = (radius, shift) => [Math.cos(turn + shift) * radius, Math.sin(turn + shift) * radius];
        return [{ shape: 'blob', spin: 0.7, fill: '#ffc3a8', stroke: null, opacity: 0.8, glow: { radius: 0.01, color: '#ffc3a8', opacity: 0.1 }, points: [at(1.92, 0.34), at(2.06, 0.2), at(2, 0), at(1.98, -0.3), at(1.8, -0.24), at(1.78, 0), at(1.76, 0.2)] }];
      }),
      motes: { count: 6, color: '#fff2e0', size: 2.2, radius: 1.8, rate: 0.35 },
    },
    weapon: {
      bells: 2,
      pole: { color: '#efe3cf', wrap: { from: 0.24, to: 0.54, color: '#c2476b', width: 7 } },
      hook: { color: '#efe3cf' },
      bell: { size: 0.86, color: '#ffd98a', shade: '#c2476b' },
      charms: [{ shape: 'poly', at: [1.2, 1.04], fill: '#fffaf0', width: 1.8, points: [[-0.1, 0], [0.02, 0.46], [0.12, 0.28], [0.3, 0.42], [0.18, 0]] }],
      hand: { radius: 0.24, color: '#c9b59a' },
    },
  },
  warden: {
    color: '#c08a36',
    accent: '#f0d58c',
    under: [
      { shape: 'circle', x: -0.12, y: 0.88, r: 0.46, mirror: true, fill: '#5d4a33' },
      { shape: 'symmetric', stance: 'mantle', fill: '#5d4a33', points: [[0.2, 0], [0.3, 0.7], [-0.2, 1.16], [-0.9, 0.95], [-1.2, 0.4], [-1.24, 0]] },
    ],
    over: [
      { shape: 'symmetric', stance: 'hood', size: 0.12, fill: '#7a6040', points: [[0.5, 0], [0.44, 0.44], [0, 0.66], [-0.55, 0.5], [-0.76, 0]] },
      { shape: 'line', points: [[0.34, -0.42], [0.42, 0], [0.34, 0.42]], stroke: '#f0d58c', width: 4.5 },
    ],
    weapon: {
      pole: { width: 8, color: '#54412f', wrap: { from: 0.26, to: 0.52, color: '#b8923f', width: 8 } },
      hook: { color: '#54412f' },
      bell: { size: 0.92, color: '#7d8790', shade: '#4d5660' },
    },
  },
  beastbound: {
    color: '#4c4d24',
    accent: '#e9dc8c',
    cape: { width: 0.86, flare: 1.2, length: 2, color: '#4a3527', trim: '#8a6a4c', trimWidth: 6, ragged: 0.26 },
    under: [fur('#6d5139', 13, [1.46, 1.3])],
    over: [
      { shape: 'symmetric', stance: 'hood', size: 0.2, fill: '#5d4431', points: [[0.62, 0], [0.5, 0.46], [0, 0.72], [-0.6, 0.54], [-0.86, 0]] },
      { shape: 'circle', stance: 'roundEars', x: 0.08, y: 0.68, r: 0.24, mirror: true, fill: '#5d4431' },
      { shape: 'circle', x: 0.08, y: 0.7, r: 0.11, mirror: true, fill: '#c9a477', stroke: null },
      ...[-0.42, -0.2, 0.02].map((x) => ({ shape: 'line', points: [[x + 0.16, -0.3], [x - 0.12, 0.3]], stroke: '#f3e7a0', width: 3.4, pulse: { rate: 0.7, depth: 0.4 } })),
    ],
    weapon: {
      pole: { width: 8, color: '#3f3324', wrap: { from: 0.24, to: 0.54, color: '#e9dc8c', width: 8 } },
      hook: { color: '#3f3324' },
      bell: { size: 0.96, color: '#a98a45', shade: '#5f4d22' },
      charms: [0.02, 0.16, 0.3].map((x) => ({ shape: 'poly', at: [0.62 + x, 1.1], fill: '#f7ead2', width: 1.6, points: [[-0.06, 0], [0, 0.3], [0.07, 0]] })),
      hand: { radius: 0.25, color: '#5d4431' },
    },
  },
  titanWarden: {
    color: '#8a8690',
    accent: '#f0c98a',
    cape: { width: 0.86, flare: 1.3, length: 2.2, color: '#3f3b38', trim: '#d9a55c', trimWidth: 5 },
    under: [
      { shape: 'poly', stance: 'plate', mirror: true, fill: '#6f7069', points: [[0.42, 0.66], [0.3, 1.42], [-0.18, 1.6], [-0.62, 1.3], [-0.6, 0.7]] },
      { shape: 'poly', mirror: true, fill: '#a4a69d', width: 2, points: [[0.2, 0.86], [0.12, 1.24], [-0.2, 1.36], [-0.42, 1.04]] },
    ],
    over: [
      { shape: 'rays', stance: 'crown', count: 7, from: 0.56, to: [0.98, 0.8], spread: 0.3, fill: '#b9bbb1' },
      { shape: 'circle', r: 0.52, fill: '#6f7069' },
      { shape: 'rays', count: 4, from: 0.1, to: [0.4, 0.26], spread: 0.6, fill: '#ffdc9e', stroke: null, glow: { radius: 0.8, color: '#f0c98a', opacity: 0.7 } },
    ],
    aura: {
      stance: 'rocks',
      parts: [0, 1.26, 2.51, 3.77, 5.03].map((turn, index) => ({ shape: 'poly', spin: 0.4, fill: index % 2 ? '#8b8d86' : '#6f7069', width: 2, points: [[1.98, 0.02], [1.84, 0.2], [1.62, 0.12], [1.6, -0.1], [1.8, -0.2]].map(([x, y]) => [Math.cos(turn) * x - Math.sin(turn) * y, Math.sin(turn) * x + Math.cos(turn) * y]) })),
      motes: { count: 6, color: '#ffdc9e', size: 2.4, radius: 1.5, rate: 0.5, rise: 1.3 },
    },
    weapon: {
      pole: { width: 9, color: '#5b5954', wrap: { from: 0.24, to: 0.54, color: '#f0c98a', width: 9 } },
      hook: { color: '#5b5954' },
      bell: { size: 1.2, color: '#c98f45', shade: '#7a4f22' },
      hand: { radius: 0.28, color: '#6f7069' },
    },
  },
  wildheart: {
    color: '#f2a9b4',
    accent: '#ffd7dd',
    cape: { width: 0.8, flare: 1.2, length: 2.15, color: '#7d2440', trim: '#ffd7dd', trimWidth: 5 },
    under: [
      ...[0, 1, 2, 3].map((index) => ({ shape: 'blob', at: [-0.3, 0.68], stance: index === 3 ? 'wing' : undefined, mirror: true, flap: { rate: 0.55, angle: 0.1 }, fill: index % 2 ? '#ffe3e7' : '#ffc2cc', points: [[0.12 - index * 0.16, 0], [0.2 - index * 0.3, 0.7], [-0.15 - index * 0.42, 1.55 - index * 0.2], [-0.28 - index * 0.4, 0.8 - index * 0.12], [-0.1 - index * 0.16, 0]] })),
      fur('#fff0f2', 14, [1.32, 1.2]),
    ],
    over: [
      { shape: 'symmetric', stance: 'hood', size: 0.2, fill: '#c9536f', points: [[0.54, 0], [0.46, 0.46], [0, 0.68], [-0.55, 0.5], [-0.8, 0]] },
      { shape: 'circle', stance: 'roundEars', x: 0.1, y: 0.68, r: 0.25, mirror: true, fill: '#c9536f' },
      { shape: 'circle', x: 0.1, y: 0.7, r: 0.12, mirror: true, fill: '#ffe3e7', stroke: null },
      heart([-0.1, 0], 0.32, '#ffffff', '#ff8fa3'),
    ],
    aura: {
      stance: 'halo',
      parts: [{ shape: 'circle', r: 0.1, stroke: null, glow: { radius: 2.5, color: '#ff9fb0', opacity: 0.34 }, pulse: { rate: 1.1, depth: 0.5 } }],
      motes: { count: 9, color: '#ffe3e7', size: 2.6, radius: 1.6, rate: 0.55, rise: 1.7 },
    },
    weapon: {
      pole: { width: 8, color: '#7d2440', wrap: { from: 0.22, to: 0.54, color: '#ffd7dd', width: 8 } },
      hook: { color: '#7d2440' },
      bell: { size: 0.98, color: '#ffd1a6', shade: '#c9536f' },
      charms: [{ shape: 'circle', x: 0.94, y: 1.06, r: 0.1, fill: '#ff8fa3', width: 1.8, glow: { radius: 0.5, color: '#ff8fa3', opacity: 0.8 } }],
      hand: { radius: 0.25, color: '#c9536f' },
    },
  },
};
