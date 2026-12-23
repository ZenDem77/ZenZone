export const LENS = {
  context: { antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true },
  bright: ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'],
  samples: 4,
  noiseSeed: 99991,
  bloom: { steps: [2, 4, 8, 16, 32, 64], cut: 0.9, gain: 0.62 },
  units: { map: 2, mapB: 3, noise: 4, room: 5, night: 6, extra: 7 },
  wake: { around: 40, along: 26 },
  plain: { uExposure: 1, uPlain: 0, uBloom: 0.95, uEdge: 0.85, uGrain: 0.022, uSplit: 0.01, uRush: 0, uGray: 0, uInk: 0, uCut: 0.4, uCenter: [0.5, 0.5], uRing: [0, 1, 0, 0], uVeil: [0, 0, 0, 0], uTint: [1, 1, 1], uPaper: [1, 1, 1], uLine: [0, 0, 0], uHalf: [0.5, 0.5, 0.5] },
};
