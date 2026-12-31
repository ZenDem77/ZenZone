const curve = (radius, from, to, shift = [0, 0], steps = 9) => Array.from({ length: steps }, (_, index) => {
  const angle = from + ((to - from) * index) / (steps - 1);
  return [Number((shift[0] + Math.cos(angle) * radius).toFixed(3)), Number((shift[1] + Math.sin(angle) * radius).toFixed(3))];
});

const drop = (x, y, size) => ({ type: 'fill', points: [[x, y - size * 1.5], [x + size * 0.75, y - size * 0.1], [x + size * 0.62, y + size * 0.62], [x, y + size * 0.92], [x - size * 0.62, y + size * 0.62], [x - size * 0.75, y - size * 0.1]] });
const BLADE = { type: 'fill', points: [...curve(1.12, -2.5, -0.95, [-0.02, 0.36], 11), ...curve(0.92, -1.05, -2.35, [0.02, 0.5], 11)] };
const POLE = { type: 'line', points: [[0.42, -0.52], [-0.34, 0.92]] };
const grin = (y, wide, deep) => ({ type: 'fill', points: [[-wide, y], [-wide * 0.5, y + deep * 0.5], [0, y + deep * 0.62], [wide * 0.5, y + deep * 0.5], [wide, y], [wide * 0.55, y + deep], [0, y + deep * 1.35], [-wide * 0.55, y + deep]] });

export const REAPER_GLYPHS = {
  dash: [
    { type: 'line', points: [[-0.6, -0.5], [-0.12, 0], [-0.6, 0.5]] },
    { type: 'line', points: [[0.02, -0.5], [0.5, 0], [0.02, 0.5]] },
  ],
  attack: [BLADE, POLE],
  heavy: [
    drop(0, 0.16, 0.52),
    { type: 'line', points: [[-0.94, -0.5], [-0.42, -0.06]] },
    { type: 'line', points: [[0.94, -0.5], [0.42, -0.06]] },
    { type: 'line', points: [[-0.86, 0.72], [-0.46, 0.44]] },
    { type: 'line', points: [[0.86, 0.72], [0.46, 0.44]] },
  ],
  defend: [
    { type: 'line', points: [[-0.7, 0.86], [-0.7, -0.24], ...curve(0.52, -Math.PI, 0.6, [-0.18, -0.24], 10)] },
    { type: 'line', points: [[0.42, 0.56], [0.86, 0.12]] },
    { type: 'line', points: [[0.42, 0.12], [0.86, 0.56]] },
  ],
  laughing: [
    { type: 'line', points: [[-0.72, -0.34], [-0.46, -0.6], [-0.2, -0.34]] },
    { type: 'line', points: [[0.2, -0.34], [0.46, -0.6], [0.72, -0.34]] },
    grin(0.06, 0.84, 0.5),
  ],
  wound: [
    { type: 'fill', points: [[-0.86, -0.5], [0.1, -0.16], [0.86, 0.5], [-0.1, 0.12]] },
    { type: 'line', points: [[-0.62, 0.42], [-0.1, 0.06]] },
    { type: 'line', points: [[0.16, -0.1], [0.62, -0.46]] },
    drop(0.42, 0.78, 0.15),
  ],
  psycho: [
    { type: 'fill', points: [[-0.9, 0], [-0.42, -0.42], [0, -0.54], [0.42, -0.42], [0.9, 0], [0.42, 0.42], [0, 0.54], [-0.42, 0.42]] },
    { type: 'line', points: [[-0.74, -0.7], [-0.5, -0.88]] },
    { type: 'line', points: [[0.5, 0.88], [0.74, 0.7]] },
    { type: 'line', points: [[0, 0.74], [0, 0.98]] },
  ],
  death: [
    BLADE,
    { type: 'fill', points: [...curve(1.12, -2.5, -0.95, [-0.02, 0.36], 11), ...curve(0.92, -1.05, -2.35, [0.02, 0.5], 11)].map(([x, y]) => [-x, -y]) },
    { type: 'circle', cx: 0, cy: 0, r: 0.17, fill: true },
  ],
  worse: [
    { type: 'line', points: [[-0.86, 0.72], [-0.62, 0.3]] },
    { type: 'line', points: [[-0.4, 0.76], [0, -0.02]] },
    { type: 'line', points: [[0.08, 0.8], [0.66, -0.4]] },
    drop(0.7, -0.62, 0.2),
  ],
  notDoneYet: [
    { type: 'line', points: [[0, -0.92], [0, 0.92]] },
    { type: 'line', points: [[-0.6, -0.36], [0.6, -0.36]] },
    grin(0.24, 0.62, 0.34),
  ],
};
