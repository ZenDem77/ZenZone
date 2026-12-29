export const PASH_POSES = {
  rest: { hands: [[0.72, -0.98], [0.8, 0.92]], open: [0, 1] },
  still: { hands: [[0.55, -0.62], [0.55, 0.62]], open: [1, 1] },
  signs: {
    long: { hands: [[1.12, -0.62], [-0.95, 0.9]], open: [1, 0], lean: -0.1 },
    mountain: { hands: [[-0.75, -1.3], [-1.05, 0.62]], open: [1, 1], lean: -0.24, turn: 0.5 },
    twins: { hands: [[-0.55, -1.22], [-0.55, 1.22]], open: [1, 1], lift: 0.1, squash: 0.95 },
    returning: { hands: [[1.3, -0.5], [0, 1.42]], open: [0, 1], lean: 0.12 },
    door: { hands: [[1, 0.42], [1, -0.42]], open: [0, 0], squash: 0.93, lift: 0.06 },
    palm: { hands: [[0.45, -1.1], [0.2, 1.3]], open: [0, 1], raise: 1.5, lift: -0.06 },
    hands: { hands: [[0.62, -1.68], [0.62, 1.68]], open: [0, 0], squash: 1.04 },
    step: { hands: [[1.15, -0.5], [-1.25, 0.5]], open: [1, 1], lift: -0.22, lean: 0.14 },
    rising: { hands: [[0.35, -0.55], [0.35, 0.55]], open: [0, 0], raise: -1.15, lift: 0.2, squash: 0.94 },
    storm: { hands: [[-1.12, -0.72], [-1.12, 0.72]], open: [0, 0], lift: 0.08 },
    surge: { hands: [[-0.3, -1.5], [-0.3, 1.5]], open: [1, 1], squash: 1.08, lift: -0.1 },
  },
  blows: {
    long: { hands: [[-0.5, -0.85], [2.2, 0.1]], open: [1, 0], lean: 0.2, time: 0.24 },
    mountain: { hands: [[1.75, -0.4], [1.75, 0.4]], open: [1, 1], lean: 0.24, time: 0.34 },
    twins: { hands: [[2, -0.2], [-0.4, 1.1]], open: [1, 1], lean: 0.16, time: 0.3 },
    twins2: { hands: [[-0.4, -1.1], [2, 0.2]], open: [1, 1], lean: 0.16, time: 0.34 },
    returning: { hands: [[1.9, -0.75], [-0.3, 1.1]], open: [1, 1], lean: 0.16, time: 0.28 },
    door: { hands: [[0.9, -1.6], [0.9, 1.6]], open: [1, 1], squash: 1.12, time: 0.3 },
    palm: { hands: [[0.3, -1.05], [1.6, 0.1]], open: [0, 1], raise: -0.6, lift: 0.14, lean: 0.12, time: 0.32 },
    hands: { hands: [[1.2, -0.18], [1.2, 0.18]], open: [0, 0], lean: 0.1, time: 0.36 },
    step: { hands: [[-0.5, -0.9], [2, 0.1]], open: [1, 1], lean: 0.26, time: 0.3 },
    rising: { hands: [[0.5, -0.85], [0.5, 0.85]], open: [0, 0], raise: 0.9, lift: -0.12, time: 0.4 },
    surge: { hands: [[1.8, -0.3], [1.8, 0.3]], open: [1, 1], lean: 0.3, squash: 0.94, time: 0.5 },
  },
  storm: { near: 0.75, far: 1.3, across: 0.42, rate: 32, lean: 0.12, lift: 0.08 },
  breath: { swell: 0.1, shake: 0.05, late: 0.7, rate: 46, high: 0.45 },
  bow: { hands: [[-0.16, 0.6], [0.14, 0.62]], open: [0, 1], lift: 0.34, squash: 0.84 },
  kneel: { hands: [[-0.86, 1.02], [0.5, 0.86]], open: [1, 1], lift: 0.34, squash: 0.93, lean: -0.08, laughs: [{ at: 0.75, time: 1.75 }, { at: 4.6, time: 1.35 }], rate: 5.4, bounce: 0.055, gather: { lift: 0.18, squash: 0.96 } },
  cough: { hands: [[0.1, 0.66], [-0.75, 0.95]], open: [0, 1], lift: 0.16, squash: 0.93, lean: 0.1, jolt: 0.13, beats: [0.05, 0.36] },
  knocked: { hands: [[-0.45, -1.2], [-0.45, 1.2]], open: [1, 1], lean: -0.22 },
  echo: { hands: [[0.32, -0.42], [0.32, 0.42]], open: [0, 0], lean: 0 },
};

export const PASH_MOTION = {
  springs: { rest: 110, sign: 210, blow: 1500, stun: 130, bow: 90 },
  body: 170,
  reach: 2.6,
  breathe: { rate: 1.7, hand: 0.05, body: 0.018 },
  cloth: {
    beard: { stiff: 60, damp: 7, drag: 0.0016, most: 0.55, wind: 0.05, rate: 1.6 },
    knot: { stiff: 90, damp: 6, drag: 0.0014, most: 0.4, wind: 0.04, rate: 2.1 },
    hem: { stiff: 42, damp: 6.5, drag: 0.002, most: 0.6, wind: 0.07, rate: 1.2 },
  },
  ribbon: { lag: 9, long: 0.62 },
};

export const PASH_LOOK = {
  skin: '#e2b98d', shade: '#c4936a', ink: '#3a2418',
  robe: '#7a4b3a', robeDark: '#54302a', lining: '#e9d3a0', sash: '#c9a14e', trousers: '#4b3a4e',
  hair: '#f7f4ec', hairShade: '#cfc8ba', wrap: '#f7efdc', wrapShade: '#c9b994',
  hand: 17,
  echo: { dark: '#0d0f24', eye: '#ffdf9a', opacity: 0.62, away: 26, rate: 0.55, drop: 0.35 },
};

export const PASH_BOW = {
  time: 2.4,
  down: [0.2, 0.65],
  sink: [1.15, 2.25],
  depth: 3.3,
  line: 1.32,
  rings: [1.15, 1.5, 1.85, 2.2],
  ring: { time: 0.9, from: 0.7, to: 2.6, flat: 0.32 },
  voice: 0.1,
  water: 1.12,
};

export const PASH_INTRO = { down: [0.35, 0.75], up: [1.35, 1.75] };

export const PASH_ROBE = { time: 1.5, reach: 110, rise: 46, fade: 0.9 };
