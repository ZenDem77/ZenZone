export const YORI_STAR = {
  gather: {
    beats: { leap: 0.45, call: 0.5, locks: [1.3, 1.55, 1.75, 1.9], turn: 2.1, grow: 2.5, pass: 3.2, full: 4.1, draw: 4.6, still: 4.8, throw: 4.9, end: 5 },
    spot: { away: 470, least: 420, step: 0.2 },
    hop: 70,
  },
  answer: { beats: { hold: 0.35, push: 0.55, struck: 0.9, end: 1.8 }, slide: 34, shrink: 430 },
  cut: { beats: { line: 0.12, open: 0.34, apart: 0.55, end: 1.4 }, speed: 2100, thrown: 250, margin: 60, hop: 95, turns: 1 },
  size: { orbit: 92, first: 96, full: 1240, drawn: 1020, flying: 650 },
  height: { first: 128, full: 560, drawn: 620 },
  squash: { first: 0.5, full: 0.37, drawn: 0.46 },
  spin: { slow: 1.3, grow: 6.5, full: 4.6, flying: 11 },
  camera: {
    close: 1.3, closest: 1.5, sides: 90, above: 30, below: 210,
    contact: 0.56, home: 0.7, hold: 0.66, struck: 0.95, kneel: 1.05,
    push: { magnitude: 3, duration: 0.12, decay: true },
    kick: { distance: 26, returnTime: 0.24 },
  },
  shadow: { opacity: 0.5, ahead: 0.42, color: '#07050a' },
  night: { color: '#0a0710', gather: 0.34, full: 0.3, cut: 0.72 },
  light: { behind: '#c0402f', core: '#fff1e2', opacity: 0.5 },
  outline: { color: '#fff3e6', width: 1.5, from: 0.9, to: 0.6, room: 130 },
  sand: { seed: 5127, count: 60, reach: [190, 900], long: [0.16, 0.5], width: [3, 9], speed: 0.62, turn: 1.5, color: '#b98a78', opacity: 0.5, gust: { rings: 3, every: 0.42, time: 1.1, reach: 1180, width: 26, opacity: 0.3 } },
  wall: { count: 22, size: [16, 46], ahead: 26, opacity: 0.42, color: '#a77c6d' },
  wisps: { count: 9, seed: 911, reach: [1.03, 1.3], long: [0.5, 1.3], width: [0.006, 0.022], opacity: 0.38 },
  trail: { span: 1.3, parts: 4, steps: 10, opacity: 0.75, thick: 0.3 },
  lock: { time: 0.14, from: 1.5, sparks: { count: 12, duration: 0.35, speed: 360, size: 6 } },
  outlines: { iron: '#17151c', face: '#3b3842', shine: '#8d8896', channel: '#c32c3f', channelHot: '#ff8a74' },
  blade: { base: 0.08, line: 0.011, thick: 0.05, belly: 1.22 },
  hub: { radius: 0.17, ring: 0.125, core: 0.06, teeth: 8 },
  hud: { out: 0.18, back: 0.1 },
  bars: { height: 46, time: 0.35 },
  keep: 0.12,
  sweeps: [[2.95, -1, 0.5], [3.24, 1, 0.65], [3.47, -1, 0.8], [3.72, 1, 0.95], [3.9, -1, 1], [4.16, 1, 1], [4.37, -1, 0.85]],
  ring: 46,
  name: { size: 40, line: 8, bottom: 96, color: '#fff3e6' },
  rest: { sparks: { count: 34, duration: 0.6, speed: 900, size: 10 }, ring: { startRadius: 60, endRadius: 520, duration: 0.5, lineWidth: 16 } },
};

export const YORI_STAR_REMAINS = { time: 0.55, reach: [250, 430], rise: 260, size: 84, spin: 15, fade: 0.5, most: 14, turns: [-2.5, -0.75, 0.85, 2.35] };

export const YORI_STAR_HOME = { first: 0.1, every: 0.17, fly: 0.34, burst: 190, size: 62, spin: 20 };
