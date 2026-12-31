export const MEMORY_RULES = {
  fade: 0.8,
  skipAfter: 0.4,
  speed: 235,
  scale: 1.35,
  ease: 6,
  margin: 60,
  talk: 105,
  subtitleY: 640,
  prompt: { y: 74, size: 21, line: 34 },
  paused: { size: 30, note: 19, dim: 0.75, color: '#fff6e0' },
  bars: { height: 44, color: '#07060f' },
  vignette: '#05040c',
};

export const MEMORY_LANDS = {
  highland: { sky: '#33466b', inner: '#6f8f6a', outer: '#2f4a4c', tuft: '#8fb07c', pebble: '#5d7468', seed: 301, tufts: 190, trees: 26, leaves: ['#3f6b52', '#4f8460', '#6aa06f'], trunk: '#4b3a35' },
  lake: { inner: '#3d5a78', outer: '#141f3a', tuft: '#5b7f95', pebble: '#354c69', seed: 302, tufts: 80, trees: 7, leaves: ['#22405a', '#2f5570', '#3f6c85'], trunk: '#27283f' },
  snowfield: { inner: '#b9cbe0', outer: '#4f6686', tuft: '#dce8f5', pebble: '#8ea6c2', seed: 303, tufts: 120, trees: 22, leaves: ['#4c6f80', '#6f95a5', '#e4eef7'], trunk: '#3f3c4d' },
  desert: { inner: '#a07a58', outer: '#2e2342', tuft: '#c39a6c', pebble: '#7b5b4c', seed: 304, tufts: 90, trees: 0, leaves: ['#4d6b4c', '#4d6b4c', '#4d6b4c'], trunk: '#4d6b4c' },
  hall: { inner: '#2b2547', outer: '#0a0816', tuft: '#3a3260', pebble: '#1d1833', seed: 305, tufts: 60, trees: 0, leaves: ['#2b2547', '#2b2547', '#2b2547'], trunk: '#2b2547' },
  morning: { inner: '#e9f0fa', outer: '#a9bdd8', tuft: '#ffffff', pebble: '#c6d5e8', seed: 306, tufts: 110, trees: 12, leaves: ['#7d98ad', '#9db4c6', '#f4f8fd'], trunk: '#5a5668' },
  dusk: { inner: '#6e5a7c', outer: '#221b3a', tuft: '#8a7494', pebble: '#4d4064', seed: 307, tufts: 130, trees: 14, leaves: ['#3c3457', '#4e446c', '#655784'], trunk: '#2c2440' },
};

export const RACE = {
  width: 3300,
  start: { x: 260, y: 400 },
  friends: { matt: [330, 330], qyrie: [180, 470], terence: [120, 360], frank: [210, 290] },
  tree: { x: 3000, y: 330 },
  callAt: 1.4,
  runAt: 2.2,
  matt: 300,
  others: 165,
  dropAfter: 1500,
  dropBehind: 520,
  touch: 62,
  meet: 180,
  linger: 5.2,
};

export const PRACTICE = {
  hero: { x: 560, y: 430 },
  qyrie: { x: 760, y: 410 },
  sleepers: { matt: [250, 330], terence: [330, 250], frank: [190, 450] },
  fire: { x: 300, y: 370 },
  moon: { x: 940, y: 170, radius: 62 },
  lake: { x: 960, y: 200, width: 420, height: 170 },
  firstAt: 3.4,
  swings: 6,
  every: 4.2,
  close: 2,
  window: 0.3,
  ring: { from: 150, to: 44, width: 5, color: '#f4efdb', hit: '#ffe08a' },
  lines: { 5: 'sleep', 6: 'more' },
  linger: 4.6,
};

export const LIGHTS = {
  width: 2300,
  height: 1500,
  fire: { x: 1150, y: 760 },
  lost: { matt: [1960, 300], qyrie: [330, 380], terence: [420, 1240], frank: [1900, 1230] },
  seats: { matt: [-95, -50], qyrie: [95, -50], terence: [-110, 40], frank: [110, 40] },
  seat: { x: 0, y: 82 },
  touch: 74,
  home: 150,
  sight: 330,
  follow: 52,
  countAt: 1,
  countGap: 1,
  linger: 5,
  storm: { count: 230, speed: [420, 760], length: [10, 26], color: '#f4f8ff', slant: 0.45, seed: 71 },
};

export const FIREWORKS = {
  bounds: { left: 220, right: 1060, top: 210, bottom: 590 },
  hero: { x: 640, y: 480 },
  friends: { matt: [430, 440], qyrie: [840, 450], terence: [330, 330], frank: [640, 270] },
  firstAt: 3.4,
  every: 1.45,
  waves: 13,
  warn: 1.45,
  radius: 74,
  spread: 210,
  burst: 0.9,
  sooty: 1.6,
  last: { warn: 2.4, radius: 460, x: 640, y: 400 },
  after: { plan: 1.7, laugh: 4.6, snow: 6.6, end: 11 },
  colors: ['#ff9d6b', '#ffe08a', '#a9ead8', '#c8b2ff', '#ff8fae'],
  seed: 93,
};

export const DOOR = {
  width: 1900,
  floor: 430,
  start: 200,
  speed: 72,
  door: 1500,
  stop: 1390,
  through: 1660,
  backTries: 3,
  back: 70,
  riseTime: 2.4,
  leave: { dark: 1.3 },
  friends: { matt: [-78, -52], qyrie: [-96, 40], terence: [74, -58], frank: [82, 42] },
  atDoor: { matt: [1452, 330], qyrie: [1440, 508], terence: [1520, 296], frank: [1528, 536] },
  outside: { from: 340, to: 760, time: 7.5, girl: { x: 1120, y: 300 }, waveAt: 3.4, lineAt: 7.2, cutAt: 9.2 },
  slip: { wait: 2.2, time: 6.5, x: 520, y: 330 },
  drip: 2.6,
};

export const NIGHT = {
  fire: { x: 640, y: 400 },
  hero: { x: 640, y: 600 },
  seat: { x: 640, y: 505 },
  seats: [[-150, -20], [150, -20], [-92, -112], [92, -112], [-205, 78], [205, 78], [0, -150]],
  order: ['ebba', 'ysolde', 'hroald', 'zahra'],
  special: ['wick', 'sunniva', 'tobin'],
  extra: 3,
  lap: 5.5,
  portal: { x: 1130, y: 120, radius: 46, color: '#a98bff' },
  sleep: 7,
  mark: { lift: 88, size: 9, bob: 4, rate: 3, color: '#ffe08a', edge: '#241640', line: 5 },
  bounds: { left: 200, right: 1080, top: 190, bottom: 650 },
};

export const MEMORY_PAGE = {
  seed: 417,
  colors: { ink: '#4a3a2a', paper: '#fbf3dc', light: '#dcefff' },
};
