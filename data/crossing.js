const NOTE = { D2: 73.42, A2: 110, D3: 146.83, A3: 220, D4: 293.66, Fs4: 369.99, A4: 440, B4: 493.88, D5: 587.33, E5: 659.25, Fs5: 739.99, A5: 880, D6: 1174.66 };
const BELL = { kind: 'bell', ratio: 3.5, index: 1.1, attack: 0.004, decay: 1.8, peak: 0.08 };

export const CROSSING = {
  duration: 8,
  fadeIn: 0.45,
  fadeOut: { start: 7.55, duration: 0.45 },
  arrivalFade: 0.6,
  fill: '#05030f',
  voidShade: { top: '#0b0722', middle: '#241352', bottom: '#0b0722' },
  leave: { start: 0.25, duration: 2.5, rise: -330, least: 16, fade: 0.5 },
  arrive: { start: 3.9, duration: 1.6, from: 640, least: 14 },
  rim: { width: 7, blur: 26, points: 48, amount: 0.012, rate: 4 },
  stars: { seed: 4471, count: 130, least: 0.6, most: 2.2, speed: [30, 900], color: '#efe6ff' },
  streaks: { seed: 8123, count: 46, speed: [1100, 2300], length: [60, 240], width: [1, 3.4], from: 0.7, full: 1.8, until: 5.2 },
  hoops: { times: [1.3, 1.95, 2.55, 3.1, 3.6], duration: 1.15, width: 330, height: 74, line: 6, runes: 12, rune: 7 },
  shake: [{ at: 0.3, magnitude: 7, duration: 0.5 }, { at: 5.55, magnitude: 11, duration: 0.4 }],
  fall: { aim: -0.95, scale: 2.3, landScale: 1.75, y: 330, sway: 34, swayRate: 1.7, turn: 0.5, turnRate: 2.1, trail: 5, trailGap: 26 },
  land: { at: 5.55, drop: 0.45, ground: 548, squash: 0.28, settle: 0.32, ring: { reach: 420, height: 0.2, duration: 0.7, width: 7 }, dust: { seed: 61, count: 26, reach: 330, rise: 70, size: [4, 13], duration: 0.9 }, flash: { opacity: 0.4, duration: 0.3 } },
  title: { start: 5.85, fadeIn: 0.35, y: 130, size: 64, rise: 22, outline: '#140d26', outlineWidth: 9, color: '#ffffff', step: { y: 196, size: 27, color: '#ffe9b8' } },
  chain: { y: 272, gap: 128, radius: 23, start: 6.05, travel: 0.55, line: { width: 4, color: '#ffffff', opacity: 0.45 }, dim: 0.42, pop: 0.3, glow: 58 },
};

export const VISTA_BLEED = 400;

export const VISTAS = {
  meadow: {
    seed: 2201,
    glow: '#8ff0d8',
    sky: ['#4fa7c4', '#a9e2d2', '#f3f4cf'],
    orb: { x: 0.72, y: 0.2, radius: 52, color: '#fff7d2', glow: '#fff2b0' },
    clouds: { count: 6, color: '#ffffff', opacity: 0.55, y: [0.1, 0.34], drift: 9 },
    ridges: [
      { y: 0.56, rise: 70, wave: 210, phase: 0.4, color: '#7fbf9f' },
      { y: 0.66, rise: 44, wave: 150, phase: 2.1, color: '#5fa67c' },
      { y: 0.77, rise: 26, wave: 260, phase: 4, color: '#4a8f62' },
    ],
    trees: { kind: 'round', count: 15, size: [34, 62], colors: ['#3f8a5a', '#58a566', '#2f7550'], trunk: '#5b4030' },
    ground: { y: 0.8, color: '#5fb274', edge: '#8ed68c', flecks: ['#ffffff', '#ffd6ea', '#ffe58a'] },
    drift: { kind: 'petal', count: 26, colors: ['#ffffff', '#ffd9ec'], fall: 26, wind: 22, size: [3, 6] },
  },
  amberfall: {
    seed: 3307,
    glow: '#ffcf9f',
    sky: ['#4b2b52', '#d5734f', '#ffd08a'],
    orb: { x: 0.3, y: 0.42, radius: 74, color: '#fff0c4', glow: '#ffb765' },
    clouds: { count: 7, color: '#ffb58a', opacity: 0.4, y: [0.08, 0.36], drift: 7 },
    ridges: [
      { y: 0.5, rise: 120, wave: 170, phase: 1.2, color: '#8a4a5c' },
      { y: 0.63, rise: 66, wave: 190, phase: 3.3, color: '#73393f' },
      { y: 0.77, rise: 28, wave: 240, phase: 0.6, color: '#5e2f2c' },
    ],
    falls: [{ x: 0.76, top: 0.45, bottom: 0.79, width: 74 }, { x: 0.84, top: 0.53, bottom: 0.79, width: 34 }],
    trees: { kind: 'maple', count: 19, size: [40, 80], colors: ['#d8542f', '#ef8a34', '#f4b545', '#b83a2c'], trunk: '#3d2420' },
    ground: { y: 0.8, color: '#a8602f', edge: '#f0a04b', flecks: ['#ffd27a', '#e4572e', '#f7a13d'] },
    drift: { kind: 'leaf', count: 54, colors: ['#ffb347', '#e4572e', '#ffd27a'], fall: 58, wind: 46, size: [5, 10] },
  },
  moonreach: {
    seed: 4409,
    glow: '#a99bff',
    sky: ['#090b2b', '#2c2a72', '#7f73c9'],
    orb: { x: 0.68, y: 0.24, radius: 104, color: '#f1f0ff', glow: '#b9b2ff', craters: true },
    stars: 90,
    clouds: { count: 5, color: '#8f88d8', opacity: 0.28, y: [0.2, 0.44], drift: 12 },
    ridges: [
      { y: 0.5, rise: 170, wave: 120, phase: 2.6, color: '#3a3a86', snow: '#e6ecff', sharp: true },
      { y: 0.64, rise: 90, wave: 150, phase: 0.2, color: '#2b2a66', snow: '#c9d3ff', sharp: true },
      { y: 0.77, rise: 34, wave: 230, phase: 5, color: '#1f1d4c' },
    ],
    trees: { kind: 'pine', count: 21, size: [44, 88], colors: ['#1d2c58', '#26386b', '#182348'], trunk: '#15132f' },
    ground: { y: 0.8, color: '#c5cdf2', edge: '#ffffff', flecks: ['#ffffff', '#9fa9e6', '#b7a4ff'] },
    drift: { kind: 'snow', count: 90, colors: ['#ffffff', '#dfe6ff'], fall: 66, wind: 34, size: [2, 5] },
  },
};

export const ARRIVAL_TEXT = {
  crystal: { standard: 'You gained a Hexa Crystal. Spend it on your Class page.', simple: 'You got a Hexa Crystal! Use it on your Class page.' },
  materials: { standard: 'Your old materials are worth only {oldWorth%} here.', simple: 'Your old materials are worth very little here.' },
  2: { standard: 'Each fall now costs {challengerLoss} level, but never takes you below your last checkpoint.', simple: 'If you fall now, you lose {challengerLoss} level.' },
  3: { standard: 'Each fall costs {apexLoss} level here, and Legends start at level {apexLegendLevel}. Leave them for later.', simple: 'Legends are very strong here. Leave them for later.' },
};

export const WORLD_TEXT = {
  count: { standard: 'World {number} of {total}', simple: 'World {number} of {total}' },
  between: { standard: 'Between worlds', simple: 'Between worlds' },
  pulled: { standard: 'There is another world behind this one', simple: 'There is another world!' },
};

export const CROSSING_SOUNDS = {
  tripLeave: { priority: true, reverb: 0.8, noises: [{ filter: 'bandpass', from: 2600, to: 240, q: 0.8, attack: 0.05, decay: 1.9, peak: 0.24 }], tones: [{ from: 196, to: 41, attack: 0.08, decay: 2.1, peak: 0.24 }], runs: [{ notes: [NOTE.D6, NOTE.A5, NOTE.Fs5, NOTE.D5, NOTE.A4, NOTE.D4], gap: 0.19, start: 0.1, voice: { ...BELL, decay: 1 }, lastDecay: 1.8 }] },
  tripVoid: { priority: true, reverb: 0.9, tones: [{ from: 41, to: 82, attack: 1.8, decay: 2, peak: 0.24 }, { type: 'triangle', from: NOTE.D3, to: NOTE.A3, attack: 2, decay: 1.6, peak: 0.07, wobble: { rate: 5, depth: 6 } }], noises: [{ filter: 'bandpass', from: 200, to: 2200, q: 0.7, attack: 2.4, decay: 1, peak: 0.16 }] },
  tripHoop: { gap: 0.05, priority: true, reverb: 0.6, noises: [{ filter: 'bandpass', from: 500, to: 3000, q: 1.2, attack: 0.16, decay: 0.3, peak: 0.16 }], bells: [{ ...BELL, from: NOTE.A4, decay: 1, peak: 0.05 }] },
  tripLandValley: { priority: true, reverb: 0.7, tones: [{ from: 62, to: 44, attack: 0.05, decay: 1.2, peak: 0.26 }], noises: [{ filter: 'bandpass', from: 1500, to: 360, q: 0.6, attack: 0.03, decay: 0.7, peak: 0.2 }] },
  tripLandHighland: { priority: true, reverb: 0.9, tones: [{ from: 55, to: 37, attack: 0.05, decay: 1.6, peak: 0.28 }], noises: [{ filter: 'highpass', from: 2800, to: 900, attack: 0.03, decay: 0.8, peak: 0.12 }] },
  tripValley: { priority: true, reverb: 0.7, runs: [{ notes: [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5, NOTE.E5, NOTE.Fs5], gap: 0.13, voice: { ...BELL, peak: 0.1 }, lastDecay: 2.2 }], tones: [{ type: 'triangle', from: NOTE.D3, attack: 0.3, decay: 2, peak: 0.12 }, { type: 'triangle', from: NOTE.A3, attack: 0.5, decay: 1.8, peak: 0.07 }] },
  tripHighland: { priority: true, reverb: 0.95, runs: [{ notes: [NOTE.B4, NOTE.Fs5, NOTE.A5, NOTE.D6], gap: 0.24, voice: { ...BELL, ratio: 2.76, peak: 0.08 }, lastDecay: 2.6 }], tones: [{ from: NOTE.D2, attack: 0.4, decay: 2.2, peak: 0.24 }, { type: 'triangle', from: NOTE.A2, attack: 0.6, decay: 2, peak: 0.1 }] },
  tripStep: { priority: true, reverb: 0.6, bells: [{ ...BELL, from: NOTE.D6, decay: 1.4, peak: 0.1 }, { ...BELL, from: NOTE.A5, start: 0.05, decay: 1.1, peak: 0.06 }] },
};

export const TRIP_SOUNDS = {
  amberfall: { land: 'tripLandValley', theme: 'tripValley' },
  moonreach: { land: 'tripLandHighland', theme: 'tripHighland' },
};
