const tidy = (value) => Number(value.toFixed(3));

const curve = (radius, from, to, shift = [0, 0], steps = 9) => Array.from({ length: steps }, (_, index) => {
  const angle = from + ((to - from) * index) / (steps - 1);
  return [tidy(shift[0] + Math.cos(angle) * radius), tidy(shift[1] + Math.sin(angle) * radius)];
});

const placed = (points, [x, y], angle) => points.map(([along, side]) => [tidy(x + Math.cos(angle) * along - Math.sin(angle) * side), tidy(y + Math.sin(angle) * along + Math.cos(angle) * side)]);

const dagger = (at, angle, size = 1) => {
  const scaled = (points) => placed(points.map(([along, side]) => [along * size, side * size]), at, angle);
  return [
    { type: 'fill', points: scaled([[0.1, -0.15], [0.62, -0.13], [1.12, 0.04], [0.62, 0.13], [0.1, 0.15]]) },
    { type: 'line', points: scaled([[0.02, -0.28], [0.02, 0.28]]) },
    { type: 'line', points: scaled([[0.02, 0], [-0.3, 0]]) },
  ];
};

const link = (at, angle, length = 0.42, width = 0.24) => {
  const straight = length - width;
  const right = curve(width, -Math.PI / 2, Math.PI / 2, [straight, 0], 7);
  const left = curve(width, Math.PI / 2, (Math.PI * 3) / 2, [-straight, 0], 7);
  return { type: 'line', points: placed([...right, ...left, right[0]], at, angle) };
};

const open = (at, angle, length = 0.46, width = 0.25) => {
  const back = curve(width, Math.PI / 2, (Math.PI * 3) / 2, [-length + width, 0], 7);
  return { type: 'line', points: placed([[length * 0.62, width], ...back, [length * 0.36, -width]], at, angle) };
};

const BOLT = { type: 'fill', points: [[0.28, -0.98], [-0.5, 0.1], [-0.08, 0.1], [-0.3, 0.98], [0.5, -0.2], [0.06, -0.2]] };
const small = (points, size, [x, y]) => points.map(([px, py]) => [tidy(px * size + x), tidy(py * size + y)]);

export const DAGGER_GLYPHS = {
  dash: [
    { type: 'line', points: [[-0.6, -0.5], [-0.12, 0], [-0.6, 0.5]] },
    { type: 'line', points: [[0.02, -0.5], [0.5, 0], [0.02, 0.5]] },
  ],
  attack: [
    ...dagger([0.02, -0.08], -Math.PI / 4, 0.98),
    { type: 'line', points: curve(0.5, -0.9, 2.5, [-0.36, 0.42], 12) },
    { type: 'circle', cx: -0.78, cy: 0.74, r: 0.13 },
  ],
  heavy: [
    BOLT,
    { type: 'line', points: [[-0.92, -0.42], [-0.56, -0.28]] },
    { type: 'line', points: [[0.92, 0.42], [0.56, 0.28]] },
  ],
  defend: [
    ...dagger([-0.42, 0.44], -Math.PI / 4, 1.32),
    ...dagger([0.42, 0.44], (-Math.PI * 3) / 4, 1.32),
  ],
  double: [
    { type: 'circle', cx: 0.3, cy: -0.46, r: 0.3, fill: true },
    { type: 'fill', points: [[0.3, -0.08], [0.72, 0.1], [0.9, 0.84], [-0.3, 0.84], [-0.12, 0.1]] },
    { type: 'line', points: curve(0.3, 1.2, 5.1, [-0.36, -0.46], 10) },
    { type: 'line', points: [[-0.36, -0.04], [-0.72, 0.12], [-0.92, 0.84], [-0.56, 0.84]] },
  ],
  shackle: [
    link([-0.42, -0.42], Math.PI / 4),
    link([0.02, 0.02], Math.PI / 4),
    link([0.46, 0.46], Math.PI / 4),
    { type: 'line', points: [[0.2, -0.8], [0.44, -0.44], [0.8, -0.2]] },
    { type: 'line', points: [[-0.8, 0.2], [-0.44, 0.44], [-0.2, 0.8]] },
  ],
  nowhere: [
    { type: 'line', points: curve(0.9, -2.7, -0.44, [0, 0], 12) },
    { type: 'line', points: curve(0.9, 0.44, 2.7, [0, 0], 12) },
    { type: 'line', points: [[-0.9, -0.24], [-0.4, 0], [-0.9, 0.24]] },
    { type: 'line', points: [[0.9, -0.24], [0.4, 0], [0.9, 0.24]] },
    { type: 'fill', points: [[0, -0.42], [0.2, 0], [0, 0.42], [-0.2, 0]] },
  ],
  lastLink: [
    open([-0.46, 0.34], -Math.PI / 5),
    open([0.46, -0.34], Math.PI - Math.PI / 5),
    { type: 'fill', points: small(BOLT.points, 0.62, [0, 0]) },
  ],
  longChain: [
    link([-0.62, 0.2], -0.32, 0.34, 0.19),
    link([-0.02, 0], -0.32, 0.34, 0.19),
    link([0.58, -0.2], -0.32, 0.34, 0.19),
    { type: 'line', points: [[0.5, 0.34], [0.84, 0.24], [0.76, 0.6]] },
  ],
  neverThere: [
    { type: 'line', points: curve(0.36, 0, Math.PI * 2, [0.42, 0], 16) },
    { type: 'line', points: curve(0.36, 1.9, 4.4, [-0.08, 0], 10) },
    { type: 'line', points: curve(0.36, 2.2, 4.1, [-0.5, 0], 8) },
    { type: 'line', points: [[-0.9, 0.78], [0.9, -0.78]] },
  ],
  liveWire: [
    { type: 'fill', points: small(BOLT.points, 0.86, [0.3, 0]) },
    { type: 'line', points: [[-0.94, -0.36], [-0.4, -0.36]] },
    { type: 'line', points: [[-0.78, 0.04], [-0.3, 0.04]] },
    { type: 'line', points: [[-0.94, 0.44], [-0.36, 0.44]] },
  ],
};
