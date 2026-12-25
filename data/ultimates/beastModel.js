const TAU = Math.PI * 2;

const leg = (limb, path, paw, claws, tone = 'dark') => [
  { limb, tone, shapes: [{ shape: 'bend', path, sides: 9 }, { shape: 'ball', at: paw.at, size: paw.size, level: 2 }] },
  { limb, tone: 'claw', bare: true, shapes: [{ shape: 'thorns', size: claws.size, list: claws.spread.map((side) => [[paw.at[0] + side, paw.at[1] - claws.drop * 0.3, paw.at[2] - paw.size[2] * 0.8], [paw.at[0] + side * 1.25, paw.at[1] - claws.drop, paw.at[2] - paw.size[2] - claws.long]]) }] },
];

const WOLF_FRONT = [[0, 0.1, 0.02, 0.2], [0, -0.16, 0.04, 0.17], [0, -0.44, 0.08, 0.095], [0, -0.7, -0.02, 0.075], [0, -0.84, -0.06, 0.08]];
const WOLF_BACK = [[0, 0.1, 0.02, 0.24], [0, -0.14, -0.06, 0.22], [0, -0.38, 0, 0.12], [0, -0.58, 0.16, 0.08], [0, -0.82, 0.06, 0.07], [0, -0.88, -0.02, 0.08]];
const WOLF_PAW = { at: [0, -0.88, -0.1], size: [0.11, 0.08, 0.16] };
const WOLF_CLAWS = { spread: [-0.07, 0, 0.07], size: 0.028, long: 0.08, drop: 0.05 };

const BEAR_FRONT = [[0, 0.24, 0.02, 0.36], [0, -0.1, 0, 0.36], [0, -0.5, 0.04, 0.27], [0, -0.92, -0.02, 0.24], [0, -1.08, -0.04, 0.24]];
const BEAR_BACK = [[0, 0.24, 0.02, 0.4], [0, -0.1, -0.06, 0.4], [0, -0.5, 0.02, 0.28], [0, -0.86, 0.08, 0.22], [0, -1, 0, 0.22]];
const BEAR_CLAWS = { spread: [-0.17, -0.06, 0.06, 0.17], size: 0.05, long: 0.2, drop: 0.1 };

export const BEAST_MODEL = {
  outline: { color: '#f3dcc8', grow: 0.024 },
  glow: { eye: 5, pad: 1.6, heart: 2.4, stone: 0 },
  wolf: {
    limbs: { head: { at: [0, 1.18, -0.78] }, jaw: { on: 'head', at: [0, 0.08, -0.46] }, tail: { at: [0, 1.04, 0.98] }, frontLeft: { at: [-0.2, 0.95, -0.46] }, frontRight: { at: [0.2, 0.95, -0.46] }, backLeft: { at: [-0.2, 0.98, 0.72] }, backRight: { at: [0.2, 0.98, 0.72] } },
    parts: [
      { tone: 'dark', shapes: [{ shape: 'bend', squash: [0.82, 1, 1], path: [[0, 1, 1.1, 0.02], [0, 1.02, 0.98, 0.22], [0, 1.02, 0.6, 0.31], [0, 1, 0.1, 0.29], [0, 1, -0.4, 0.38], [0, 1.08, -0.72, 0.31], [0, 1.18, -0.92, 0.2]] }] },
      { tone: 'mid', shapes: [
        { shape: 'spikes', heart: [0, 1.1, -0.72], along: [0, 0.35, -1], radii: [0.24, 0.27], tip: [0.24, 0.42], count: 11, size: 0.12, start: TAU / 4 },
        { shape: 'thorns', size: 0.09, list: [[[0, 1.3, -0.3], [0, 1.52, 0.08]], [[0, 1.28, 0.1], [0, 1.44, 0.44]], [[0, 1.28, 0.5], [0, 1.4, 0.84]]] },
        { shape: 'thorns', mirror: true, size: 0.09, list: [[[0.2, 0.92, 0.72], [0.36, 0.84, 1.08]], [[0.22, 0.78, -0.46], [0.36, 0.62, -0.18]]] },
      ] },
      { limb: 'tail', tone: 'mid', shapes: [{ shape: 'bend', path: [[0, 0, 0, 0.08], [0, 0.04, 0.24, 0.13], [0, 0.02, 0.6, 0.2], [0, -0.06, 0.98, 0.14], [0, -0.12, 1.3, 0.005]] }] },
      { limb: 'head', tone: 'dark', shapes: [
        { shape: 'bend', path: [[0, -0.12, 0.12, 0.23], [0, 0.04, -0.08, 0.23], [0, 0.18, -0.26, 0.22]] },
        { shape: 'ball', at: [0, 0.24, -0.36], size: [0.23, 0.21, 0.27] },
        { shape: 'bend', path: [[0, 0.22, -0.48, 0.17], [0, 0.18, -0.68, 0.115], [0, 0.155, -0.88, 0.085], [0, 0.15, -0.96, 0.03]] },
        { shape: 'thorns', mirror: true, size: 0.085, list: [[[0.13, 0.38, -0.28], [0.21, 0.72, -0.2]], [[0.19, 0.2, -0.3], [0.38, 0.1, -0.12]], [[0.17, 0.08, -0.3], [0.3, -0.08, -0.1]]] },
      ] },
      { limb: 'head', tone: 'pale', bare: true, shapes: [{ shape: 'bend', squash: [1.02, 0.7, 1], path: [[0, 0.11, -0.4, 0.15], [0, 0.12, -0.6, 0.115], [0, 0.13, -0.84, 0.078], [0, 0.14, -0.9, 0.02]] }] },
      { limb: 'head', tone: 'nose', bare: true, shapes: [{ shape: 'ball', at: [0, 0.185, -0.95], size: [0.055, 0.042, 0.045], level: 2 }] },
      { limb: 'head', tone: 'mid', bare: true, shapes: [{ shape: 'thorns', mirror: true, size: 0.05, list: [[[0.13, 0.4, -0.335], [0.195, 0.64, -0.245]]] }, { shape: 'thorns', mirror: true, size: 0.05, list: [[[0.05, 0.39, -0.5], [0.2, 0.35, -0.46]]] }] },
      { limb: 'jaw', tone: 'dark', shapes: [{ shape: 'bend', path: [[0, 0, 0.04, 0.12], [0, -0.01, -0.2, 0.08], [0, 0.01, -0.4, 0.05], [0, 0.02, -0.46, 0.01]] }] },
      { limb: 'head', tone: 'claw', bare: true, shapes: [{ shape: 'thorns', mirror: true, size: 0.024, list: [[[0.055, 0.11, -0.86], [0.05, -0.01, -0.87]], [[0.075, 0.1, -0.72], [0.07, 0.03, -0.73]]] }] },
      { limb: 'head', tone: 'eye', bare: true, shapes: [{ shape: 'ball', mirror: true, at: [0.125, 0.29, -0.545], size: [0.045, 0.03, 0.05], level: 2 }] },
      ...['frontLeft', 'frontRight'].flatMap((limb) => leg(limb, WOLF_FRONT, WOLF_PAW, WOLF_CLAWS)),
      ...['backLeft', 'backRight'].flatMap((limb) => leg(limb, WOLF_BACK, { at: [0, -0.92, -0.06], size: WOLF_PAW.size }, WOLF_CLAWS)),
    ],
  },
  bear: {
    limbs: { head: { at: [0, 1.42, -1.02] }, jaw: { on: 'head', at: [0, -0.23, -0.5] }, frontLeft: { at: [-0.4, 1.2, -0.62] }, frontRight: { at: [0.4, 1.2, -0.62] }, backLeft: { at: [-0.4, 1.12, 0.78] }, backRight: { at: [0.4, 1.12, 0.78] } },
    parts: [
      { tone: 'dark', shapes: [{ shape: 'bend', sides: 16, squash: [0.96, 1, 1], path: [[0, 1.16, 1.42, 0.02], [0, 1.2, 1.24, 0.42], [0, 1.24, 0.72, 0.64], [0, 1.24, 0.1, 0.64], [0, 1.36, -0.5, 0.7], [0, 1.44, -0.9, 0.52], [0, 1.42, -1.14, 0.36]] }, { shape: 'ball', at: [0, 1.3, 1.4], size: [0.14, 0.13, 0.12], level: 2 }] },
      { tone: 'mid', shapes: [
        { shape: 'spikes', heart: [0, 1.4, -0.78], along: [0, 0.2, -1], radii: [0.52, 0.54], tip: [0.24, 0.42], count: 13, size: 0.16, start: TAU / 4 },
        { shape: 'spikes', heart: [0, 1.3, -0.1], along: [0, 0.08, -1], radii: [0.58, 0.62], tip: [0.16, 0.44], count: 9, size: 0.15, start: 0.2, span: Math.PI },
        { shape: 'spikes', heart: [0, 1.24, 0.6], along: [0, 0, -1], radii: [0.56, 0.58], tip: [0.14, 0.42], count: 9, size: 0.14, start: 0.1, span: Math.PI },
      ] },
      { limb: 'head', tone: 'dark', shapes: [
        { shape: 'bend', path: [[0, -0.02, 0.16, 0.42], [0, 0.02, -0.1, 0.42], [0, 0.02, -0.3, 0.36]] },
        { shape: 'ball', at: [0, 0.04, -0.42], size: [0.42, 0.37, 0.4] },
        { shape: 'ball', at: [0, -0.02, -0.7], size: [0.2, 0.17, 0.26], level: 2 },
        { shape: 'ball', mirror: true, at: [0.31, 0.36, -0.3], size: [0.15, 0.16, 0.09], level: 2 },
        { shape: 'thorns', mirror: true, size: 0.13, list: [[[0.36, -0.02, -0.34], [0.58, -0.16, -0.12]], [[0.3, -0.2, -0.34], [0.44, -0.42, -0.14]]] },
      ] },
      { limb: 'head', tone: 'pale', bare: true, shapes: [{ shape: 'bend', squash: [1.1, 0.86, 1], path: [[0, -0.03, -0.62, 0.19], [0, -0.05, -0.84, 0.165], [0, -0.05, -1, 0.12], [0, -0.05, -1.06, 0.02]] }, { shape: 'ball', mirror: true, at: [0.31, 0.36, -0.355], size: [0.09, 0.1, 0.06], level: 2 }] },
      { limb: 'head', tone: 'nose', bare: true, shapes: [{ shape: 'ball', at: [0, 0.01, -1.04], size: [0.09, 0.065, 0.06], level: 2 }] },
      { limb: 'jaw', tone: 'dark', shapes: [{ shape: 'bend', squash: [1.1, 0.8, 1], path: [[0, 0, 0.06, 0.22], [0, -0.02, -0.16, 0.18], [0, 0, -0.4, 0.13], [0, 0.01, -0.5, 0.02]] }] },
      { limb: 'head', tone: 'claw', bare: true, shapes: [{ shape: 'thorns', mirror: true, size: 0.04, list: [[[0.1, -0.12, -0.94], [0.09, -0.32, -0.95]], [[0.13, -0.12, -0.8], [0.12, -0.24, -0.81]]] }] },
      { limb: 'head', tone: 'eye', bare: true, shapes: [{ shape: 'ball', mirror: true, at: [0.17, 0.12, -0.77], size: [0.05, 0.036, 0.05], level: 2 }] },
      { limb: 'head', tone: 'mid', bare: true, shapes: [{ shape: 'thorns', mirror: true, size: 0.075, list: [[[0.05, 0.13, -0.8], [0.33, 0.3, -0.66]], [[0.1, 0.24, -0.72], [0.36, 0.42, -0.5]]] }] },
      ...['frontLeft', 'frontRight'].flatMap((limb) => leg(limb, BEAR_FRONT, { at: [0, -1.07, -0.14], size: [0.27, 0.14, 0.34] }, BEAR_CLAWS)),
      ...['backLeft', 'backRight'].flatMap((limb) => leg(limb, BEAR_BACK, { at: [0, -1, -0.12], size: [0.25, 0.13, 0.34] }, BEAR_CLAWS)),
      { trim: 'stone', tone: 'stone', shapes: [{ shape: 'rocks', seed: 41, list: [[0, 1.98, -0.42, 0.34], [0.34, 1.86, -0.24, 0.27], [-0.36, 1.84, -0.3, 0.29], [0.12, 1.92, 0.14, 0.27], [-0.2, 1.86, 0.36, 0.24], [0.6, 1.5, -0.56, 0.3], [-0.6, 1.5, -0.56, 0.31], [0.2, 1.84, 0.72, 0.2]] }] },
      { trim: 'heart', tone: 'heart', bare: true, shapes: [{ shape: 'heart', at: [0, 2.06, -0.36], size: 0.36, thick: 0.05, pitch: 0.18 }] },
    ],
  },
  paw: {
    limbs: {},
    parts: [
      { tone: 'dark', shapes: [
        { shape: 'bend', sides: 22, path: [[0, 0.3, 0.3, 0.7], [0, 0.9, 0.46, 0.62], [0, 1.9, 0.6, 0.72], [0, 3.6, 0.8, 0.98], [0, 6.5, 1.1, 1.25], [0, 9, 1.4, 1.35]] },
        { shape: 'ball', at: [0, 0.34, 0.02], size: [0.94, 0.42, 0.86], level: 4 },
        ...[[-0.72, -0.52], [-0.26, -0.8], [0.26, -0.8], [0.72, -0.52]].map(([x, z]) => ({ shape: 'ball', at: [x, 0.3, z], size: [0.29, 0.28, 0.42], level: 3 })),
      ] },
      { tone: 'mid', shapes: [
        { shape: 'spikes', heart: [0, 1.1, 0.48], along: [0, 1, 0.12], radii: [0.56, 0.56], tip: [0.42, 0.62], count: 17, size: 0.17 },
        { shape: 'spikes', heart: [0, 1.9, 0.6], along: [0, 1, 0.12], radii: [0.64, 0.64], tip: [0.4, 0.8], count: 15, size: 0.2, shift: 0.2 },
        { shape: 'spikes', heart: [0, 3, 0.72], along: [0, 1, 0.12], radii: [0.82, 0.82], tip: [0.44, 1], count: 15, size: 0.24 },
        { shape: 'spikes', heart: [0, 4.4, 0.9], along: [0, 1, 0.12], radii: [1, 1], tip: [0.5, 1.2], count: 15, size: 0.28, shift: 0.2 },
      ] },
      { tone: 'claw', shapes: [[-0.78, -0.9], [-0.27, -1.18], [0.27, -1.18], [0.78, -0.9]].map(([x, z]) => ({ shape: 'bend', sides: 8, path: [[x, 0.34, z + 0.1, 0.14], [x * 1.03, 0.34, z - 0.16, 0.12], [x * 1.06, 0.18, z - 0.42, 0.07], [x * 1.07, -0.06, z - 0.54, 0.004]] })) },
      { tone: 'pad', bare: true, shapes: [
        { shape: 'ball', at: [0, 0.02, 0.16], size: [0.6, 0.15, 0.44], level: 3 },
        { shape: 'ball', mirror: true, at: [0.32, 0.03, 0.4], size: [0.3, 0.13, 0.24], level: 3 },
        ...[[-0.72, -0.56], [-0.26, -0.86], [0.26, -0.86], [0.72, -0.56]].map(([x, z]) => ({ shape: 'ball', at: [x, 0.09, z], size: [0.17, 0.12, 0.24], level: 3 })),
      ] },
      { trim: 'stone', tone: 'stone', shapes: [{ shape: 'rocks', seed: 87, list: [[-0.5, 0.74, -0.14, 0.26], [0.04, 0.82, -0.3, 0.3], [0.54, 0.74, -0.12, 0.27], [-0.62, 1.7, 0.2, 0.34], [0.64, 1.9, 0.24, 0.38], [0.1, 2.2, 0, 0.36], [-0.5, 3, 0.1, 0.42], [0.62, 3.6, 0.2, 0.5], [-0.76, 4.6, 0.3, 0.55]] }] },
    ],
  },
};
