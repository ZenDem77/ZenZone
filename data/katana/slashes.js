export const SLASH_COLORS = { core: '#ffffff', silver: '#ece8fd', lilac: '#b9abf2', violet: '#7b66d9', deep: '#3b2c86', ink: '#130e26', night: '#17103a', star: '#ffffff' };

const crescent = (settings) => ({ lead: 0.03, squish: [1, 1], tilt: 0, shift: [0, 0], peak: 0.62, smear: { time: 0.034, inner: 0.3, streaks: 13 }, open: 0.035, tear: 0.035, life: 0.26, ink: 0.62, strands: 9, dry: 0.25, dust: 6, glow: 0.2, thread: 0.34, coil: 0, ...settings });

export const KATANA_SLASHES = {
  cut1: crescent({ sweep: [-92, 78], thick: 40, tilt: 78, squish: [1, 0.9] }),
  cut2: crescent({ sweep: [96, -84], thick: 34, tilt: 90, squish: [1, 0.97], peak: 0.58, strands: 8 }),
  cut3: crescent({ sweep: [-84, 56], thick: 48, tilt: 18, squish: [1.02, 0.72], shift: [2, 10], peak: 0.72, strands: 10 }),
  cut4: crescent({ lead: 0.066, sweep: [-136, 232], thick: 48, peak: 0.48, strands: 14, dry: 0.5, dust: 14, life: 0.46, tear: 0.075, glow: 0.26, ink: 0.7, squish: [1, 0.965], tilt: 32, coil: 0.24 }),
  lunge: crescent({ sweep: [104, -92], thick: 44, tilt: 80, squish: [1.02, 0.86], peak: 0.7, strands: 10, dust: 9 }),
};

export const MOON_CUTS = [
  { freeze: 0, open: 0.05, hold: 0.02, close: 0.2, thick: 0.13, night: 0, stars: 0, strands: 4, dust: 4, shade: 0, line: 1.6, glow: 0.12, ground: 0 },
  { freeze: 0.05, open: 0.06, hold: 0.05, close: 0.26, thick: 0.4, night: 0.75, stars: 30, strands: 5, dust: 14, shade: 0.16, line: 2.4, glow: 0.3, ground: 0.5 },
  { freeze: 0.08, open: 0.07, hold: 0.07, close: 0.32, thick: 0.52, night: 0.9, stars: 70, strands: 6, dust: 24, shade: 0.3, line: 3, glow: 0.42, ground: 0.8 },
  { freeze: 0.12, open: 0.08, hold: 0.12, close: 0.42, thick: 0.64, night: 1, stars: 150, strands: 7, dust: 44, shade: 0.5, line: 3.8, glow: 0.6, ground: 1.2 },
];

export const LINE_CUTS = {
  mark: { over: 1.5, wait: 0, line: 0.05, open: 0.05, close: 0.16, thick: 7 },
  heavyMark: { over: 1.9, wait: 0, line: 0.08, open: 0.05, close: 0.24, thick: 13 },
  late: { over: 2.1, wait: 0.2, line: 0.06, open: 0.06, close: 0.3, thick: 17 },
  pass: { over: 1, wait: 0, line: 0.09, open: 0.05, close: 0.24, thick: 15 },
  passPerfect: { over: 1, wait: 0, line: 0.2, open: 0.06, close: 0.34, thick: 20 },
  lunge: { over: 1, wait: 0, line: 0.03, open: 0.03, close: 0.16, thick: 9 },
  flicker: { over: 1, wait: 0, line: 0, open: 0.05, close: 0.44, thick: 78, stars: 46 },
  flickerAgain: { over: 1, wait: 0, line: 0.05, open: 0.05, close: 0.34, thick: 52, stars: 30 },
  shot: { over: 1, wait: 0, line: 0.06, open: 0.04, close: 0.16, thick: 10 },
};

export const BODY_CUT = { slip: 4, open: 0.03, hold: 0.05, close: 0.13, heavy: 1.9, death: { slide: 26, turn: 0.32, duration: 0.6, hold: 0.07, motes: 16, rise: 26 } };

export const GUST = { radius: 26, time: 0.12, gap: 46, most: 10 };

export const LIGHT_THREADS = {
  points: 8,
  gap: 6.2,
  fan: 0.3,
  wave: { rate: 3.4, size: 0.62 },
  drag: 7,
  stiff: 120,
  tear: 120,
  layers: [{ color: '#7b66d9', width: 4.4, opacity: 0.4 }, { color: '#ffffff', width: 1.5, opacity: 0.95 }],
  tip: { color: '#ffffff', radius: 1.7 },
};

export const THREAD_SNAP = { kick: 190, spread: 170, drag: 4.5, fall: 260, life: 0.6 };
