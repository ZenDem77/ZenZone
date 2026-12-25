export const LENS = {
  context: { antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true },
  bright: ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'],
  samples: 4,
  noiseSeed: 99991,
  far: 4000,
  shade: { range: 5, spread: 0.10, least: 0.05 },
  motion: { shutter: 0.021, most: 0.05 },
  bloom: { steps: [2, 4, 8, 16, 32, 64], cut: 0.9, gain: 0.62 },
  rays: { share: 4, from: 1, taps: 12, cut: 1.7, fade: 0.93 },
  streak: { share: 8, from: 2, near: 1.5, far: 9, cut: 1.5 },
  units: { map: 2, mapB: 3, noise: 4, room: 5, night: 6, extra: 7, shade: 8, shadeDepth: 9, depth: 10, air: 11, rays: 12, streak: 13, floor: 14 },
  plain: {
    uExposure: 1, uPlain: 0, uBloom: 0.24, uEdge: 1.15, uGrain: 0.02, uSplit: 0.005, uSharp: 0.25, uRush: 0, uGray: 0, uInk: 0, uCut: 0.4, uGlass: 0, uCenter: [0.5, 0.5], uRing: [0, 1, 0, 0], uVeil: [0, 0, 0, 0], uTint: [1, 1, 1],
    uPaper: [1, 1, 1], uLine: [0, 0, 0], uHalf: [0.5, 0.5, 0.5], uPunch: 1.34, uColor: 1.2, uShadows: [0.97, 0.97, 1.07], uLights: [1.02, 1, 0.98], uRayTint: [1, 1, 1], uStreakPower: 0.5, uStreakTint: [0.62, 0.46, 1],
  },
};
