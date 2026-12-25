const BOOK = [
  { type: 'fill', points: [[0, -0.34], [-0.42, -0.56], [-0.86, -0.42], [-0.86, 0.46], [-0.42, 0.34], [0, 0.56], [0.42, 0.34], [0.86, 0.46], [0.86, -0.42], [0.42, -0.56]] },
  { type: 'line', points: [[0, -0.34], [0, 0.56]] },
];

export const MAGE_GLYPHS = {
  attack: [
    ...BOOK,
    { type: 'circle', cx: 0, cy: -0.78, r: 0.16, fill: true },
  ],
  heavy: [
    { type: 'fill', points: [[0.62, 0], [0.18, 0.18], [0, 0.62], [-0.18, 0.18], [-0.62, 0], [-0.18, -0.18], [0, -0.62], [0.18, -0.18]] },
    ...[0, 1, 2, 3].map((index) => {
      const angle = Math.PI / 4 + (index * Math.PI) / 2;
      return { type: 'line', points: [[Math.cos(angle) * 0.62, Math.sin(angle) * 0.62], [Math.cos(angle) * 0.96, Math.sin(angle) * 0.96]] };
    }),
  ],
  dash: [
    { type: 'line', points: [[-0.6, -0.5], [-0.12, 0], [-0.6, 0.5]] },
    { type: 'line', points: [[0.02, -0.5], [0.5, 0], [0.02, 0.5]] },
  ],
  defend: [
    { type: 'circle', cx: -0.52, cy: 0.3, r: 0.3 },
    { type: 'circle', cx: 0.52, cy: -0.26, r: 0.32, fill: true },
    { type: 'line', points: [[-0.22, 0.02], [-0.04, -0.06]] },
    { type: 'line', points: [[-0.2, -0.42], [0.02, -0.42]] },
    { type: 'line', points: [[0.04, 0.24], [0.26, 0.24]] },
  ],
};

export const PATH_GLYPHS = {
  ember: [
    { type: 'fill', points: [[0.02, -0.94], [0.44, -0.34], [0.62, 0.16], [0.42, 0.66], [0, 0.86], [-0.44, 0.66], [-0.6, 0.18], [-0.34, -0.2], [-0.16, 0.06]] },
    { type: 'line', points: [[0.94, -0.86], [0.66, -0.52], [0.9, -0.42], [0.72, -0.06]] },
  ],
  wildfire: [
    { type: 'line', points: [[-0.94, 0.78], [0.94, 0.78]] },
    ...[-0.6, 0, 0.6].map((x, index) => ({ type: 'fill', points: [[x, index === 1 ? -0.86 : -0.42], [x + 0.26, 0.1], [x + 0.2, 0.58], [x - 0.2, 0.58], [x - 0.26, 0.14]] })),
  ],
  meteor: [
    { type: 'circle', cx: 0.24, cy: 0.34, r: 0.46, fill: true },
    { type: 'line', points: [[-0.2, 0.1], [-0.86, -0.72]] },
    { type: 'line', points: [[0.08, -0.12], [-0.4, -0.86]] },
    { type: 'line', points: [[-0.22, 0.46], [-0.92, -0.18]] },
  ],
  tide: [
    { type: 'fill', points: [[0, -0.92], [0.4, -0.22], [0.5, 0.2], [0.28, 0.6], [0, 0.7], [-0.28, 0.6], [-0.5, 0.2], [-0.4, -0.22]] },
    { type: 'line', points: [[-0.94, 0.86], [-0.5, 0.94], [0, 0.86], [0.5, 0.94], [0.94, 0.86]] },
  ],
  undertow: [
    { type: 'arc', cx: 0, cy: 0, r: 0.84, start: -0.4, end: 2.5 },
    { type: 'arc', cx: 0, cy: 0, r: 0.54, start: 1.7, end: 4.7 },
    { type: 'arc', cx: 0, cy: 0, r: 0.84, start: 2.9, end: 5.2 },
    { type: 'circle', cx: 0, cy: 0, r: 0.2, fill: true },
  ],
  frozenWave: [
    { type: 'fill', points: [[-0.92, 0.78], [-0.78, -0.1], [-0.3, -0.72], [0.34, -0.82], [0.8, -0.42], [0.42, -0.42], [0.16, -0.12], [0.3, 0.36], [0.92, 0.78]] },
    { type: 'line', points: [[0.56, -0.06], [0.76, 0.16]] },
    { type: 'line', points: [[0.76, -0.12], [0.58, 0.22]] },
  ],
};
