export const KATANA_STATS = { attackSpeed: 0.5, moveSpeed: 215 };

export const KATANA_ATTACK = {
  others: 0.45,
  restart: 1.2,
  buffer: 0.35,
  againstAim: -0.25,
  step: { distance: 18, duration: 0.09, start: 0.02 },
  cuts: [
    { move: 'cut1', hit: 0.07, multiplier: 0.65, reach: 130, arcDegrees: 140, mark: -0.55, sound: 'katanaCut', stop: 0.025 },
    { move: 'cut2', hit: 0.07, multiplier: 0.65, reach: 130, arcDegrees: 140, mark: 0.2, sound: 'katanaCutBack', stop: 0.025 },
    { move: 'cut3', hit: 0.07, multiplier: 0.65, reach: 130, arcDegrees: 140, mark: 0.95, sound: 'katanaCutFall', stop: 0.03 },
    { move: 'cut4', hit: 0.1, multiplier: 1, reach: 150, arcDegrees: 360, mark: 0, sound: 'katanaTurn', stop: 0.06, last: true, shake: { magnitude: 3.5, duration: 0.14, decay: true } },
  ],
  lunge: {
    window: 1,
    distance: 200,
    lane: 34,
    gap: 8,
    move: 'lunge',
    travel: 0.1,
    hit: 0.12,
    multiplier: 1,
    reach: 130,
    arcDegrees: 140,
    mark: 0.1,
    invincibility: 0.12,
    sound: 'katanaLunge',
    stop: 0.05,
    recovery: 0.4,
    ghosts: { count: 4, life: 0.26, opacity: 0.34 },
    shake: { magnitude: 3, duration: 0.12, decay: true },
  },
};

export const KATANA_HEAVY = {
  color: '#cfc4ff',
  cooldown: 0,
  moveShare: 0.3,
  chargeTime: 0.66,
  maxMultiplier: 4.5,
  phases: [
    { time: 0.3, multiplier: 0.6, reach: 150, arcDegrees: 120, attackType: 'normal', recovery: 0.35, stop: 0, sound: 'moonDrawNone', push: { sound: 'moonPush' } },
    { time: 0.3, multiplier: 1.85, reach: 180, arcDegrees: 180, attackType: 'heavy', recovery: 0.35, stop: 0.05, sound: 'moonDrawCrescent', push: { sound: 'moonPush1', gain: 2 }, shake: { magnitude: 5, duration: 0.15, decay: true }, zoom: { peak: 1.025, inTime: 0.04, outTime: 0.22 } },
    { time: 0.48, multiplier: 2.75, reach: 250, arcDegrees: 200, attackType: 'heavy', recovery: 0.4, stop: 0.08, sound: 'moonDrawHalf', push: { sound: 'moonPush2', gain: 2 }, shake: { magnitude: 9, duration: 0.17, decay: true }, zoom: { peak: 1.045, inTime: 0.04, outTime: 0.28 } },
    { time: 0.66, multiplier: 4.5, reach: 340, arcDegrees: 240, attackType: 'heavy', recovery: 0.5, stop: 0.12, sound: 'moonDrawFull', push: { sound: 'moonPush3', gain: 2 }, shake: { magnitude: 14, duration: 0.19, decay: true }, zoom: { peak: 1.075, inTime: 0.05, outTime: 0.36 }, always: true },
  ],
  hum: { name: 'moonCharge', first: 0.3, levels: [0.4, 0.55, 0.78, 1], hush: { first: 0.15, levels: [0.2, 0.4, 0.65, 0.88] } },
  push: { distance: 34, duration: 0.2, easePower: 3 },
  kick: { distance: 5, inTime: 0.03, outTime: 0.16 },
  shade: { most: 0.3, light: 210, glow: 0.34, rate: 7 },
  preview: { line: 2, opacity: 0.55, tick: 11, dash: [2, 9], rate: 16 },
};

export const KATANA_PARRY = {
  perfect: 0.15,
  multiplier: 0.5,
  invincibility: 0.4,
  stun: { normal: 0.6, perfect: 1 },
  pass: { most: 190, behind: 16, turns: [0, 32, -32, 62, -62, 95, -95], duration: { normal: 0.1, perfect: 0.05 }, easePower: 2 },
  step: { distance: 60, duration: 0.1, easePower: 2 },
  stop: { normal: 0.12, perfect: 0.2 },
  slow: { duration: 0.28, factor: 0.4 },
  zoom: { normal: { peak: 1.05, inTime: 0.05, outTime: 0.25 }, perfect: { peak: 1.13, inTime: 0.05, outTime: 0.5 } },
  shake: { normal: { magnitude: 6, duration: 0.15, decay: true }, perfect: { magnitude: 9, duration: 0.17, decay: true } },
  still: { opacity: 0.92, shade: 0.5, enter: 0.05, hold: 0.24, leave: 0.4, moon: { radius: 128, grow: 22, opacity: 0.62, line: 2.2, craters: [[-0.34, -0.3, 0.2], [0.3, 0.26, 0.28], [-0.2, 0.42, 0.13], [0.42, -0.38, 0.11], [0.02, -0.02, 0.09]] } },
  sparks: { normal: { count: 9, duration: 0.24, speed: 420, size: 4.5, fanDegrees: 120 }, perfect: { count: 15, duration: 0.32, speed: 560, size: 5, fanDegrees: 150 } },
  ring: { startRadius: 10, endRadius: 62, duration: 0.22, lineWidth: 3 },
  text: { lift: { normal: 32, perfect: 42 }, normal: 'Parry!', perfect: 'Perfect parry!', size: 27, color: '#ffffff', glow: '#b9a8ff', duration: 1, moon: 9, half: { normal: 34, perfect: 152 }, place: { clear: 40, near: 190, edge: 70 } },
  perfectColor: '#efeaff',
};

export const KATANA_GUARD = { line: 2, offset: 7, opacity: 0.75, shine: 0.5 };
