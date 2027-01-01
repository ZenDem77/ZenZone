export const YORI_POSES = {
  rest: { hands: [[0.35, -1.18], [0.35, 1.18]], open: [0, 0] },
  waiting: { hands: [[1.3, 0], [-0.25, 1.15]], open: [1, 0], lean: 0.05 },
  caught: { hands: [[0.72, -0.35], [-0.3, 1.2]], open: [0, 0], lean: -0.13, lift: 0.05 },
  flinch: { hands: [[-0.3, -1.3], [-0.3, 1.3]], open: [1, 1], lean: -0.2, squash: 0.95 },
  empty: { hands: [[0.3, -1.05], [0.3, 1.05]], open: [1, 1], raise: [-0.35, -0.35], lean: -0.05 },
  pulling: { hands: [[0.95, -0.12], [0.55, 0.45]], open: [0, 0], raise: [-0.5, -0.5], lean: -0.1, lift: 0.07, squash: 0.96 },
  yank: { hands: [[-0.55, -0.55], [-0.25, 1]], open: [0, 0], lean: -0.27, lift: 0.04 },
  jerked: { hands: [[1.75, 0.05], [-0.7, 1.15]], open: [1, 1], lean: 0.25, lift: 0.07 },
  knocked: { hands: [[-0.45, -1.2], [-0.45, 1.2]], open: [1, 1], lean: -0.22 },
  signs: {
    straight: { hands: [[-1.1, -1], [1.15, 0.5]], open: [0, 1], lean: -0.17 },
    moon: { hands: [[-0.25, -1.75], [0.75, 0.7]], open: [0, 1], lean: -0.1, squash: 0.97 },
    anchor: { hands: [[0.3, -0.3], [0.2, 1.2]], open: [0, 1], raise: [1.65, 0], squash: 1.06, lift: -0.06 },
    crossing: { hands: [[-0.35, -1.6], [-0.35, 1.6]], open: [0, 0], lift: 0.1, squash: 0.94 },
    wheel: { hands: [[0.9, 0.42], [0.9, -0.42]], open: [0, 0], lift: 0.1, squash: 0.92 },
    reach: { hands: [[-0.7, -0.95], [1.6, 0.1]], open: [0, 1], lean: 0.14 },
    needles: { hands: [[0.55, -0.7], [0.3, 1.15]], open: [0, 0], raise: [0.5, 0] },
    cut: { hands: [[-0.5, -1.15], [0.8, 0.6]], open: [0, 1], lean: -0.1 },
    surge: { hands: [[0.85, 0.1], [-0.35, 1]], open: [1, 0], raise: [-0.95, -0.25], lift: 0.3, squash: 0.9, lean: 0.07 },
    roads: { hands: [[0.1, -1.55], [0.1, 1.55]], open: [1, 1], raise: [0.35, 0.35], squash: 1.06, lift: -0.08 },
    star: { hands: [[0.2, -0.75], [0.2, 0.75]], open: [1, 1], raise: [1.35, 1.35], squash: 1.07, lift: -0.08 },
  },
  blows: {
    straight: { hands: [[1.75, 0.2], [-0.65, 0.8]], open: [1, 0], lean: 0.22, time: 0.3 },
    moon: { hands: [[1.25, 0.95], [-0.6, -0.7]], open: [1, 0], lean: 0.15, time: 0.34 },
    anchor: { hands: [[0.35, -0.3], [0.2, 1.2]], open: [1, 0], raise: [2.1, 0], squash: 1.1, lift: -0.1, time: 0.32 },
    crossing: { hands: [[1.15, 0.5], [1.15, -0.5]], open: [1, 1], lean: 0.14, time: 0.36 },
    wheel: { hands: [[0.15, -1.6], [0.15, 1.6]], open: [1, 1], squash: 1.08, time: 0.34 },
    reach: { hands: [[2, 0.1], [-0.8, 0.8]], open: [0, 0], lean: 0.25, time: 0.34 },
    needles: { hands: [[1.7, 0.25], [0.1, 1.1]], open: [1, 0], lean: 0.12, time: 0.24 },
    cut: { hands: [[1.55, 0.6], [-0.3, 1]], open: [0, 0], lean: 0.15, time: 0.24 },
    roads: { hands: [[0.35, -1.9], [0.35, 1.9]], open: [1, 1], squash: 1.1, time: 0.36 },
    star: { hands: [[1.8, -0.5], [1.8, 0.5]], open: [1, 1], lean: 0.24, time: 0.5 },
  },
  kneel: { hands: [[-0.8, 1.12], [0.8, 1.12]], open: [1, 1], lift: 0.36, squash: 0.9, search: { rate: 1.9, reach: 0.34, sway: 0.05 }, gather: { lift: 0.2, squash: 0.95 } },
  nod: { lift: 0.14, squash: 0.95, lean: 0 },
};

export const YORI_MOTION = {
  springs: { rest: 95, sign: 200, blow: 1400, stun: 120, catch: 620 },
  body: 165,
  breathe: { rate: 1.3, hand: 0.045, body: 0.016 },
  cloth: {
    scarf: { stiff: 38, damp: 5.5, drag: 0.0022, most: 0.7, wind: 0.1, rate: 1.3 },
    hem: { stiff: 44, damp: 6.5, drag: 0.002, most: 0.55, wind: 0.05, rate: 1.05 },
    hood: { stiff: 90, damp: 7, drag: 0.0012, most: 0.35, wind: 0.03, rate: 1.6 },
  },
  ribbon: { lag: 8 },
  caught: 0.2,
  flinch: 0.32,
  yank: 0.17,
  breath: { first: 2.5, every: 5.5 },
  sling: 0.1,
};

export const YORI_LOOK = {
  ink: '#0d0c11',
  hood: '#2b2630', hoodLight: '#4a4152', hoodShade: '#15131a',
  coat: '#35222b', coatShade: '#21161d', coatEdge: '#5e4650',
  crimson: '#8f1f2e', crimsonLight: '#b93a46',
  plate: '#3c3944', plateLight: '#6c6776',
  glove: '#54505e', gloveShade: '#35323d',
  mask: '#68636f', maskLight: '#918b99', maskShade: '#454150',
  slit: '#ffe3c4', slitDark: '#17141b',
  skin: '#d8ab86', skinShade: '#b3835f', hair: '#2a2024', eye: '#1c1518',
  slots: [-2.62, -2.02, -1.12, -0.52],
  slot: { away: 0.62, size: 1.3, spread: 0.14 },
  hand: 0.4,
  held: 1.02,
  ring: 1.75,
  rising: { away: 2.75, low: 0.72, size: 1.7 },
};

export const YORI_MASK_FALL = { time: 1.5, reach: 58, rise: 52, fade: 1, drop: 1.5, turns: 2.3 };

export const YORI_SHARDS = { count: 9, time: 0.75, speed: [150, 430], size: [7, 19], spin: 13, rise: 30 };

export const YORI_STAR_SHARDS = { count: 16, time: 0.9, speed: [260, 720], size: [14, 36], spin: 10, rise: 44 };

export const YORI_INTRO = { land: 0.66, from: { x: -880, y: -330 }, stow: 1.72, spare: 3 };

export const YORI_REST = {
  time: 3.4,
  down: [1.45, 1.85],
  sink: [2, 3.25],
  depth: 4.4,
  line: 1.36,
  rings: [2, 2.35, 2.7, 3.05],
  ring: { time: 0.9, from: 0.7, to: 2.6, flat: 0.32 },
  voice: 0.1,
  water: 1.95,
  blade: { at: 0.15, land: 1.3, from: { x: 620, y: -150 }, turns: 2.6 },
  clip: 7,
};

export const YORI_CUT = {
  time: 0.85, hold: 0.17, size: 46, gap: 9, fly: 620, aside: 210, spin: 15, drop: 70,
  line: { reach: 150, width: 13, time: 0.3, opacity: 0.95 },
  flash: { radius: 120, opacity: 0.75, time: 0.16 },
  last: 1.5,
};

export const YORI_HOME_STAR = {
  arms: 3, open: 0.4, line: 0.045, hub: 0.16, glow: 0.22,
  ghosts: { count: 3, apart: 0.2, opacity: 0.32 },
  disc: { opacity: 0.12, rim: 5 },
  fold: 0.16, foldSpin: 24,
  cut: { shrink: 0.12, hold: 0.13, gap: 22, faster: 1.35, spin: 9, fade: 0.45, lineScale: 1.75, flashScale: 1.6 },
};

export const YORI_WHIP = { time: 0.34, parts: 44, wave: 30, turns: 2.2, width: 4 };

export const YORI_CHIPS = {
  gravity: 1500, fade: 0.25,
  anchor: { count: 14, time: 0.75, speed: [150, 330], up: [260, 560], size: [4, 11] },
  rip: { count: 9, time: 0.55, speed: [90, 240], up: [180, 400], size: [3, 8] },
};

export const YORI_DUST = { long: 420, step: 14, size: [4, 19], opacity: 0.17, fade: 0.45, color: '#cdb9ab' };

export const YORI_CRESCENT = { long: 360, parts: 22, width: 46, fade: 0.55 };

export const YORI_ROADS_LOOK = { dark: '#07060b', opacity: 0.5, reach: 2400, rate: 3, web: { width: 1.6, opacity: 0.34, sag: 26 }, next: { thread: 0.85, width: 2.6, glow: 0.5, rate: 7 } };

export const YORI_PULSE = { long: 110, time: 0.4, width: 9 };

export const YORI_LATER = { share: 0.42, clear: 0.62, fade: 0.12 };

export const YORI_WHEEL_LOOK = { wind: [0.55, 0.78, 1], scar: { time: 1.7, radius: 172, width: 7 } };

export const YORI_STROKE = {
  reach: { time: 0.34, radius: 112, half: 1.25, width: 52, sweep: 0.1 },
  cut: { time: 0.26, radius: 158, half: 1.02, width: 40, sweep: 0.08 },
};

export const YORI_GHOST = { every: 30, time: 0.38, opacity: 0.5 };

export const YORI_ROOTS = { lines: 4, parts: 7, spread: 26, width: 4, pulse: 0.5 };
