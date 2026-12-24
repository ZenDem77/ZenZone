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
