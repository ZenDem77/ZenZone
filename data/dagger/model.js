export const DAGGER_MODEL = {
  blade: { edge: 0.034, steel: 0.05, dim: 0.62, shine: { steel: 0.03, edge: 0.26 }, longer: 1.06 },
  guard: { at: 5.3, half: 7, radius: 0.062 },
  grip: { from: -9.4, to: 5, radius: 0.082 },
  pommel: -12.5,
  hands: { radius: 0.215 },
  poses: {
    flat: { right: { hand: [1.01, 1, -0.64], along: [0.41, 0, -0.91] }, left: { hand: [-1.01, 1, -0.56], along: [-0.6, 0, 0.8] }, chain: [0.15, 1, -1.88] },
    raised: { right: { hand: [1.16, 0.86, -0.42], along: [0.5, 0.46, -0.74] }, left: { hand: [-1.16, 0.8, -0.36], along: [-0.52, -0.34, -0.78] }, chain: [0, 0.02, -2.02] },
    guard: { right: { hand: [0.62, 0.86, -1.12], along: [-0.76, 0.64, -0.12] }, left: { hand: [-0.62, 0.86, -1.02], along: [0.76, 0.64, -0.12] }, chain: [0, -0.34, -1.94] },
  },
  facing: { flat: [0, 1, 0], raised: [0.28, 0.72, 0.64], guard: [0, 0.18, 1] },
  chain: { links: 13, size: 0.112, oval: [0.62, 1], thick: 0.27, steps: 12, sides: 6, shine: 0.04, sway: 0.05 },
};

export const DAGGER_DRESS = {
  share: 0.6,
  outline: { umbra: '#2f5590' },
  sleeve: { shoulder: [0.74, 1.34, -0.06], steps: 7, sides: 14, radii: [0.31, 0.27, 0.23], sag: 0, out: 0.26, flat: 0.94, cuff: 0.14 },
  strap: { band: { y: 1, high: 0.11, radius: 1.004, thick: 0.045, steps: 44 }, roll: 0.86, pitch: -0.12 },
  pad: { at: [0.86, 1.46, -0.02], size: [0.4, 0.2, 0.46], roll: -0.62, trim: { at: [0.94, 1.36, -0.02], size: [0.41, 0.07, 0.48] } },
  wrap: { at: [0.36, 0.57, 0.78], radius: 0.3, thick: 0.038, out: 0.26, sides: 18 },
  collar: { rounds: [{ y: 1.12, radius: 0.965, thick: 0.1, tilt: 0.14, turn: 1.75 }, { y: 1.1, radius: 0.975, thick: 0.105, tilt: 0.13, turn: -1.5 }, { y: 0.96, radius: 1, thick: 0.1, tilt: 0.1, turn: 1.2 }], steps: 40, folds: 5, uneven: 0.16 },
  scarf: { shorter: 0.8, slim: 0.15, round: 0.5, burn: [{ at: 0.4, size: 1.15 }, { at: 0.56, size: 1.25 }, { at: 0.74, size: 1.05 }] },
};

export const DAGGER_HEAD = {
  heart: [0, 1.02, 0.02],
  cap: { pole: [0, 0.9, 0.46], radius: 1.05, steps: 9, sides: 56, front: 0.86, side: 1.18, back: 1.56, deep: 0.2, locks: 9 },
  tongue: { steps: 9, sides: 9, flat: 0.8, wider: 1.5, longer: 1.12, wave: 0.24, bend: [0.22, 0.12] },
  rows: [
    { high: 0.34, share: 1, spread: 1.42, less: 0 },
    { high: 0.86, share: 0.92, spread: 1.24, less: 1 },
    { high: 1.32, share: 0.74, spread: 1.05, less: 3 },
    { high: -0.12, share: 0.62, spread: 1.1, less: 3 },
  ],
  flow: { calm: [0, 0.78, 0.63], blown: [0, 0.12, 1], lean: [0.6, 0.84] },
  rise: { least: 0.76, grown: 0.39, rush: 0.2 },
  root: 0.84,
  fringe: { count: 5, at: 0.92, spread: 0.24, length: 0.4, width: 0.42, wave: 0.12, down: -0.36 },
  eyes: { at: [0.31, 1.3, -0.93], size: [0.088, 0.16, 0.05], roll: 0.32, shine: 1.1, ink: 1.5 },
  light: 1.5,
};
