export const KATANA_MODEL = {
  blade: { share: 0.84, steps: 18, back: 0.42, front: 0.58, ridge: 0.06, thick: 0.055, point: 0.9, dim: 0.5, shine: { steel: 0.02, edge: 0.24 } },
  handle: { radius: 0.12, flat: 0.78, wrap: 0.075, high: 0.03 },
  guard: { radius: 0.27, thick: 0.04, flat: 0.8 },
  sheath: { longer: 1.02, radius: 0.17, flat: 0.72, steps: 12, band: 1.1 },
  worn: {
    flat: { at: [-0.75, 1, -0.5], along: [-0.29, 0, 0.96], facing: [0, -1, 0] },
    stood: { at: [-0.86, 0.94, -0.62], along: [-0.17, -0.2, 0.97], facing: [1, 0.1, 0.18] },
  },
  poses: {
    held: { hand: [1.04, 0.84, -0.5], along: [0.34, 0.24, -0.9], facing: [0.2, 0.95, 0.3] },
    guard: { hand: [0.62, 0.96, -1.08], along: [-0.9, 0.42, -0.12], facing: [0.05, 0.1, 1] },
  },
  draw: { pull: [0, 0.14], most: 0.42, free: [0.09, 0.32], pose: [0.32, 1], arc: 0.55 },
  hands: { radius: 0.215, hold: 0.46, idle: [1, 0.8, -0.32], sheath: [-0.9, 0.98, -0.86], brace: [-0.52, 1.02, -1.02] },
  sleeve: { shoulder: [0.7, 1.36, -0.1], steps: 7, sides: 14, radii: [0.3, 0.36, 0.42], sag: 0.26, out: 0.24, flat: 0.72, cuff: 0.09, thick: 0.03 },
  feet: { at: [0.42, 0.13, -0.5], size: [0.25, 0.13, 0.4], strap: { size: 0.05, high: 0.12 } },
  hat: { at: [0, 1.74, -0.05], pitch: -0.13, sides: 30, rings: [[0.0001, 0.74], [0.1, 0.66], [0.52, 0.35], [1.12, 0]], weave: [0.42, 0.72, 0.96], rope: 0.022, rim: 0.05, thick: 0.05 },
  hair: {
    pole: [0, 0.94, 0.34], radius: 1.06, steps: 9, sides: 84, line: { front: 0.78, side: 1.16, back: 1.34, deep: 0.36, locks: 11, uneven: 0.16 },
    gloss: { at: 0.5, wide: 0.12, wave: 0.07, high: 0.012 }, tie: { at: [0, 1.86, 0.72], size: [0.2, 0.2, 0.15] }, tail: { from: [0, 1.92, 0.82], wide: 0.19 }, pin: { toward: [0.74, 0.62, 0.12], far: 1.1, size: 0.3 },
  },
  scarf: { hat: { y: 1.5, radius: 0.9 }, hair: { y: 1.2, radius: 0.99 }, thick: 0.14, tilt: 0.09, steps: 34 },
  cloth: { rows: 20, columns: { narrow: 2, wide: 8 }, pleat: { count: 2.6, deep: 0.075, curl: 0.24 }, thick: 0.022, wave: 0.2, rate: 3.4, waves: 6.5, twist: 0.75, notch: 0.13, calm: [[0, [0, 0]], [0.18, [0.42, 0.3]], [0.5, [0.74, 0.92]], [0.8, [1.24, 1.32]], [1, [1.75, 1.38]]], floor: 0.05, back: 0.78 },
  plate: { at: [-0.86, 1.36, -0.08], size: [0.46, 0.15, 0.5], layers: 3, drop: 0.17, out: 0.1, lean: 0.55 },
  halo: { at: [0, 1.62, 0.9], thick: 0.05, pitch: 1.32, sway: 0.06, steps: 40, shine: 0.85 },
  sash: { y: 0.7, high: 0.13, radius: 1.012, thick: 0.05, steps: 40, knot: { at: [0.5, 0.72, 0.92], size: [0.2, 0.17, 0.14] } },
};
