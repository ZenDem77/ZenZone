export const SCYTHE_MODEL = {
  pole: { thick: 1.15, sides: 9, wrap: 1.16, wrapLong: 3 },
  blade: { thick: 0.045, ridge: 0.02, black: 0.5, shine: 0.05, edge: 0.2 },
  bones: { blade: 0.09, pole: 0.14, joint: 0.15, shine: 0.03, tone: 0.7 },
  hold: 0,
  poses: {
    flat: { along: [0.5, 0, -0.86], facing: [0, 1, 0] },
    raised: { hand: [1.08, 0.96, -0.36], along: [0.2, 1, 0.3], facing: [0.5, -0.2, 0.85] },
    guard: { hand: [0.46, 1.02, -1.12], along: [0.82, 0.56, -0.1], facing: [0, 0.16, 1] },
  },
  second: { share: -0.62, from: 0.5 },
  hands: { radius: 0.215 },
};

export const REAPER_DRESS = {
  scarf: 'hair',
  hood: { pole: [0, 0.72, 0.7], radius: 1.11, steps: 12, sides: 48, front: 0.98, side: 1.52, back: 1.78, point: 0.42, sharp: 5, droop: 0.2, rim: 0.05, fold: 0.03 },
  halo: { at: [0, 1.62, 0.92], pitch: 1.32, sway: 0.06, thick: 0.05, shine: 0.35 },
  chain: { size: [0.09, 0.06, 0.05], from: [-0.72, 1.12, -0.72], to: [0.72, 1.12, -0.72], sag: 0.34 },
};
