const curve = (radius, from, to, shift = [0, 0], steps = 9) => Array.from({ length: steps }, (_, index) => {
  const angle = from + ((to - from) * index) / (steps - 1);
  return [Number((shift[0] + Math.cos(angle) * radius).toFixed(3)), Number((shift[1] + Math.sin(angle) * radius).toFixed(3))];
});

const crescent = (radius, bite, turn, shift = [0, 0]) => {
  const spread = 2.25;
  const outer = curve(radius, turn - spread, turn + spread, shift, 13);
  const pull = [shift[0] - Math.cos(turn) * bite, shift[1] - Math.sin(turn) * bite];
  const reach = (point) => Math.hypot(point[0] - pull[0], point[1] - pull[1]);
  const at = (point) => Math.atan2(point[1] - pull[1], point[0] - pull[0]);
  const start = at(outer.at(-1));
  const end = at(outer[0]);
  return { type: 'fill', points: [...outer, ...curve(reach(outer[0]), start, end < start ? end : end - Math.PI * 2, pull, 13)] };
};

const CHEVRONS = [
  { type: 'line', points: [[-0.6, -0.5], [-0.12, 0], [-0.6, 0.5]] },
  { type: 'line', points: [[0.02, -0.5], [0.5, 0], [0.02, 0.5]] },
];

export const KATANA_GLYPHS = {
  dash: CHEVRONS,
  attack: [
    { type: 'fill', points: [...curve(1.5, -2.62, -1.98, [0.98, 0.98], 9), ...curve(1.34, -2.0, -2.6, [0.94, 0.94], 9)] },
    { type: 'line', points: [[-0.62, 0.5], [0.1, 0.62]] },
    { type: 'line', points: [[-0.42, 0.86], [0.42, 0.78]] },
  ],
  heavy: [
    { type: 'line', points: [[-0.92, 0.62], [-0.18, 0.06]] },
    { type: 'line', points: [[-0.78, 0.78], [-0.06, 0.22]] },
    { type: 'line', points: [[-0.92, 0.62], [-0.78, 0.78]] },
    { type: 'line', points: [[-0.26, -0.14], [0.1, 0.34]] },
    { type: 'line', points: [[-0.02, 0.06], [0.5, -0.34]] },
    { type: 'line', points: [[0.62, -0.92], [0.66, -0.62]] },
    { type: 'line', points: [[0.94, -0.62], [0.7, -0.5]] },
    { type: 'line', points: [[0.92, -0.2], [0.68, -0.28]] },
  ],
  defend: [
    { type: 'fill', points: [[-0.82, 0.74], [0.5, -0.72], [0.82, -0.86], [0.7, -0.52], [-0.66, 0.88]] },
    { type: 'line', points: [[-0.7, -0.62], [-0.2, -0.16]] },
    { type: 'line', points: [[0.28, 0.28], [0.72, 0.68]] },
    { type: 'line', points: [[-0.16, -0.72], [0, -0.42]] },
    { type: 'line', points: [[-0.8, -0.14], [-0.5, 0]] },
  ],
  duelist: [
    { type: 'fill', points: [[0.62, -0.92], [0.72, -0.74], [-0.3, 0.42], [-0.44, 0.28]] },
    { type: 'line', points: [[-0.58, 0.14], [-0.16, 0.56]] },
    { type: 'line', points: [[-0.42, 0.42], [-0.76, 0.78]] },
    { type: 'line', points: [[0.02, 0.62], [0.86, -0.32]] },
    { type: 'line', points: [[0.3, 0.72], [0.86, 0.1]] },
    { type: 'line', points: [[0.58, 0.82], [0.88, 0.5]] },
  ],
  blademaster: [
    { type: 'fill', points: [[0, -0.98], [0.14, 0], [0, 0.98], [-0.14, 0]] },
    { type: 'line', points: [[-0.86, -0.34], [-0.4, -0.34]] },
    { type: 'line', points: [[-0.66, 0.1], [-0.36, 0.1]] },
    { type: 'line', points: [[0.4, -0.1], [0.66, -0.1]] },
    { type: 'line', points: [[0.4, 0.34], [0.86, 0.34]] },
  ],
  kensei: [
    crescent(0.86, 0.5, 2.6),
    { type: 'line', points: [[-0.98, 0.98], [0.98, -0.98]] },
  ],
};
