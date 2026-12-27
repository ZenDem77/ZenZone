export const REAPER_COLORS = {
  bone: { core: '#fffaf0', silver: '#e6dccd', lilac: '#a89b92', violet: '#5b4d4c', deep: '#2f2527', ink: '#120b0d', night: '#120b0d', star: '#fffaf0' },
  blood: { core: '#b8303c', silver: '#8a1622', lilac: '#6d0a16', violet: '#470610', deep: '#2b0308', ink: '#120305', night: '#120305', star: '#b8303c' },
  drink: { core: '#fff4e6', silver: '#c9b7ab', lilac: '#8a1622', violet: '#4a0710', deep: '#2b0308', ink: '#0d0406', night: '#0d0406', star: '#fff4e6' },
};

const crescent = (settings) => ({ lead: 0.03, squish: [1, 1], tilt: 0, shift: [0, 0], peak: 0.66, smear: { time: 0.036, inner: 0.34, streaks: 11 }, open: 0.03, tear: 0.03, life: 0.24, ink: 0.72, strands: 7, dry: 0.7, dust: 5, glow: 0.12, thread: 0.24, coil: 0, ...settings });
const wild = (settings) => crescent({ life: 0.32, strands: 10, dust: 11, ink: 0.85, smear: { time: 0.05, inner: 0.22, streaks: 17 }, ...settings });

export const REAPER_SLASHES = {
  swing1: crescent({ sweep: [92, -86], thick: 44, tilt: 82, squish: [1, 0.9] }),
  swing2: crescent({ sweep: [-94, 86], thick: 44, tilt: 98, squish: [1, 0.92] }),
  swing3: crescent({ lead: 0.066, sweep: [150, -214], thick: 50, peak: 0.5, strands: 11, dust: 12, life: 0.4, tear: 0.07, coil: 0.2, tilt: 30, squish: [1, 0.96] }),
  pounce: crescent({ sweep: [78, -72], thick: 54, tilt: 84, squish: [1.02, 0.8], peak: 0.74, dust: 9 }),
  carve: crescent({ sweep: [-58, 70], thick: 32, tilt: 20, squish: [1.04, 0.56], shift: [6, 0], life: 0.22 }),
  wound1: crescent({ sweep: [66, -74], thick: 38, tilt: 50, squish: [1.02, 0.66], shift: [4, 0] }),
  wound2: crescent({ sweep: [-96, 74], thick: 58, tilt: 130, squish: [1.02, 0.72], shift: [4, 0], life: 0.3, dust: 10 }),
  butchery1: crescent({ sweep: [-86, 64], thick: 48, tilt: 104, squish: [1, 0.82] }),
  butchery2: crescent({ sweep: [98, -78], thick: 52, tilt: 78, squish: [1, 0.86], life: 0.28 }),
  butchery3: crescent({ lead: 0.04, sweep: [-118, 112], thick: 68, tilt: 90, squish: [1.04, 0.86], peak: 0.7, strands: 11, dust: 16, life: 0.38, tear: 0.05 }),
  wildSwing1: wild({ sweep: [112, -104], thick: 66, tilt: 82, squish: [1, 0.94] }),
  wildSwing2: wild({ sweep: [-114, 104], thick: 66, tilt: 98, squish: [1, 0.95] }),
  wildSwing3: wild({ lead: 0.07, sweep: [190, -210], thick: 74, peak: 0.52, strands: 15, dust: 20, life: 0.5, tear: 0.08, coil: 0.26, tilt: 30, squish: [1, 0.97] }),
  wildPounce: wild({ sweep: [86, -80], thick: 74, tilt: 84, squish: [1.04, 0.84], peak: 0.76, dust: 14 }),
  wildButchery1: wild({ sweep: [100, -96], thick: 70, tilt: 40, squish: [1.04, 0.72] }),
  wildButchery2: wild({ sweep: [-62, 58], thick: 92, tilt: 90, squish: [1.08, 0.7], peak: 0.6 }),
  wildButchery3: wild({ lead: 0.06, sweep: [-196, 184], thick: 90, tilt: 12, peak: 0.58, strands: 16, dust: 26, life: 0.52, tear: 0.08, coil: 0.16 }),
  hook: crescent({ lead: 0.01, sweep: [-24, 190], thick: 34, tilt: 0, life: 0.34, tear: 0.12, peak: 0.6 }),
};

export const REAPER_ECHO = { wait: 0.045, reach: 1.05, strength: 0.95, turn: 0.07 };

export const REAPER_LINES = {
  mark: { over: 1.45, wait: 0, line: 0.02, open: 0.04, close: 0.13, thick: 9 },
  heavy: { over: 1.8, wait: 0, line: 0.02, open: 0.05, close: 0.2, thick: 15 },
  drink: { over: 1, wait: 0, line: 0.02, open: 0.035, close: 0.2, thick: 15 },
  drinkLast: { over: 1, wait: 0, line: 0.02, open: 0.05, close: 0.42, thick: 34 },
};

export const BLOOD_SPRAY = {
  normal: { count: 6, speed: [90, 330], fan: 0.75 },
  side: { count: 3, speed: [80, 240], fan: 0.75 },
  heavy: { count: 11, speed: [120, 470], fan: 0.9 },
  death: { count: 22, speed: [80, 520], fan: 2.4 },
  wound: { count: 18, speed: [140, 520], fan: 0.55 },
  drink: { count: 4, speed: [140, 420], fan: 0.5 },
  burst: { count: 26, speed: [160, 620], fan: Math.PI },
  size: [2, 5.4],
  drag: 6.2,
  fly: [0.16, 0.36],
  stretch: 0.05,
  land: 0.62,
  most: 420,
  ink: '#140305',
  color: '#6d0a16',
  light: '#b8303c',
};

export const BLOOD_GROUND = { most: 150, life: 4.5, fade: 1.6, grow: 0.09, color: '#3d0810', light: '#5c0f19', opacity: 0.62, size: [3, 8] };

export const DRINK_ART = {
  cut: { reach: 0.98, off: 0.16 },
  ghost: { life: 0.17, opacity: 0.85, color: '#1c1114', line: '#e6dccd', moves: ['swing1', 'swing2', 'butchery2', 'wound2'] },
  shadow: { count: 2, life: 0.26, opacity: 0.8, color: '#4a0710', line: '#b8303c' },
  smear: { life: 0.34, streaks: 7, wide: 26, strips: 6, color: '#1c1114', light: '#a89b92', strip: '#c4b7a4' },
  ground: {
    bowl: 0.24, gash: 0.32, last: 0.8,
    scar: { soil: '#40292a', dark: '#1a0709', glow: '#b3162a', open: 0.12, hold: 1.5, fade: 1.4, hot: 0.35, cool: 1.1, rim: 0.22, core: 0.5, jag: 0.24, step: 0.5, wander: 0.14, stones: 0.5, size: [2.5, 8], opacity: 0.6, glowOpacity: 0.68 },
    dust: {
      wait: 0.03, life: 1.2, slow: 2.4, wind: [0, -8],
      puffs: { count: 14, spread: 20, size: [16, 38], speed: [30, 110], opacity: 0.3, grow: 0.9, color: '#7d625c' },
      motes: { count: 22, spread: 26, size: [1, 2.6], speed: [60, 240], opacity: 0.9, color: '#c2313c' },
    },
  },
  spikes: { count: 13, long: [70, 150], wide: [11, 20], rise: 0.07, hold: 0.16, fall: 0.3, ink: '#120305', color: '#5a0a14', light: '#b8303c' },
};

export const WOUND_ART = { long: 1.35, wide: 5.2, turn: -0.75, cross: 0.5, ink: '#120305', color: '#7d101c', light: '#c2313c', beat: 5.4, fade: 1.6 };
