export const STACK_BARS = {
  width: 250,
  lift: 4,
  pop: 0.32,
  popGap: 0.07,
  fall: 0.55,
  sweep: 0.38,
  follow: 13,
  settle: 11,
  near: 0.002,
  full: 0.985,
  behind: { opacity: 0.45, room: 4 },
  rest: { after: 4, opacity: 0.5, rate: 6 },
  calm: 0.45,
};

export const MOON_BAR = {
  height: 34,
  middle: -19,
  moon: { radius: 12.5, tilt: -0.5, line: 1.4, back: 0.9, pop: 0.3 },
  crescent: { from: 30, gap: 23, size: [8.6, 7.4, 6.2], open: 1.25, bite: 0.62, pop: 0.45, line: 3.4, empty: '#4a4370' },
  tips: { from: 92, to: 128, wide: 2.6, inner: 1.2, empty: '#5d5682' },
  glow: { radius: 34, piece: 2, opacity: 0.5, pulse: 0.2, rate: 3.1 },
  shards: { count: 5, seed: 41, far: [16, 9], drop: 22, size: [3.2, 2], turn: 5 },
  petals: { count: 6, seed: 57, color: '#f6c9dd', pace: 0.22, from: [-95, 75], drift: 34, rise: -15, drop: 26, size: [3.4, 1.9], turn: 1.4 },
  sweep: { reach: 118, tall: 14, line: 3 },
};

export const BLOOD_BAR = {
  height: 42,
  back: [[112, -7], [84, -45], [-34, -52], [-122, -3]],
  edge: [[-122, -3], [-62, -29], [26, -31], [84, -6]],
  steel: ['#5a5560', '#8d868c', '#d9d0c8'],
  blood: '#9b1422',
  shine: { color: '#ff8d8a', opacity: 0.55, inset: 2.4 },
  notch: { color: '#f0e6da', ink: 3.6, line: 1.5 },
  shaft: { from: [-74, -6.4], bend: [10, -9.5], to: [124, -5.4], lines: [['#120a0c', 6.4], ['#3b2b2c', 3.4], ['#6b5450', 1.1]], wrap: { color: '#8f1d2a', from: -66, gap: 5, count: 6, line: 1.6 } },
  joint: { x: 104, y: -6.4, radius: 5.4 },
  surface: { wave: 2.4, rate: 4, steps: 8 },
  glow: { color: '#e0243a', lines: [[13, 0.12], [8, 0.2]], pulse: 0.5, rate: 5 },
  grin: { from: 0.32, to: 0.66, teeth: 12, open: 5.6, bite: 4.2, line: 1.9, mouth: '#16060a', color: '#fff3e6' },
  eyes: { at: [0.42, 0.56], rise: 0.27, size: [3.4, 1.5], color: '#fff3e6' },
  drips: { count: 4, pace: 0.8, drop: 13 },
  splash: { count: 7, seed: 73, far: [26, 18], drop: 34, size: 2.6 },
  sweep: { color: '#ffd9d2', long: 0.4, line: 4 },
};

export const CHAIN_BAR = {
  height: 28,
  middle: -18,
  link: { gap: 37, wide: 32, tall: 13.2, ink: 7, line: 3.4, lit: 4, pop: 0.35 },
  sag: 3.4,
  joints: { ink: 6, line: 2.6, color: '#5f7bb4', empty: '#3c4a6e', parts: [[-61, -48, 0], [-24, -13, 0], [13, 24, 2], [48, 61, 2]] },
  dagger: { x: 59, steel: ['#1a2340', '#33456f', '#8fa6cf', '#c4d3ee'], full: ['#1a2340', '#33456f', '#e9f5ff', '#ffffff'], grip: '#2b3a63', guard: '#6f84b5' },
  glow: { color: '#3f8dff', radius: 25, opacity: 0.4, full: 50, fullOpacity: 0.42 },
  bolt: { from: -53, step: 7, spread: 7, fullSpread: 11, rate: 14, seed: 83, lines: [[4, 0.55, '#3f8dff'], [1.5, 1, '#ffffff']] },
  sparks: { count: 3, rate: 9, seed: 97, from: 66, reach: 50, chance: 0.55, color: '#dff0ff', line: 1.2 },
  sweep: { from: [-50, 50], far: [150, 90], spread: 14, line: 3.4 },
};
