const NIGHT = {
  kind: 'moonless',
  colors: { hot: [0.94, 0.91, 1], glow: [0.47, 0.37, 1], deep: [0.1, 0.07, 0.31], high: [0.0035, 0.0032, 0.013], low: [0.026, 0.021, 0.07], stone: [0.17, 0.165, 0.235], dust: [0.42, 0.4, 0.56], smoke: [0.2, 0.18, 0.33] },
  cloudHigh: 40,
  flash: {
    poses: [
      { hand: [1.12, 0.98, -0.6], along: [0.9, 0.1, 0.42], facing: [0.1, 1, 0.1] },
      { hand: [0.86, 1.46, -0.74], along: [0.5, 0.85, 0.15], facing: [0.9, -0.4, 0.1] },
      { hand: [0.95, 0.66, -0.98], along: [0.72, -0.2, -0.66], facing: [0.1, 1, 0] },
    ],
  },
  wave: { from: 2.912, life: 0.44, reach: 27, power: 1.15 },
};

const BODY = { turn: [0.02, 0.36], yaw: [[0, 2.55], [1.1, 2.72]], hand: [[0, [0.8, 0.9, -0.9]]], along: [[0, [-0.9, 0.3, 0.2]]], facing: [[0, [0, 0, 1]]], free: [[0.3, [-0.9, 0.98, -0.86]]] };
const SHEATHED = { worn: { at: [-0.5, 1.02, -0.98], along: [-0.86, -0.13, 0.5], facing: [0.42, 0.24, 0.87] }, free: [-0.7, 1, -1.02], home: 0.02 };
const SLOW = {
  veil: 2.1, tint: [0.9, 0.86, 1.14], bright: [[0, 1], [1, 1.15], [1.7, 0.92], [2.1, 0.8]], blur: [30, 7],
  temper: { steps: 60, waves: 5.5, high: 0.017, at: 0.03, off: 0.034, wide: 0.0055, color: [0.55, 0.52, 0.78], shine: 1.8 },
  stones: { count: 0, reach: [4, 12], size: [0.015, 0.06], high: [0.2, 2], from: [0.2, 0.9], rise: 1.8, life: 0.3, out: [20, 54], spin: 0.5 },
};

export const FLICKER_VIEW = {
  topFov: 34,
  fade: { in: [0.02, 0.07], before: 0.05 },
  dive: [0.03, 0.36],
  plain: [0.05, 0.24],
  rise: { from: 0.01, before: 0.035 },
  settle: 0.12,
  least: 0.4,
  lane: { azimuth: 35, sweep: 7, high: 6, look: 1.62, fov: 44, room: 3.3, least: 10, push: 0.1, roll: 2.4, ground: 0.62 },
  page: { moon: { x: 0.5, y: 0.47 }, horizon: 0.24, wash: 0.34, boil: 0.0667, hold: 0.033, width: 1.75, long: 0.62, steep: 1.75, high: 2.05, lane: 0.8 },
};

export const flickerScript = ({ slow, cut, last, silence, click }) => {
  const middle = (slow + cut) / 2;
  return {
    ...NIGHT,
    shots: [{
      start: 0, turned: true, moon: [0.52, 0.2, 1],
      at: [[slow - 0.06, [-2.9, 1.5, -4.3], 'rest'], [cut, [-2.95, 0.82, -0.25]]],
      look: [[slow - 0.06, [0.35, 1.3, 2.4], 'rest'], [cut, [-0.3, 0.98, 1.02]]],
      fov: [[slow - 0.06, 46, 'rest'], [cut, 40]],
      roll: [[slow - 0.1, 0], [slow, -3], [cut, -6]],
    }],
    hidden: [cut, cut],
    hero: {
      ...BODY,
      twist: [[0.08, 0], [slow - 0.05, 0.5], [cut, 0.74]],
      high: [[0, 0]],
      lean: [[0.06, 0], [slow - 0.05, -0.2], [cut, -0.3], [cut + 0.001, -0.1], [silence, 0]],
      roll: [[0.06, 0], [slow, 0.05], [cut, 0.08], [cut + 0.001, 0]],
      squat: [[0.1, 1], [slow - 0.02, 0.93], [cut, 0.9], [cut + 0.001, 0.95], [silence, 1]],
      wind: [[0, 0.6], [0.2, 1.4], [slow, 0.25], [cut, 0.5], [cut + 0.001, 2.4], [silence, 0.7], [click, 0.1]],
      grab: [[0.06, 0], [slow - 0.08, 1]],
      out: [[slow - 0.05, 0], [slow, 0.03, 'out'], [slow + 0.04, 0.05, 'line'], [cut - 0.03, 0.5, 'line'], [cut, 0.62]],
    },
    still: { ...SHEATHED, out: [[last, 0.5], [last + 0.06, 0.46], [silence, 0.26, 'smooth'], [click - 0.03, 0.03, 'in'], [click, 0]] },
    copies: { life: 0.13, slide: 3.4, squat: 0.88, lean: -0.34, last: 5.2, shown: 0.07 },
    light: {
      key: { toward: [[0, [-0.34, 0.5, -0.7]]], color: [[0.05, [2.3, 2.1, 2.4]], [slow - 0.08, [1.15, 1.08, 1.75]], [slow + 0.1, [0.82, 0.76, 1.4]], [cut, [0.7, 0.64, 1.25]], [cut + 0.001, [1, 0.95, 1.5]], [click, [2.1, 2, 2.3]]] },
      ambient: [[0.05, [0.5, 0.5, 0.58]], [slow, [0.12, 0.11, 0.23]], [cut, [0.09, 0.08, 0.18]], [cut + 0.001, [0.2, 0.19, 0.32]], [click, [0.45, 0.45, 0.55]]],
      bounce: [[0.05, [0.22, 0.17, 0.16]], [slow, [0.05, 0.045, 0.1]], [cut + 0.001, [0.1, 0.09, 0.15]], [click, [0.2, 0.18, 0.19]]],
      face: [[0.05, [0.22, 0.2, 0.26]], [slow, [0.36, 0.33, 0.56]], [cut, [0.42, 0.38, 0.66]], [click, [0.3, 0.28, 0.4]]],
      rim: [1.5, 1.3, 2.9],
      haze: { color: [0.034, 0.028, 0.082], rate: 0.012 },
    },
    lens: {
      exposure: [[0.05, 1.05], [slow, 1.3], [cut - 0.04, 1.42], [cut, 1.7, 'in'], [cut + 0.001, 1.2], [click, 1.08]],
      rush: [[0.03, 0], [0.16, 0.2, 'out'], [slow, 0], [cut - 0.07, 0], [cut, 0.16, 'in'], [cut + 0.001, 0]],
      split: [[slow, 0.012], [cut - 0.08, 0.014], [cut, 0.05]],
      focus: [[slow - 0.12, [5, 0, 0]], [slow + 0.05, [3.3, 10, 5]], [middle, [2.9, 16, 7]], [cut, [2.5, 20, 8]]],
      hush: 0.7, tint: [0.92, 0.88, 1.16],
    },
    shake: [[0, 0], [slow, 0.012], [cut - 0.06, 0.02], [cut, 0.09], [cut + 0.001, 0]],
    open: { stars: [[0.12, 0.05], [slow, 1], [cut, 1.15], [click, 0.5]] },
    mist: { thick: [[0.1, 0], [slow, 0.6], [cut, 0.75], [click, 0]], reach: [[0, 0]], power: [[0, 0]], bound: [30, 9] },
    moon: {
      face: [-0.5, 0.6, -1], size: 3.1, high: 0.6,
      gloom: [[0.05, 1], [slow, 0.6], [cut, 0.5], [click, 1]],
      phase: [[0.06, 0], [slow - 0.02, 2.95, 'line'], [cut, 3.06]],
      ring: [[slow - 0.16, 0], [slow, 1], [cut, 1]],
      bright: [[0.05, 0.9], [slow, 1.05], [cut, 1.5]],
    },
    lamp: {
      color: [0.72, 0.62, 1],
      crowd: [[0.2, 0], [slow, 9], [cut, 12], [cut + 0.001, 6], [click, 0]],
      blade: [[slow - 0.06, 0], [slow, 7, 'out'], [slow + 0.12, 2.4], [cut - 0.1, 3.4], [cut, 14, 'in'], [cut + 0.001, 0], [last, 5], [click, 0]],
      high: 3.8, ahead: 3.4,
    },
    glint: { life: 0.16, size: 1.5, color: [3.6, 3.4, 4.8] },
    burstOut: { from: cut - 0.09, size: 2.6, color: [4.6, 4.4, 6] },
    motes: { count: 70, reach: 7, high: 3.4, size: 0.013, rise: 0.12, color: [1, 0.9, 1.9] },
    slide: { wide: 0.055, color: [5.2, 4.9, 7], runs: 2.4, long: 0.1, star: 0.42 },
    threads: { count: 26, side: [0.9, 5], high: [0.15, 3.4], ahead: [-2.5, 13], long: [0.7, 3], wide: 0.009, color: [0.85, 0.78, 1.7], flow: 26 },
    line: { wide: 0.012, color: [2.1, 1.9, 3.3], lane: 1.7, gleam: { wide: 0.03, color: [4, 3.8, 5.4] } },
    kick: { from: 0.12, life: 0.7, reach: 2.6, high: 0.5, size: 0.55, strength: 0.42, shell: 0.45, fade: 1 },
    settleDust: { from: last, life: 0.34, reach: 3.4, high: 0.5, size: 0.8, strength: 0.5, shell: 0.5, fade: 0.9 },
    seam: { calm: 0.7, hot: 2.6 },
    gust: [[0.05, 0.4], [0.2, 1.1], [slow, 0.06], [cut, 0.1], [cut + 0.001, 1.6], [silence, 0.3], [click, 0.2]],
    ruin: { bowls: [], cuts: [], melt: [[0, 0]], fling: [0, 0, 0, 0], soil: [0.2, 0.19, 0.25], chunks: [], fall: { drag: 6, pull: 20 }, passing: { count: 0, late: 0, size: [0, 0] }, surge: { count: 0 }, jolts: [] },
    slow: { ...SLOW, snap: click, rate: [[0, 1], [0.001, 1]] },
    ink: [],
  };
};

export const FLICKER_LENS = {
  exposure: 2.4, cut: 0.8, side: [0.3, 0.7, -0.5],
  lens: {
    uPaper: '#ffffff', uLight: '#f1ecff', uDark: '#130e26', uSoft: '#5a45b8', uFaint: '#c9bdf0', uStroke: '#130e26', uOutline: '#d9cffa', uHalo: '#ffffff', uMark: '#130e26', uHot: '#5a45b8',
    uFocus: [0.5, 0.5], uBurst: [20, 9, 0, 0], uFine: [60, 9, 0, 0], uFront: [15, 9, 0, 0], uDots: [0, 0, 0.26, 0], uShape: [0.4, 0, 0], uLine: 0.0027, uDetail: 1, uPrint: [0.003, -0.002],
  },
};
