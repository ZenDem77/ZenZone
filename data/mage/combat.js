export const MAGE_COLOR = '#d64fc0';

export const MAGE_STATS = { attackSpeed: 0.8, moveSpeed: 205 };

export const MAGE_BOOK = {
  at: [0.74, 1.14],
  size: 0.62,
  cover: '#4a1d4c',
  edge: null,
  page: '#fff3fb',
  ink: '#c46db6',
  spine: '#2c1030',
  hand: { at: [0.12, 1.02], radius: 0.25 },
  orb: { at: [1.28, 0.52], radius: 0.17, color: '#ff9cec', core: '#ffffff', glow: 0.42 },
  float: { rate: 2.2, height: 0.05, turn: 0.05 },
  flip: { every: 2.6, duration: 0.42 },
  strike: { duration: 0.32, reach: 0.24, share: 0.28 },
  charge: { pages: 6, radius: 0.78, size: 0.26, rate: 5.5, lift: 0.14, glow: 1.15 },
  signs: [],
};

export const MAGE_ATTACK = {
  book: MAGE_BOOK,
  bolt: {
    range: 260,
    heldRange: 460,
    cruiseDistance: 190,
    speed: 660,
    radius: 9,
    start: 34,
    fadeDuration: 0.08,
    hitSparks: { count: 5, duration: 0.24, speed: 230, size: 5 },
    hitRing: { startRadius: 8, endRadius: 32, duration: 0.22, lineWidth: 2.5 },
  },
};

export const MAGE_BLINK = {
  letsAttackPass: true,
  distance: 160,
  invincibility: 0.4,
  stacks: 3,
  ghost: { duration: 0.34, opacity: 0.55 },
  ghosts: { count: 4, duration: 0.3, opacity: 0.32 },
  ring: { startRadius: 12, endRadius: 62, duration: 0.3, lineWidth: 4 },
  pages: { count: 9, duration: 0.5, reach: 74, size: 9, spin: 7, color: '#fff3fb', edge: '#d64fc0' },
};

export const landing = (radius, magnitude, hitStop = 0.05) => ({
  ring: { startRadius: 18, endRadius: radius, duration: 0.28, lineWidth: 4 },
  dust: { count: 6, scale: 1.05 },
  sparks: { count: 11, duration: 0.3, speed: 330, size: 5 },
  shake: { magnitude, duration: 0.16, decay: true },
  hitStop,
});

export const MAGE_HEAVY = {
  color: '#ff9cec',
  element: 'arcane',
  cooldown: 4,
  chargeTime: 0.5,
  heavyRecovery: 0.25,
  range: 300,
  heavyBaseMultiplier: 0.3,
  maxMultiplier: 0.8,
  perMark: 0.55,
  radius: 100,
  pose: { pullBack: 6, along: 0.94, across: 1.05 },
  preview: { fill: 0.12, line: 2.5, dash: [12, 9], spin: 0.6, opacity: 0.85, spot: 5, link: 0.3 },
  landing: landing(100, 5),
  kick: { distance: 7, returnTime: 0.2 },
};
