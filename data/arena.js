export const MOONGLASS = {
  x: 7800,
  y: 1100,
  pool: 190,
  shore: 30,
  stones: 290,
  arc: { from: Math.PI * 1.08, to: Math.PI * 1.92 },
  flat: 0.82,
  clear: 380,
  reach: 250,
  path: [[7980, 2300], [7930, 1900], [7850, 1550], [7800, 1330]],
  waypoint: { id: 'moonglass', name: 'Moonglass', x: 7960, y: 1390 },
};


export const MOONGLASS_VIEW = {
  seed: 7801,
  margin: 420,
  late: 0.25,
  colors: { deep: '#070b1c', water: '#121a3a', rim: '#8fa4dc', step: '#8e94b4', stepSide: '#565b7a', stepLight: '#c4cbe6', ink: '#23263d', moon: '#eef2ff', shade: '#b9c4e6', star: '#dfe8ff', glow: '#a9c0ff' },
  steps: { rings: [{ radius: 206, count: 26, depth: 26, missing: 0.14 }, { radius: 240, count: 30, depth: 24, missing: 0.38 }], gap: 0.12, wear: 5 },
  moon: { x: -18, y: -22, radius: 74, strip: 1.5, wobble: 2.4, rate: 1.1, craters: [[-22, -18, 15], [20, 8, 20], [-8, 30, 11], [30, -28, 8]] },
  stars: 46,
  light: { width: 118, height: 860, opacity: 0.12, foot: 120, glow: 720, glowOpacity: 0.12, motes: 14, rate: 0.32 },
  path: { from: 150, to: 46, spread: 58, size: [7, 17], glow: 26 },
  reflection: { opacity: 0.42, drop: 1.7, stone: 0.3 },
  rings: { time: 1.5, from: 10, to: 74, width: 2.2, opacity: 0.6 },
  glimpse: { every: [20, 40], time: 6, scale: 2.1, opacity: 0.72, color: '#02040d', reach: 150 },
  hum: 760,
  label: { name: 17, hint: 15, drop: 62, gap: 22 },
};

export const MOONGLASS_SIGHT = {
  duration: 9,
  glide: 1.6,
  back: 8.1,
  margin: 180,
  zoom: 1.25,
  drop: { at: 4, fall: 0.35, height: 260 },
  reveal: { open: [4, 5.7], close: [6.95, 7.6], width: 5 },
  giants: { angles: [1.12, 1.3, 1.5, 1.7, 1.88].map((share) => share * Math.PI), heights: [128, 156, 176, 150, 134], color: '#01030b', edge: '#7f97d8', eye: '#cfe0ff', eyesAt: 5.3 },
  self: { from: 5.5, to: 6.5, start: 34, end: 138, eyesAt: 6.45, eye: '#f4f8ff' },
  name: { at: 7.3, y: 158, size: 54, spacing: 12, rise: 0.6, color: '#eef3ff', glow: '#9db8ff' },
};

export const ARENA_FLOOR = {
  size: 1680,
  floor: 640,
  spawn: { player: 215, boss: -120 },
  delay: 1.1,
  guard: 1.2,
  ending: 2.2,
  seed: 9120,
  moon: { radius: 210, depth: 0.45, opacity: 0.34, mark: 0.16, edge: 0.72 },
  stars: { count: 150, depth: 0.4 },
  reflection: 0.3,
  rim: { width: 5, glow: 46 },
  giants: { angles: [0.12, 0.3, 0.5, 0.7, 0.88, 1.2, 1.5, 1.8].map((share) => share * Math.PI + Math.PI), reach: 90, tall: 300, opacity: 0.5 },
  calm: 0.34,
};

export const FLOOR_MIST = { seed: 7533, count: 24, size: [110, 210], opacity: 0.17, flat: 0.5, drift: 46, rate: 0.16, reach: 95, push: 150, back: 1.5, close: 2 };

export const ARENA_SINK = {
  duration: 1.6,
  stone: { from: 0, to: 0.5 },
  walk: { from: 0.15, to: 0.75, y: 60 },
  shape: { from: 0.25, to: 1.3, size: 250 },
  sink: { from: 0.7, to: 1.45, depth: 26, shrink: 0.3 },
  rings: [0.7, 0.9, 1.1],
  fill: { from: 1.2, to: 1.6 },
  rise: { from: 0.25, to: 1.1, y: 150 },
  clear: { from: 0, to: 0.55 },
  zoom: 1.12,
};

export const ARENA_PANEL = {
  dim: 'rgba(5, 7, 20, 0.72)',
  title: { y: 46, size: 34 },
  panel: { width: 880, height: 548, y: 92 },
  arrow: { width: 92, height: 124, gap: 14, glyph: 14, line: 5 },
  portrait: { x: 178, y: 186, radius: 136, boss: 250, name: 352 },
  text: { x: 350, width: 496, nameY: 56, name: 38, levelY: 94, level: 23, hintY: 120, hintHeight: 62, hint: 24, minSize: 20 },
  star: { y: 212, gap: 56, size: 15, text: 24, lit: '#c98a14', dark: '#c3ac86', fresh: '#e2560f', light: { first: 0.7, gap: 0.55, pop: 0.35, grow: 0.9, notes: [{ sound: 'starLit1' }, { sound: 'starLit2' }, { sound: 'starLit3' }] } },
  record: { y: 388, gap: 32, size: 22 },
  reward: { cardY: 372, width: 300, size: 23, icon: 15, gap: 10 },
  button: { bottom: 26, height: 78, fontSize: 27, fight: 300, close: 210, gap: 24 },
  dots: { y: 672, gap: 24, radius: 4 },
  result: { width: 800, height: 520, y: 104, titleY: 60, title: 40, lineY: 106, line: 24, timeY: 152, time: 26, star: 212, stars: 52, rewardY: 370, button: { width: 226, gap: 20 } },
  open: 7,
};

export const STAR_PANEL = {
  width: 400,
  height: 452,
  apart: 48,
  good: '#3f7a2e',
  title: { y: 44, size: 30 },
  first: 88,
  gap: 116,
  star: { x: 44, y: 14, size: 15 },
  left: 78,
  right: 24,
  text: 22,
  block: 60,
  state: { gap: 14, size: 20 },
  touch: { width: 440, height: 520, title: { y: 50, size: 34 }, first: 98, gap: 134, text: 25, block: 68, state: { gap: 16, size: 23 } },
};

export const MOVE_SIGN = {
  size: 30,
  line: 6,
  lift: 82,
  drop: 74,
  top: 92,
  side: 12,
  enter: 0.14,
  least: 0.7,
  leave: 0.3,
  slide: 26,
  text: '#fff8e8',
  rule: { drop: 23, over: 14, width: 4 },
};

export const ARENA_STUN = {
  freeze: 0.12,
  tremble: 2,
  grace: 1,
  wait: 1.5,
  rest: 4,
  open: 200,
  settle: 0.3,
  push: { distance: 90, duration: 0.4, easePower: 2.4, reach: 220 },
  shiver: { rate: 34, size: [1, 3.4] },
  label: 1.6,
  calm: 0.4,
  wave: { startRadius: 50, endRadius: 420, duration: 0.7, lineWidth: 8 },
};

export const STUN_COUNTER = {
  x: 26,
  y: 236,
  width: 250,
  height: 112,
  hits: { y: 20, size: 36 },
  damage: { y: 60, size: 28 },
  best: { y: 94, size: 20 },
  fade: { hold: 1.8, time: 0.6 },
};
