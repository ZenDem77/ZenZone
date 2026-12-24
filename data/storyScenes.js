export const STORY_SCENE = {
  skipAfter: 0.3,
  hudFade: 0.35,
  bars: { height: 62, color: '#07060f', time: 0.4 },
};

export const VIOLET_CHARM = { duration: 3, rise: 0.8, fall: 0.7, sound: 0.15, zoom: 1.5 };

export const MEMORY_DELAY = 1.2;

export const MEMORY = {
  duration: 6,
  fade: 0.7,
  back: '#0b0f1e',
  haze: '#26324d',
  ground: '#141b2f',
  horizon: 0.66,
  gate: { x: 860, width: 92, height: 190, color: '#dfe9ff', stone: '#2c3652' },
  seed: 733,
  dust: 60,
  light: { radius: 9, glow: 62, bounce: 13 },
  colors: { matt: '#ffc27a', qyrie: '#f4efdb', terence: '#a9ead8', frank: '#f3dc8f', zen: '#ffffff' },
  dimmed: '#5b647d',
  watcher: { x: 640, y: 628, scale: 2 },
  sounds: [{ sound: 'memoryWalk' }, { sound: 'memoryFall' }, { sound: 'memoryAlone' }, { sound: 'memorySpark' }],
};

export const NAMING = {
  duration: 5,
  zoom: 1.5,
  old: { from: 0.5, until: 1.6 },
  written: { from: 1.9, time: 1 },
  fadeOut: 4.3,
  y: 142,
  size: 76,
  color: '#fffaf0',
  outline: '#33433f',
  flakes: { count: 90, seed: 91, speed: [28, 70], size: [1.2, 3.4], sway: 16 },
};

export const CARRY = {
  first: 2.6,
  again: 1.4,
  crack: 0.34,
  settle: 0.3,
  turn: 0.2,
  lift: 0.42,
  away: 0.54,
  weapon: 0.8,
  fade: 0.8,
  share: 0.55,
  beside: 46,
  height: 62,
  weaponDrop: 96,
  sway: { rate: 9, lift: 2.4 },
  steps: { near: [0.24, 0.32], away: [0.6, 0.7, 0.86] },
  dark: '#06040d',
};

export const ROOM_FLOWERS = { x: 1056, y: 92, gap: 27 };

export const LAST_WORD = { size: 26, lift: 34 };

export const FIRE_REST = { duration: 3.6, yawn: 1, fadeAt: 2.5, zoom: 1.6, light: '#f4f0ff' };

export const ECHO = {
  zoom: 1.35,
  scale: 1.35,
  opacity: 0.72,
  lift: 62,
  leave: 1.3,
  askAt: 0.6,
  calmTime: 1.2,
  nod: 0.28,
  nodTime: 0.7,
  snow: { x: 40, y: -22 },
  hover: { lift: 40, radius: 7 },
  reach: { x: 250, y: 105 },
  unanswered: 8,
  friends: {
    matt: { duration: 5.4, nodAt: 2.3, restAt: 2.9, calmAt: 3.2 },
    qyrie: { duration: 5, snowAt: 1.8, calmAt: 2.8 },
    terence: { duration: 6, snowAt: 2.6, calmAt: 3.8 },
    frank: { duration: 5.8, nodAt: 2.3, restAt: 2.9, calmAt: 3.4 },
  },
};

export const LEFTOVERS = {
  at: { x: 476, y: 668 },
  counts: [5, 4, 3, 2, 1, 1, 0],
  seed: 505,
  columns: 3,
  gap: { x: 56, y: 48 },
  colors: { blankets: ['#a8584a', '#d8cfae', '#5f9c8c', '#c9a552', '#6d649c'], cup: '#d9d0c0', inside: '#4a3b34', wrapper: '#e8dcb8', outline: '#1b1526' },
};

export const MERCY = {
  floor: 0.01,
  hudFade: 1.4,
  speakAt: 1.6,
  promptAfter: 5,
  prompt: { y: 650, size: 22, fade: 0.9 },
  held: { time: 1.9, raise: 0.45, lower: 0.9, lunge: 16, turn: 1.25, snow: 0.42 },
  lay: { duration: 7.4, weaponAt: 0.7, flowerAt: 2.1, askAt: 4.1, ahead: 62, zoom: 1.5, ease: 1.4, flower: { x: 44, y: -8 }, skipAfter: 1.2 },
};
