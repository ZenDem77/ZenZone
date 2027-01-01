export const YORI_SCULPT = {
  scale: 1.32,
  outline: { color: '#0d0c11', grow: 0.02 },
  neck: [0, 1.12, -0.04],
  shoulder: [0.62, 1.02, 0],
  face: { cell: 256, looks: ['whole', 'cracked', 'half'], reach: 0.8, size: 0.78, middle: 0.5 },
  slit: { at: [0, 0.586, -0.845], half: 0.33, wide: 0.032, power: 2.6 },
  slots: { at: [0, 0.98, 0.56], angles: [-2.62, -2.02, -1.12, -0.52], size: 1.25, lean: 0.24, away: 0.1, gap: 0.05 },
  parts: {
    coat: {
      from: [-1.35, -0.05, -1.3], to: [1.35, 1.42, 1.3], step: 0.06,
      shapes: [
        { kind: 'bell', low: 0.02, high: 1, rings: [1.12, 0.92, 0.7, 0.56, 0.58], deep: 0.88, folds: { count: 7, fine: 15, depth: 0.09 } },
        { kind: 'ball', at: [0, 1, 0], size: [0.7, 0.3, 0.48], soft: 0.14 },
        { kind: 'limb', from: [0, 0, -1.3, 0.26], to: [0, 0.62, -0.78, 0.04], cut: true, soft: 0.08 },
      ],
    },
    tabard: {
      from: [-0.45, 0, -1.25], to: [0.45, 1.2, -0.3], step: 0.045,
      shapes: [
        { kind: 'limb', from: [0.09, 0.98, -0.44, 0.1], to: [0.12, 0.1, -0.86, 0.13], mirror: true },
        { kind: 'limb', from: [0, 0.98, -0.45, 0.1], to: [0, 0.05, -0.88, 0.13], soft: 0.08 },
      ],
    },
    shade: { from: [-0.9, -0.3, -0.85], to: [0.9, 1.4, 0.9], step: 0.07, shapes: [{ kind: 'ball', at: [0, 0.54, 0.02], size: [0.68, 0.7, 0.66] }] },
    hood: {
      from: [-1.1, -0.45, -1.1], to: [1.1, 1.75, 1.25], step: 0.055,
      shapes: [
        { kind: 'ball', at: [0, 0.6, 0.07], size: [0.86, 0.82, 0.84] },
        { kind: 'ball', at: [0, 0.02, 0.1], size: [0.78, 0.34, 0.68], soft: 0.22 },
        { kind: 'ball', at: [0, -0.14, 0.16], size: [0.96, 0.24, 0.8], soft: 0.16 },
        { kind: 'limb', from: [0, 0.98, 0.5, 0.3], to: [0, 0.62, 1.16, 0.07], soft: 0.3 },
        { kind: 'ball', at: [0, 0.5, -0.86], size: [0.62, 0.74, 0.62], cut: true, soft: 0.09 },
        { kind: 'ball', at: [0, 0.54, 0.02], size: [0.69, 0.71, 0.67], cut: true, soft: 0.03 },
      ],
    },
    mask: {
      from: [-0.75, -0.3, -1.1], to: [0.75, 1.2, -0.1], step: 0.035,
      shapes: [
        { kind: 'ball', at: [0, 0.56, -0.5], size: [0.53, 0.56, 0.31] },
        { kind: 'limb', from: [0, 0.3, -0.62, 0.2], to: [0, 0.02, -0.68, 0.07], soft: 0.2 },
        { kind: 'limb', from: [0.1, 0.78, -0.76, 0.06], to: [0.44, 0.72, -0.62, 0.05], soft: 0.09, mirror: true },
        { kind: 'limb', from: [0, 0.48, -0.8, 0.05], to: [0, 0.16, -0.84, 0.03], soft: 0.08 },
        { kind: 'box', at: [0, 0.586, -0.86], half: [0.34, 0.045, 0.16], round: 0.03, cut: true, soft: 0.03 },
      ],
    },
    scarf: {
      from: [-0.95, 0.6, -0.95], to: [0.95, 1.5, 0.95], step: 0.055,
      shapes: [
        { kind: 'hoop', at: [0, 1.1, -0.02], reach: 0.54, thick: 0.17, deep: 0.92, tilt: 0.08 },
        { kind: 'hoop', at: [0, 1.0, -0.04], reach: 0.6, thick: 0.12, deep: 0.92, tilt: -0.12, soft: 0.05 },
      ],
    },
    tails: {
      from: [-0.55, 0.1, 0.1], to: [0.95, 1.4, 2.3], step: 0.06,
      shapes: [
        { kind: 'limb', from: [0.22, 1.12, 0.42, 0.13], to: [0.5, 0.92, 1.25, 0.16] },
        { kind: 'limb', from: [0.5, 0.92, 1.25, 0.16], to: [0.66, 0.6, 2.05, 0.08], soft: 0.1 },
        { kind: 'limb', from: [0.02, 1.08, 0.45, 0.12], to: [-0.08, 0.76, 1.1, 0.14], soft: 0.03 },
        { kind: 'limb', from: [-0.08, 0.76, 1.1, 0.14], to: [-0.22, 0.38, 1.7, 0.06], soft: 0.1 },
      ],
    },
    plates: {
      from: [-1.25, 0.55, -0.6], to: [1.25, 1.45, 0.6], step: 0.05,
      shapes: [
        { kind: 'ball', at: [0.72, 1.06, 0], size: [0.36, 0.2, 0.4], mirror: true },
        { kind: 'ball', at: [0.86, 0.86, 0], size: [0.29, 0.17, 0.35], soft: 0.02, mirror: true },
      ],
    },
  },
  shared: ['fist', 'palm', 'arm', 'sleeve', 'feet', 'sash'],
  body: [
    { part: 'coat', tone: 'coat', cloth: 1, sway: [0.66, 0.66] },
    { part: 'tabard', tone: 'crimson', cloth: 1, sway: [0.66, 0.66] },
    { part: 'sash', tone: 'hoodLight', cloth: 1 },
    { part: 'feet', tone: 'hoodShade', cloth: 1 },
    { part: 'plates', tone: 'plateLight' },
    { part: 'scarf', tone: 'crimsonLight', cloth: 1 },
    { part: 'tails', tone: 'crimsonLight', cloth: 1, sway: [1.15, 0.7], loose: 2.1 },
    { part: 'shade', tone: 'hoodShade', on: 'head', cloth: 1 },
    { part: 'hood', tone: 'hood', on: 'head', cloth: 1 },
    { part: 'mask', tone: 'mask', on: 'head', faced: true },
  ],
};
