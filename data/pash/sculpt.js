const ACROSS = [0.33, 0.11, -0.11, -0.33];
const curled = (across) => ({ kind: 'limb', from: [across, 0.2, -0.7, 0.14], to: [across, -0.04, -0.93, 0.125], soft: 0.05 });
const tucked = (across) => ({ kind: 'limb', from: [across, -0.06, -0.92, 0.12], to: [across, -0.24, -0.66, 0.11], soft: 0.03 });
const WRIST = { kind: 'limb', from: [0, 0, 0.16, 0.25], to: [0, 0, -0.2, 0.27] };
const PALM = { kind: 'box', at: [0, 0, -0.46], half: [0.43, 0.3, 0.34], round: 0.17, soft: 0.14 };
const THUMB = [{ kind: 'limb', from: [0.4, -0.08, -0.34, 0.15], to: [0.43, -0.24, -0.7, 0.13], soft: 0.08 }, { kind: 'limb', from: [0.43, -0.24, -0.7, 0.13], to: [0.12, -0.3, -0.92, 0.11], soft: 0.03 }];

export const PASH_SCULPT = {
  scale: 1.5,
  outline: { color: '#2a1810', grow: 0.02 },
  neck: [0, 1.16, -0.02],
  shoulder: [0.6, 1.06, 0],
  arm: { upper: 0.62, lower: 0.62 },
  hand: 0.4,
  face: { cell: 256, columns: 3, rows: 2, ids: ['calm', 'inhaling', 'gentle', 'determined', 'laughing', 'surprised'], reach: 0.8, size: 0.5 },
  parts: {
    phalanx: {
      from: [-1.3, -1.3, -1.3], to: [1.3, 2.3, 1.3], step: 0.1,
      shapes: [
        { kind: 'limb', from: [0, 0, 0, 1], to: [0, 1, 0, 0.93] },
        { kind: 'ball', at: [0, 0.62, 0.3], size: [0.86, 0.5, 0.86], soft: 0.3 },
        { kind: 'hoop', at: [0, 0.16, 0], reach: 1.02, thick: 0.05, cut: true, soft: 0.06 },
      ],
    },
    stump: {
      from: [-1.3, -1.3, -1.3], to: [1.3, 2.3, 1.3], step: 0.1,
      shapes: [
        { kind: 'limb', from: [0, 0, 0, 1], to: [0, 1, 0, 0.95] },
        { kind: 'hoop', at: [0, 0.16, 0], reach: 1.02, thick: 0.05, cut: true, soft: 0.06 },
        { kind: 'box', at: [-0.7, 1.75, 0.2], half: [0.75, 0.75, 1.4], round: 0.05, cut: true, soft: 0.05 },
        { kind: 'box', at: [0.6, 1.95, -0.3], half: [0.8, 0.6, 1.5], round: 0.05, cut: true, soft: 0.05 },
        { kind: 'box', at: [0.1, 1.55, 0.95], half: [0.5, 0.5, 0.5], round: 0.05, cut: true, soft: 0.05 },
      ],
    },
    mound: {
      from: [-1.2, -1.2, -1.2], to: [1.2, 1.2, 1.2], step: 0.12,
      shapes: [{ kind: 'ball', at: [0, 0, 0], size: [1, 1, 1] }],
    },
    head: {
      from: [-1, -0.2, -1.05], to: [1, 1.45, 0.95], step: 0.05,
      shapes: [
        { kind: 'ball', at: [0, 0.62, 0], size: [0.72, 0.7, 0.7] },
        { kind: 'ball', at: [0, 0.3, -0.12], size: [0.6, 0.42, 0.56], soft: 0.2 },
        { kind: 'ball', at: [0.36, 0.44, -0.44], size: [0.22, 0.18, 0.2], soft: 0.16, mirror: true },
        { kind: 'ball', at: [0, 0.5, -0.73], size: [0.12, 0.1, 0.14], soft: 0.08 },
        { kind: 'ball', at: [0.74, 0.58, 0.04], size: [0.09, 0.19, 0.14], soft: 0.07, mirror: true },
        { kind: 'limb', from: [0, 0.1, 0, 0.3], to: [0, -0.1, 0, 0.34], soft: 0.14 },
      ],
    },
    beard: {
      from: [-0.95, -1.05, -1.2], to: [0.95, 0.85, 0.5], step: 0.05,
      shapes: [
        { kind: 'limb', from: [0, 0, -0.5, 0.28], to: [0, -0.42, -0.72, 0.22] },
        { kind: 'limb', from: [0, -0.4, -0.72, 0.22], to: [0.02, -0.9, -0.84, 0.04], soft: 0.1 },
        { kind: 'limb', from: [0.66, 0.52, -0.2, 0.09], to: [0.48, 0.06, -0.38, 0.18], soft: 0.12, mirror: true },
        { kind: 'limb', from: [0.48, 0.06, -0.38, 0.18], to: [0.14, -0.22, -0.6, 0.22], soft: 0.16, mirror: true },
        { kind: 'limb', from: [0.26, -0.1, -0.66, 0.13], to: [0.22, -0.52, -0.82, 0.04], soft: 0.06, mirror: true },
      ],
    },
    brows: {
      from: [-0.8, 0.55, -1], to: [0.8, 1.05, -0.3], step: 0.035,
      shapes: [
        { kind: 'limb', from: [0.14, 0.86, -0.71, 0.05], to: [0.38, 0.92, -0.62, 0.085], mirror: true },
        { kind: 'limb', from: [0.38, 0.92, -0.62, 0.085], to: [0.62, 0.74, -0.52, 0.03], soft: 0.05, mirror: true },
      ],
    },
    crown: {
      from: [-0.95, 0.05, -0.5], to: [0.95, 2.05, 1.1], step: 0.055,
      shapes: [
        { kind: 'ball', at: [0, 0.6, 0.13], size: [0.76, 0.66, 0.68] },
        { kind: 'ball', at: [0, 0.98, -0.62], size: [0.86, 0.62, 0.86], cut: true, soft: 0.08 },
        { kind: 'ball', at: [0, 0.2, -0.68], size: [0.9, 0.9, 0.62], cut: true, soft: 0.08 },
        { kind: 'limb', from: [0, 1.18, 0.12, 0.16], to: [0, 1.42, 0.16, 0.2], soft: 0.08 },
        { kind: 'limb', from: [0, 1.42, 0.16, 0.2], to: [0, 1.78, 0.32, 0.03], soft: 0.08 },
      ],
    },
    band: { from: [-0.35, 1.05, -0.25], to: [0.35, 1.42, 0.5], step: 0.03, shapes: [{ kind: 'hoop', at: [0, 1.24, 0.13], reach: 0.17, thick: 0.05 }] },
    robe: {
      from: [-1.2, -0.05, -1.15], to: [1.2, 1.42, 1.15], step: 0.06,
      shapes: [
        { kind: 'bell', low: 0.02, high: 0.98, rings: [0.98, 0.84, 0.66, 0.56, 0.62], deep: 0.86, folds: { count: 9, fine: 17, depth: 0.075 } },
        { kind: 'ball', at: [0, 1, 0], size: [0.68, 0.34, 0.5], soft: 0.14 },
        { kind: 'ball', at: [0.52, 1.07, 0], size: [0.27, 0.23, 0.29], soft: 0.14, mirror: true },
        { kind: 'limb', from: [0, 0.02, -1.15, 0.2], to: [0, 0.6, -0.72, 0.03], cut: true, soft: 0.08 },
      ],
    },
    chest: {
      from: [-1, 0.2, -0.75], to: [1, 1.4, 0.75], step: 0.055,
      shapes: [
        { kind: 'ball', at: [0, 1, 0.02], size: [0.62, 0.36, 0.42] },
        { kind: 'ball', at: [0, 0.6, 0], size: [0.46, 0.38, 0.36], soft: 0.2 },
        { kind: 'ball', at: [0.24, 1.02, -0.27], size: [0.27, 0.19, 0.18], soft: 0.06, mirror: true },
        { kind: 'ball', at: [0.13, 0.74, -0.31], size: [0.12, 0.09, 0.09], soft: 0.04, mirror: true },
        { kind: 'ball', at: [0.13, 0.56, -0.31], size: [0.12, 0.08, 0.09], soft: 0.04, mirror: true },
        { kind: 'ball', at: [0.58, 1.07, 0], size: [0.26, 0.24, 0.27], soft: 0.1, mirror: true },
      ],
    },
    wrap: { from: [-1, 0.35, -0.75], to: [1, 1.45, 0.75], step: 0.05, shapes: [{ kind: 'hoop', at: [0, 0.88, 0], reach: 0.56, thick: 0.09, tilt: 0.62, deep: 0.8 }] },
    trousers: {
      from: [-0.85, 0.02, -0.7], to: [0.85, 0.72, 0.7], step: 0.05,
      shapes: [
        { kind: 'ball', at: [0, 0.5, 0], size: [0.46, 0.18, 0.38] },
        { kind: 'limb', from: [0.25, 0.44, 0, 0.27], to: [0.33, 0.2, 0.02, 0.22], soft: 0.1, mirror: true },
        { kind: 'limb', from: [0.33, 0.2, 0.02, 0.22], to: [0.33, 0.1, 0.02, 0.12], soft: 0.04, mirror: true },
      ],
    },
    feet: { from: [-0.7, -0.05, -0.8], to: [0.7, 0.35, 0.4], step: 0.04, shapes: [{ kind: 'ball', at: [0.33, 0.09, -0.16], size: [0.17, 0.11, 0.33], mirror: true }, { kind: 'limb', from: [0.33, 0.1, 0.04, 0.13], to: [0.33, 0.22, 0.05, 0.11], soft: 0.06, mirror: true }] },
    collar: {
      from: [-0.75, 0.5, -0.8], to: [0.75, 1.5, 0.45], step: 0.045,
      shapes: [
        { kind: 'limb', from: [0.36, 1.31, 0.1, 0.075], to: [0.34, 1.2, -0.32, 0.08], mirror: true },
        { kind: 'limb', from: [0.34, 1.2, -0.32, 0.08], to: [0.06, 0.74, -0.55, 0.06], soft: 0.05, mirror: true },
      ],
    },
    hem: { from: [-0.45, 0, -1.1], to: [0.45, 0.72, -0.4], step: 0.04, shapes: [{ kind: 'limb', from: [0.2, 0.05, -0.84, 0.045], to: [0.05, 0.6, -0.52, 0.045], mirror: true }] },
    sash: { from: [-0.8, 0.45, -0.75], to: [0.8, 0.85, 0.75], step: 0.045, shapes: [{ kind: 'hoop', at: [0, 0.64, 0], reach: 0.56, thick: 0.075, deep: 0.86 }, { kind: 'ball', at: [0.42, 0.64, -0.36], size: [0.12, 0.12, 0.1], soft: 0.04 }] },
    tails: {
      from: [0.2, -0.05, -0.9], to: [0.9, 0.72, -0.1], step: 0.035,
      shapes: [{ kind: 'limb', from: [0.43, 0.62, -0.42, 0.05], to: [0.5, 0.14, -0.66, 0.075] }, { kind: 'limb', from: [0.45, 0.62, -0.38, 0.05], to: [0.66, 0.24, -0.5, 0.07], soft: 0.02 }],
    },
    arm: { from: [-0.4, -0.25, -0.4], to: [0.4, 1.25, 0.4], step: 0.06, shapes: [{ kind: 'limb', from: [0, 0, 0, 0.17], to: [0, 0.45, 0, 0.19] }, { kind: 'limb', from: [0, 0.45, 0, 0.19], to: [0, 1, 0, 0.125], soft: 0.1 }] },
    sleeve: {
      from: [-0.55, -0.3, -0.55], to: [0.55, 1.2, 0.55], step: 0.06,
      shapes: [
        { kind: 'limb', from: [0, 0, 0, 0.21], to: [0, 0.8, 0, 0.36] },
        { kind: 'limb', from: [0, 0.94, 0, 0.29], to: [0, 1.3, 0, 0.34], cut: true, soft: 0.05 },
      ],
    },
    fist: { from: [-0.75, -0.6, -1.3], to: [0.85, 0.6, 0.5], step: 0.055, shapes: [WRIST, PALM, ...ACROSS.flatMap((across) => [curled(across), tucked(across)]), ...THUMB] },
    palm: {
      from: [-0.85, -0.5, -1.85], to: [1, 0.5, 0.5], step: 0.055,
      shapes: [
        WRIST,
        { ...PALM, half: [0.43, 0.17, 0.36], round: 0.15 },
        ...ACROSS.map((across, index) => ({ kind: 'limb', from: [across, 0.02, -0.72, 0.13], to: [across * 1.35, 0.08, [-1.42, -1.6, -1.56, -1.34][index], 0.095], soft: 0.05 })),
        { kind: 'limb', from: [0.36, -0.02, -0.28, 0.15], to: [0.76, -0.03, -0.8, 0.11], soft: 0.1 },
      ],
    },
    point: {
      from: [-0.75, -0.6, -2], to: [0.85, 0.6, 0.5], step: 0.055,
      shapes: [WRIST, PALM, ...ACROSS.slice(1).flatMap((across) => [curled(across), tucked(across)]), { kind: 'limb', from: [0.33, 0.14, -0.7, 0.145], to: [0.33, 0.12, -1.78, 0.105], soft: 0.06 }, { kind: 'limb', from: [0.4, -0.08, -0.34, 0.15], to: [0.3, -0.26, -0.86, 0.12], soft: 0.08 }],
    },
    storm: { from: [-0.75, -0.6, -1.3], to: [0.85, 0.6, 1.1], step: 0.036, shapes: [{ kind: 'limb', from: [0, 0, 0.95, 0.04], to: [0, 0, -0.2, 0.3] }, PALM, ...ACROSS.flatMap((across) => [curled(across), tucked(across)]), ...THUMB] },
    lifting: {
      from: [-0.85, -0.5, -1.85], to: [1, 0.55, 1.1], step: 0.042,
      shapes: [
        { kind: 'limb', from: [0, 0, 0.95, 0.04], to: [0, 0, -0.2, 0.28] },
        { ...PALM, half: [0.43, 0.17, 0.36], round: 0.15 },
        ...ACROSS.flatMap((across, index) => {
          const tip = [-1.3, -1.46, -1.42, -1.24][index];
          return [{ kind: 'limb', from: [across, 0, -0.72, 0.13], to: [across * 1.25, 0.06, tip + 0.36, 0.115], soft: 0.05 }, { kind: 'limb', from: [across * 1.25, 0.06, tip + 0.36, 0.115], to: [across * 1.3, 0.34, tip, 0.09], soft: 0.04 }];
        }),
        { kind: 'limb', from: [0.36, 0, -0.28, 0.15], to: [0.76, 0.2, -0.7, 0.11], soft: 0.1 },
      ],
    },
  },
  body: {
    robe: [
      { part: 'robe', tone: 'robe', cloth: 1, sway: [0.62, 0.62] },
      { part: 'hem', tone: 'lining', cloth: 1, sway: [0.62, 0.62] },
      { part: 'collar', tone: 'lining', cloth: 1 },
      { part: 'trousers', tone: 'robeDark', cloth: 1 },
    ],
    bare: [
      { part: 'chest', tone: 'skin' },
      { part: 'wrap', tone: 'wrap', cloth: 1 },
      { part: 'trousers', tone: 'trousers', cloth: 1 },
    ],
    both: [
      { part: 'sash', tone: 'sash', cloth: 1 },
      { part: 'tails', tone: 'sash', cloth: 1, sway: [0.62, 0.5], loose: 1.8 },
      { part: 'feet', tone: 'robeDark', cloth: 1 },
      { part: 'head', tone: 'skin', face: true, on: 'head' },
      { part: 'crown', tone: 'hair', hair: 1, on: 'head', knot: true },
      { part: 'band', tone: 'sash', on: 'head' },
      { part: 'brows', tone: 'hair', hair: 1, on: 'head' },
      { part: 'beard', tone: 'hair', hair: 1, on: 'head', sway: [0.1, 1], beard: true },
    ],
  },
};
