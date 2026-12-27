export const SCYTHE_STATS = { attackSpeed: 0.42, moveSpeed: 200 };

const shake = (magnitude, duration = 0.14) => ({ magnitude, duration, decay: true });
const swing = (settings) => ({ hit: 0.1, reach: 150, arcDegrees: 160, stop: 0.03, ...settings });

export const SCYTHE_ATTACK = {
  others: 0.4,
  restart: 1.2,
  grace: 1.5,
  tired: { share: 0.6, lasts: 3 },
  buffer: 0.4,
  againstAim: -0.25,
  step: { least: 12, most: 40, keep: 0.62, duration: 0.1, start: 0.02 },
  cuts: [
    swing({ move: 'swing1', multiplier: 0.5, mark: -0.5, sound: 'scytheSwing', wild: { move: 'wildSwing1', reach: 210 } }),
    swing({ move: 'swing2', multiplier: 0.5, mark: 0.5, sound: 'scytheBack', wild: { move: 'wildSwing2', reach: 210 } }),
    swing({ move: 'swing3', hit: 0.13, multiplier: 1, reach: 160, arcDegrees: 360, mark: 0, sound: 'scytheTurn', stop: 0.06, bleeds: true, shake: shake(4), wild: { move: 'wildSwing3', reach: 240 } }),
  ],
};

export const SCYTHE_HEAVY = {
  color: '#b8a7a4',
  cooldown: 0,
  moveShare: 0.45,
  chargeTime: 0.85,
  hits: 9,
  maxMultiplier: 3.4,
  others: 0.35,
  heal: 0.03,
  reachTarget: 340,
  aimDistance: 170,
  recovery: 0.32,
  phases: [
    { time: 0.35, multiplier: 0.6, reach: 150, arcDegrees: 160, attackType: 'normal', push: { sound: 'drinkPullEmpty' } },
    { time: 0.35, multiplier: 0.8, hits: 3, gone: 0.2, area: 100, wildArea: 140, name: 'Sip', push: { sound: 'drinkPullSip', shake: shake(1.6, 0.1) }, sound: 'drinkVanishSip', end: 'drinkEndSip', stop: 0.04, shake: shake(5, 0.15), zoom: { peak: 1.02, inTime: 0.04, outTime: 0.22 } },
    { time: 0.6, multiplier: 1.5, hits: 6, gone: 0.34, area: 170, wildArea: 240, name: 'Gulp', push: { sound: 'drinkPullHalf', shake: shake(2.8, 0.13) }, sound: 'drinkVanish', end: 'drinkEnd', stop: 0.07, shake: shake(9, 0.18), zoom: { peak: 1.04, inTime: 0.04, outTime: 0.26 } },
    { time: 0.85, multiplier: 3.4, hits: 9, gone: 0.5, area: 270, wildArea: 370, name: 'DRAIN!', eye: { freeze: 0.22, sound: 'drinkEye', zoom: { peak: 2.7, inTime: 0.2, hold: 0.03, outTime: 0.17 } }, push: { sound: 'drinkPullFull', shake: shake(4.6, 0.18) }, sound: 'drinkVanishFull', end: 'drinkEndFull', stop: 0.11, shake: shake(14, 0.22), zoom: { peak: 1.07, inTime: 0.05, outTime: 0.34 } },
  ],
  cut: { stop: 0.02, shake: shake(3.2, 0.07), kick: { distance: 4, returnTime: 0.09 }, pitch: 0.055 },
  hum: { name: 'drinkCharge', first: 0.35, levels: [0.4, 0.5, 0.75, 1], hush: { first: 0.1, levels: [0.15, 0.2, 0.4, 0.65] } },
  land: { behind: 18, most: 420, turns: [0, 28, -28, 56, -56, 90, -90, 130, -130, 180] },
  preview: { line: [1.6, 2.2, 3, 4], opacity: [0.5, 0.65, 0.8, 0.95], ticks: [0, 4, 6, 9], dash: [3, 8], rate: 22, first: 26, creep: 0.22, pop: 0.09, spin: 0.16 },
  shade: { most: 0.38, light: 230, rate: 8, color: '#120305', jolt: 0.2, idle: 0.45 },
  streams: { count: [6, 9, 14, 21], wide: [0.6, 0.8, 1.05, 1.35], far: [48, 58, 76, 100] },
  gaze: { rate: 20, dark: 0.8, inner: 24, outer: 250, long: 46, thin: 1.5, halo: 20, color: '#fff4e6', trail: '#c2313c' },
};

export const SCYTHE_HOOK = {
  perfect: 0.15,
  multiplier: 0.5,
  invincibility: 0.4,
  stun: { normal: 0.6, perfect: 1 },
  swing: { duration: 0.24, turn: 165, gap: 14 },
  around: { behind: 18, most: 200, turns: [0, 32, -32, 62, -62, 95, -95], duration: 0.14, easePower: 2.2 },
  stop: { normal: 0.1, perfect: 0.16 },
  slow: { duration: 0.24, factor: 0.45 },
  zoom: { normal: { peak: 1.05, inTime: 0.05, outTime: 0.25 }, perfect: { peak: 1.1, inTime: 0.05, outTime: 0.42 } },
  shake: { normal: shake(6), perfect: shake(9, 0.17) },
  sparks: { count: 11, duration: 0.28, speed: 460, size: 4.5, fanDegrees: 130 },
  ring: { startRadius: 10, endRadius: 58, duration: 0.22, lineWidth: 3 },
  text: { normal: 'Hooked!', perfect: 'Perfect hook!' },
};

export const TARGET_LOCK = {
  leave: 420,
  take: 340,
  fighting: 90,
  point: 26,
  pointFor: 0.12,
  marker: { gap: 9, arm: 11, line: 3.4, ink: '#1b1416', color: '#efe6d8', turn: 0.35, pop: 0.18, grow: 22, opacity: 0.9, full: { gap: 3, arm: 15, line: 5.4, rate: 16, kick: 20, beat: 1.05, swell: 5, drip: { rate: 0.75, long: 26, size: 3.6, ink: '#140305', color: '#7d101c' } } },
};
