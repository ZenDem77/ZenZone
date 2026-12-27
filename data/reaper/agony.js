const COLD = [2.5, 2.75, 3.1];
const DIM = [0.8, 0.86, 1];

const eyeOf = ({ snap, red, end }) => ({
  open: [[0, 0], [snap * 0.3, 0, 'out'], [snap * 0.38, 0.045, 'out'], [snap * 0.5, 0], [snap * 0.62, 0, 'out'], [snap * 0.68, 0.09, 'out'], [snap * 0.8, 0], [snap, 0, 'in'], [snap + 0.07, 1.14, 'out'], [snap + 0.24, 1], [red, 0.97, 'in'], [red + 0.05, 0.72, 'out'], [red + 0.14, 1.12]],
  blade: [[snap, 0.12, 'in'], [red - 0.03, 1.25], [red, 0]],
  red: [[red, 0, 'out'], [red + (end - red) * 0.75, 1]],
  pupil: [[snap, 0.17, 'out'], [snap + 0.18, 0.36], [red - 0.06, 0.38, 'out'], [red + 0.08, 0.075], [end, 0.06]],
  veins: [[snap, 0.35], [red, 0.55, 'out'], [red + 0.3, 1]],
  gaze: [[snap, 0.16, 'out'], [snap + 0.1, 0.03], [red, 0.03, 'out'], [red + 0.06, -0.04], [end, 0]],
  key: [[red, COLD], [red + 0.22, DIM]],
  far: [[0, 3.6], [snap, 3.5, 'out'], [snap + 0.08, 3.24], [red, 3.02, 'out'], [red + 0.1, 2.76], [end - 0.12, 2.5, 'in'], [end, 4.2]],
  fov: [[0, 25], [red, 25, 'out'], [end - 0.12, 32], [end, 36]],
  roll: [[red, 0, 'out'], [red + 0.1, 5], [end, 2]],
  shake: [[0, 0], [red, 0.02], [red + 0.03, 1, 'out'], [end, 0.4]],
});

export const AGONY_TIMES = {
  full: {
    seconds: 8,
    dark: 0.22,
    snap: 1,
    red: 1.8,
    ink: 2.6,
    figure: 2.86,
    flight: 3.24,
    world: 5.3,
    spread: 5.55,
    blink: 6.8,
    shut: 7.42,
    land: 7.5,
    open: 7.56,
  },
  quick: {
    seconds: 3,
    dark: 0.14,
    snap: 0.36,
    red: 0.62,
    flight: 1.1,
    world: 2,
    blink: 2.2,
    shut: 2.5,
    land: 2.54,
    open: 2.58,
  },
  flat: { seconds: 3.45, dark: 0.2, snap: 0.5, red: 0.95, flight: 1.5, world: 2.2, spread: 2.2, blink: 2.62, shut: 2.98, land: 3.02, open: 3.05 },
  flatQuick: { seconds: 2.1, dark: 0.12, snap: 0.28, red: 0.5, flight: 0.85, world: 1.3, blink: 1.46, shut: 1.68, land: 1.7, open: 1.72 },
};

const { full: FULL, quick: QUICK } = AGONY_TIMES;

export const AGONY_TRACKS = {
  full: {
    eye: eyeOf({ snap: FULL.snap, red: FULL.red, end: FULL.ink }),
    figure: {
      at: [[FULL.ink, [-1.1, 0.75, 4.7], 'line'], [FULL.figure, [-1.3, 0.55, 5.2], 'in'], [FULL.flight + 0.1, [-2.2, 1.7, 9.4]]],
      fov: [[FULL.ink, 20], [FULL.figure, 21, 'in'], [FULL.flight + 0.1, 34]],
      roll: [[FULL.ink, -7], [FULL.flight, 3]],
    },
    high: [[FULL.flight, 7, 'in'], [FULL.flight + 0.35, 16, 'line'], [4.9, 1500, 'out'], [FULL.world + 0.3, 3400]],
    rush: [[2.9, 0], [FULL.flight, 0.2], [3.7, 0.13], [4.9, 0.12, 'out'], [FULL.world + 0.1, 0]],
    spin: [[FULL.flight, 34, 'out'], [FULL.world + 0.3, 0]],
    far: [[FULL.world, 1.72, 'out'], [FULL.spread + 0.75, 2.62], [FULL.blink, 2.72, 'in'], [FULL.shut, 2.32]],
    spread: [[FULL.spread, 0, 'smooth'], [FULL.blink - 0.15, 1.04]],
    lid: [[FULL.world, 0.25, 'smooth'], [FULL.blink - 0.25, 1], [FULL.blink, 0.97, 'in'], [FULL.shut, 1.5]],
  },
  quick: {
    eye: eyeOf({ snap: QUICK.snap, red: QUICK.red, end: QUICK.flight }),
    high: [[QUICK.flight, 7, 'in'], [QUICK.flight + 0.16, 18, 'line'], [QUICK.world - 0.12, 1700, 'out'], [QUICK.world + 0.2, 3000]],
    rush: [[QUICK.flight, 0.26], [QUICK.world - 0.1, 0.18, 'out'], [QUICK.world + 0.1, 0]],
    spin: [[QUICK.flight, 26, 'out'], [QUICK.world + 0.2, 0]],
    far: [[QUICK.world, 1.72, 'out'], [QUICK.blink, 2.5, 'in'], [QUICK.shut, 2.2]],
    spread: [[0, 0], [QUICK.shut, 0]],
    lid: [[QUICK.world, 0.2], [QUICK.blink, 0.55, 'in'], [QUICK.shut, 1.5]],
  },
};

export const AGONY_INK = [
  { until: 2.69, paper: [0.94, 0.9, 0.84], line: [0.05, 0.02, 0.025], half: [0.5, 0.02, 0.05] },
  { until: 2.77, paper: [0.05, 0.015, 0.02], line: [0.95, 0.9, 0.84], half: [0.62, 0.03, 0.06] },
  { until: 2.86, paper: [0.42, 0.015, 0.035], line: [0.05, 0.01, 0.018], half: [0.96, 0.9, 0.82] },
];

export const AGONY_CALM_INK = { paper: [0.11, 0.03, 0.04], line: [0.05, 0.015, 0.02], half: [0.3, 0.02, 0.04] };

const LENS_LOOK = { uExposure: 1, uBloom: 0.16, uEdge: 0.85, uGrain: 0.022, uSplit: 0.006, uPunch: 1.3, uColor: 1.22, uShadows: [0.96, 0.98, 1.08], uLights: [1.02, 1, 0.98], uRush: 0, uInk: 0, uFade: 1 };

export const AGONY_LOOK = {
  levels: [
    { size: 1.5, steps: 72, limit: 0.0125 },
    { size: 1.25, steps: 60, limit: 0.0135 },
    { size: 1, steps: 48, limit: 0.0145 },
    { size: 0.8, steps: 36, limit: 0.016 },
    { size: 0.6, steps: 26, limit: 0.02 },
  ],
  lens: {
    eye: LENS_LOOK,
    figure: { ...LENS_LOOK, uBloom: 0.3, uEdge: 0.6 },
    flight: { ...LENS_LOOK, uBloom: 0.2, uEdge: 0.7, uExposure: 1.3, uPunch: 1.45 },
    world: { ...LENS_LOOK, uBloom: 0.26, uEdge: 0.6 },
  },
  redBloom: 0.2,
  eye: { at: [0.12, 0.06], look: [0.02, 0.06, 0.6], key: [-0.52, 0.62, 0.587], fill: [0.035, 0.045, 0.07], tremble: { rate: 23, size: 0.035, pupil: 0.012 } },
  figure: { look: [0.1, 1, 0], glow: [1.3, 1.9, -6] },
  flight: { fov: 52, sun: [0.52, 0.62, -0.58], wind: 0.55, tilt: 0.05 },
  world: { fov: 31, sun: [-0.62, 0.55, 0.42] },
  melt: { flight: 0.16, world: 0.3 },
};

export const AGONY_LIDS = { color: '#050102', arch: 0.84, tilt: 0.05, reach: 1.25, soft: 26 };

export const AGONY_SCRIPT = {
  kind: 'agony',
  beats: FULL,
  cues: [],
  slow: null,
  rehearsal: { times: [1.5, 2.95, 4.1, 6.3], inks: [] },
  heard: {
    open: { name: 'agonyOpen' },
    red: { name: 'agonyRed' },
    rush: { name: 'agonyRush' },
    land: { name: 'agonyDivine' },
  },
};

export const AGONY_BURST = { count: 34, speed: [160, 640], fan: Math.PI };
