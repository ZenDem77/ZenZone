const shake = (magnitude, duration = 0.14) => ({ magnitude, duration, decay: true });

export const DAGGER_COLORS = { core: '#f4faff', edge: '#8fd2ff', pale: '#c3d4f2', smoke: '#0b1230', haze: '#1f3672', ink: '#070a14' };

export const DAGGER_DIM = { share: 0.35, rate: 10 };

export const DAGGER_BOLT = {
  life: 0.3,
  steps: { every: 26, least: 5, most: 13 },
  fade: 1.6,
  jitter: { base: 3, share: 0.045, most: 17, least: 0.3, along: 0.28, stays: 0.24 },
  width: 1.5,
  thin: 0.45,
  halo: { width: 2.6, opacity: 0.45, color: '#8fd2ff' },
  core: '#eef8ff',
  dark: { kinds: ['black', 'echo'], edge: 1.75, core: 0.95, color: '#070a14' },
  taper: { from: 3, ends: 0.3, lean: 1 },
  branches: { from: [0.2, 0.85], turn: [0.35, 0.8], long: [0.14, 0.3], width: 0.4, wide: 0.7 },
  sizes: { behind: 1.7, spark: 2.4, surge: 2.2, black: 8, echo: 7, lock: 1.5, snap: 2, late: 3.4 },
  offshoots: { behind: 1, spark: 1, surge: 1, black: 6, echo: 6, lock: 0, snap: 1, late: 3 },
  reach: { behind: [-24, 104], spark: [0, 34], surge: [0, 30], black: [-70, 120], echo: [-50, 90], snap: [10, 74], late: [-10, 112] },
  band: { wide: 30, opacity: 0.5, life: 0.46 },
};

export const DAGGER_CUTS = {
  life: 0.17,
  draw: 0.028,
  steps: 14,
  core: { wide: 2.2, eaten: 0.75, lean: 1.35 },
  edge: { wide: 2.4, opacity: 0.42 },
  ink: { wide: 3.6, opacity: 0.5 },
  smoke: { life: 0.36, wide: 9, opacity: 0.55, drift: 13, parts: 3, long: 1.12, inner: 0.45 },
  shards: { life: 0.2, speed: [150, 330], long: 9, wide: 1.5, spread: 0.5 },
  air: 62,
  grow: { body: 26, least: 0.9, most: 1.7 },
  shadow: { size: 0.72, strength: 0.6, sound: 'shadowCut' },
  strokes: {
    rush: [{ turn: 16, long: 56, bow: 0.07, wide: 1.15, shards: 3 }],
    left: [{ turn: 58, long: 44, shift: -5, bow: 0.12, shards: 2 }, { turn: 122, long: 44, shift: 5, bow: -0.12, shards: 2 }],
    right: [{ turn: -66, long: 44, shift: -9, bow: 0.14, shards: 2 }, { turn: -66, long: 44, shift: 9, bow: 0.14, shards: 2 }],
    behind: [{ turn: 90, long: 64, bow: 0.16, wide: 1.7, shards: 5 }],
    flick: [{ turn: 42, long: 44, bow: 0.12, shards: 2 }],
    throw: [{ turn: 0, long: 10, wide: 0.9, shards: 3 }],
    backstab: [{ turn: 7, long: 48, shift: -9, wide: 1.3, shards: 4 }, { turn: -7, long: 48, shift: 9, wide: 1.3, shards: 4 }],
    reel: [{ turn: 68, long: 54, bow: 0.16, wide: 1.6, shards: 5 }, { turn: 18, long: 38, bow: -0.08, shards: 3 }],
    cross: [{ turn: 90, long: 44, bow: 0.1, wide: 1.4, shards: 4 }],
    lock: [{ turn: 90, long: 15, wide: 1.1, shards: 4 }],
    snap: [{ turn: 72, long: 58, shift: -4, bow: 0.12, wide: 1.6, shards: 5 }, { turn: 108, long: 58, shift: 4, bow: -0.12, wide: 1.6, shards: 5 }],
  },
};

export const DAGGER_WISPS = {
  colors: ['#0b1230', '#1f3672'],
  inner: 0.5,
  shape: { long: 1.5, wide: 0.44, sway: 1 },
  rise: 26,
  slow: 4,
  vanish: { count: 9, life: [0.22, 0.42], size: [13, 24], speed: [30, 120], spread: 20, opacity: 0.75 },
  arrive: { count: 5, life: [0.18, 0.32], size: [10, 18], speed: [40, 110], spread: 14, opacity: 0.6 },
  trail: { gap: 22, life: [0.2, 0.36], size: [10, 19], speed: [6, 34], spread: 9, opacity: 0.6 },
  gone: { count: 14, life: [0.3, 0.6], size: [16, 30], speed: [120, 420], spread: 16, opacity: 0.8 },
  burn: { count: 6, life: [0.24, 0.44], size: [10, 19], speed: [10, 46], spread: 15, opacity: 0.5 },
  charge: { count: [3, 4, 6, 8], far: [30, 74], long: 16, wide: 3, rate: [1.1, 1.3, 1.6, 2] },
};

export const DAGGER_PRINT = { opacity: 0.4, rise: 0.05, burn: 0.28, lunge: { share: 0.45, most: 54, time: 0.07 }, flicker: { rate: 21, size: 0.07 }, eye: '#7fb8ff' };

export const DAGGER_CLONE = {
  opacity: 0.8,
  rise: 0.18,
  color: '#111b3c',
  rim: { color: '#41619f', width: 2 },
  flames: { count: 7, wide: 6, long: 34, colors: ['#111b3c', '#2c4785'], seed: 31 },
  arrive: { wisps: 'arrive', sound: 'cloneRise' },
  strike: { size: 0.85, strength: 0.7, sound: 'cloneCut' },
  gone: { wisps: 'gone', sound: 'cloneGone' },
};

export const DAGGER_THROW = { fly: 0.1, home: 0.12, size: 3.5, spacing: 4.6, sag: 13, wave: 11, into: 0.55 };

export const DAGGER_SHACKLE = {
  size: 4.4,
  spacing: 6,
  sag: { deep: [74, 40], reach: 420, sure: 0.3 },
  curl: 5,
  wave: { time: 0.42, size: 15, turns: 11, rate: 30 },
  swing: { stiff: 90, drag: 9, tight: 3, far: 46, most: 0.033 },
  tight: 13,
  fly: 0.12,
  appear: { wait: 0.12, time: 0.14 },
  into: 0.86,
  quiet: 0.6,
  late: { color: '#ffffff', ink: '#16244d', glow: { color: '#8fd2ff', wide: 7, opacity: 0.4, steps: 8 }, hum: { rate: 190, size: 1 } },
  clasp: { long: 13, wide: 8.5, line: 3.6 },
  creak: { every: 34, gap: 0.22, rise: 0.3, sound: 'shackleStep' },
  pieces: {
    slow: 5,
    snap: { most: 30, speed: [90, 420], drop: 0, life: [0.24, 0.5], spin: 30 },
    late: { most: 38, speed: [160, 640], drop: 0, life: [0.3, 0.62], spin: 36 },
    gone: { most: 30, speed: [6, 34], drop: 46, life: [0.34, 0.7], spin: 9 },
  },
  sounds: { throw: 'shackleThrow', lock: 'shackleLock', slip: 'shackleSlip', snap: 'shackleSnap', late: 'shackleSnapLate', gone: 'shackleGone' },
  wire: { name: 'shackleWire', from: 0.35 },
};

export const DAGGER_LIVE_WIRE = { every: 3, life: 0.16, count: 3, long: [4, 8], wide: 1.7, off: [4, 11], fan: 1.1, foot: { back: 9, apart: 9 } };

export const DAGGER_GAUGE = {
  size: 8,
  flat: 0.62,
  offset: 40,
  spacing: 25,
  arc: 5,
  turn: 9,
  fade: { in: 9, out: 4 },
  calm: 2.4,
  bob: { rate: 1.7, size: 1.4 },
  line: { ink: 6.2, steel: 2.7, joint: 3.4 },
  colors: { ink: '#070a14', empty: '#4a5876', fill: '#7fb6ff', link: '#bfe2ff', full: '#ffffff', joint: '#2c3856' },
  pop: { time: 0.2, grow: 0.42 },
  lost: { time: 0.22, fall: 13 },
  glint: { time: 0.32, long: 17, wide: 2.2 },
};

export const DAGGER_HEAVY_ART = {
  shown: { in: 10, out: 24 },
  shade: { color: '#03050c', levels: [0.05, 0.09, 0.14, 0.22], rate: 7, light: 150, jolt: 0.15, blow: 0.5 },
  climb: { count: [0, 1, 2, 2], parts: 3, gap: 0.025, pace: [1, 2.4, 2.4, 1.1], size: [0, 2, 2.4, 3], back: 12, past: 16, apart: 5 },
  flare: { life: 0.42, grow: 0.55, levels: [0, 0, 0.35, 1] },
  ring: { from: 26, reach: 240, duration: 0.36, fade: 0.26, points: 64, jag: 6, forks: 14, fork: [14, 34], band: 74, light: { color: '#c3d4f2', opacity: 0.5 }, lines: [{ color: '#c3d4f2', width: 9, opacity: 0.35 }, { color: '#f4faff', width: 3, opacity: 0.95 }] },
  gaze: { rate: 34, dark: 0.86, inner: 26, outer: 190, long: 30, thin: 3.4, tilt: 0.34, color: '#eaf8ff', glow: '#8fd2ff', halo: 34 },
  lane: { gap: 13, size: 4.2, opacity: 0.8, off: 0.34, spin: 0.9, mark: 11, wide: [1, 1, 0.9, 1.35], colors: { ink: '#070a14', off: '#7f90b4', lit: '#dff1ff' } },
};

export const DAGGER_FEEL = {
  behind: { stop: 0.03, shake: shake(3, 0.1) },
  backstab: { stop: 0.05, shake: shake(6), zoom: { peak: 1.035, inTime: 0.04, outTime: 0.24 } },
  reel: { stop: 0.05, shake: shake(6), zoom: { peak: 1.035, inTime: 0.04, outTime: 0.24 } },
  follow: { stop: 0.02, shake: shake(2.4, 0.1) },
  lock: { stop: 0.03, shake: shake(4, 0.12) },
  snap: { stop: 0.05, shake: shake(6), zoom: { peak: 1.035, inTime: 0.04, outTime: 0.24 } },
  late: { stop: 0.1, shake: shake(12, 0.2), zoom: { peak: 1.07, inTime: 0.05, outTime: 0.32 } },
  echo: { stop: 0.1, shake: shake(13, 0.2), dark: 0.7, zoom: { peak: 1.08, inTime: 0.05, outTime: 0.34 } },
  heavy: [
    null,
    { stop: 0.04, shake: shake(5, 0.13) },
    { stop: 0.025, shake: shake(5, 0.12) },
    { stop: 0.12, shake: shake(15, 0.22), dark: 0.8, zoom: { peak: 1.08, inTime: 0.05, outTime: 0.34 } },
  ],
};
