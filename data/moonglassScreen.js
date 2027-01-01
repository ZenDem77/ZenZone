export const MOON_RANKS = {
  lit: [0, 0.2, 0.5, 1, 1],
  gold: 4,
  times: { half: 150, full: 100, gold: 70 },
};

export const MOON_COLORS = {
  sky: ['#04060f', '#18224a'],
  water: ['#16204a', '#0b1230', '#04060f'],
  star: '#dfe8ff',
  ring: '#cfdcff',
  mist: '#a9b9ee',
  text: '#f2f6ff',
  soft: '#c9d6ff',
  muted: '#a9b9e6',
  off: '#5b6a97',
  gold: '#ffdf94',
  fresh: '#a9f0ff',
  prize: '#8ff0c0',
  missed: '#ff9aa8',
  line: '#7f97d8',
  starOn: '#ffd36b',
  starOff: '#46548a',
  disc: { dark: '#141c3c', edge: '#5b6ea8', face: '#e9efff', crater: '#b9c4e6', glow: '#8fa8ff', goldFace: '#ffe3a0', goldCrater: '#edbf69', goldGlow: '#ffc65c', corona: '#ffd98a' },
  button: { main: '#dfe8ff', mainLit: '#ffffff', mainText: '#10162c', quiet: 'rgba(20, 30, 66, 0.86)', quietLit: 'rgba(52, 72, 138, 0.94)', quietText: '#dfe8ff', edge: '#7f97d8', glow: '#9db8ff' },
};

export const MOON_DISC = {
  craters: [[-0.3, -0.24, 0.2], [0.27, 0.11, 0.27], [-0.11, 0.41, 0.15], [0.41, -0.38, 0.11]],
  crater: 0.6,
  halo: { size: 1.5, grow: 0.5, opacity: 0.16, bright: 0.34 },
  corona: { ring: 1.11, from: 1.14, to: 1.17, short: 0.03, long: 0.09, every: 4, count: 48, turn: 0.03, least: 40, width: 0.014 },
};

export const STILL_WATER = {
  seed: 4411,
  stars: { count: 150, height: 470, size: [0.6, 2], rate: 0.9 },
  mist: { count: 9, y: [-30, 40], size: [160, 330], drift: [4, 12], flat: 0.16, opacity: 0.13 },
  mirror: { strip: 4, rate: 1.3, wave: 0.16, sway: [1, 7] },
  ripple: { time: 2, late: [0, 0.22, 0.44], flat: 0.17, opacity: 0.55, width: 2 },
};

export const BOSS_SCREEN = {
  open: 5,
  horizon: 466,
  title: { x: 48, y: 48, size: 30 },
  moon: { x: 330, y: 258, radius: 204 },
  boss: { y: 368, size: 340, bob: 3, rate: 1.4, glow: 170 },
  mirror: { width: 620, depth: 84, opacity: 0.42, squash: 0.75 },
  ripple: { y: 14, reach: 290 },
  name: { y: 551, size: 42, width: 380 },
  level: { y: 585, size: 22 },
  info: { y: 606, width: 260, height: 80, size: 28 },
  arrow: { x: [58, 526], y: 550, size: 76 },
  board: { x: 680, width: 552 },
  best: { y: 116, size: 26 },
  time: { y: 192, size: 124, glow: 14 },
  rank: { y: 266, size: 26, moon: 22, gap: 44, up: 16, next: 22, width: 270 },
  by: { y: 300, size: 22 },
  rules: [326, 400],
  stun: { y: 364, size: 50, label: 24, gap: 24 },
  stars: { y: 436, gap: 42, size: 13, text: 23, left: 42 },
  reward: { y: 572 },
  fight: { y: 606, height: 80, size: 28 },
  empty: { y: 300, size: 30 },
};

export const WIN_SCREEN = {
  open: 3.5,
  horizon: 392,
  title: { x: 48, y: 48, size: 30, width: 440 },
  by: { size: 22, width: 400 },
  moon: { y: 130, radius: 88 },
  mirror: { width: 620, depth: 90, opacity: 0.2, squash: 0.8 },
  time: { y: 306, size: 150, glow: 12, pop: 0.1, popTime: 0.4 },
  rank: { x: 120, size: 28, width: 330 },
  news: { y: 420, size: 34, plain: 28, width: 1000 },
  stun: { y: 474, size: 44, label: 24, gap: 18 },
  stars: { y: 528, size: 15, text: 23, cell: 320, inset: 50, left: 28, gap: 0.35, pop: 0.35, grow: 0.9, notes: [{ sound: 'starLit1' }, { sound: 'starLit2' }, { sound: 'starLit3' }] },
  reward: { y: 573 },
  button: { y: 606, width: 300, height: 80, gap: 20, size: 28 },
  ripple: { y: 26, reach: 620 },
  fell: { y: 292, size: 54, lineY: 366, line: 28 },
  count: 0.5,
  fade: 0.4,
  beats: {
    best: { counted: 1.7, crack: 1.95, turn: 2.35, turned: 3.1, news: 2.6, stun: 3.2, stars: 3.7 },
    first: { counted: 1.7, crack: null, turn: 1.75, turned: 2.5, news: 2, stun: 2.6, stars: 3.1 },
    slower: { counted: 1.7, crack: null, turn: null, turned: null, news: 1.8, stun: 2.2, stars: 2.7 },
    fell: { counted: 0, crack: null, turn: null, turned: null, news: 0, stun: 0, stars: 0 },
  },
  sounds: { count: { sound: 'timeRise' }, crack: { sound: 'recordCrack' }, turn: { sound: 'recordRise' }, gold: { sound: 'moonGold' } },
};

export const PAUSE_SCREEN = {
  open: 6,
  horizon: 400,
  title: { x: 48, y: 48, size: 30, width: 400 },
  boss: { size: 24, width: 500 },
  moon: { x: 330, y: 160, radius: 86 },
  mirror: { width: 620, depth: 90, opacity: 0.3, squash: 0.6 },
  time: { y: 340, size: 118, glow: 12 },
  rank: { y: 438, size: 28, width: 540 },
  best: { y: 480, size: 24 },
  stun: { y: 516, size: 22 },
  stars: { x: 680, y: 116, width: 552, height: 420, title: { y: 14, size: 26 }, first: 74, gap: 118, size: 15, left: 46, text: 25, state: { drop: 36, size: 22 } },
  note: { y: 570, size: 22, width: 1000 },
  button: { y: 606, width: 216, height: 80, gap: 16, size: 27 },
};

export const INFO_SCREEN = {
  horizon: 660,
  mirror: { width: 10, depth: 10, opacity: 0, squash: 1 },
  icon: { x: 48, y: 24, size: 92 },
  name: { x: 160, y: 54, size: 40, width: 800 },
  level: { y: 93, size: 22 },
  columns: [{ x: 48, width: 568 }, { x: 664, width: 568 }],
  body: { y: 142, bottom: 700 },
  group: { size: 26, rule: 35, line: 46, after: 14 },
  row: { size: 23, line: 30, after: 10 },
  text: { size: 22, line: 27 },
  dot: { size: 9, line: 1.5, room: 28 },
};

export const OLD_TIME = {
  seed: 912,
  y: 424,
  size: 46,
  width: 190,
  tall: 34,
  shards: 8,
  fall: [0.6, 1.5],
  side: 26,
  turn: 0.5,
  drop: 150,
  crack: 0.18,
  hold: 0.24,
  gone: 1.1,
  lines: [[-90, -26], [-50, 28], [24, -34], [84, -8], [56, 30]],
};

export const FIGHT_TIMER = {
  x: 26,
  moon: { x: 32, y: 58, radius: 28 },
  time: { x: 76, y: 44, size: 36 },
  best: { x: 76, y: 80, size: 22 },
  rank: { y: 116, size: 20 },
  wane: 0.6,
  sound: 'moonWane',
};
