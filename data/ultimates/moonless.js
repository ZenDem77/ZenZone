const CUTS = [2.12, 2.31, 2.47, 2.61, 2.73, 2.835, 2.925, 3];
const DRAW = 1.195;
const PUSH = 1.42;
const DARK = 2.095;
const STILL = 3.095;
const CLICK = 5;
const LAND = 5.48;
const RISE = 6.145;
const GAP = 1e-5;

export const MOONLESS_TIMES = { cuts: CUTS, draw: DRAW, push: PUSH, dark: DARK, still: STILL, click: CLICK, land: LAND, rise: RISE };

export const MOONLESS_SCRIPT = {
  kind: 'moonless',
  beats: { closeUp: 0.34, ink: 5.1, strikes: LAND, land: LAND, end: 8 },
  flat: [[0, 0, 'line'], [0.3, 0.25, 'line'], [DARK, 1.1, 'hold'], [DARK + GAP, 2.05, 'line'], [LAND, 2.9, 'line'], [8, 3.45]],
  view: { fadeIn: [0.04, 0.1], dive: [0.05, 0.84], leave: [7.42, 7.86], plainIn: [0.12, 0.42], plainOut: [7.58, 7.86], fadeOut: [7.87, 7.98], hudAt: 7.42, calmAt: 7.8, titleEnd: DRAW, barsTo: 7.45, fill: 0 },
  rehearsal: { times: [0.95, 2.62, 4.2, 5.6, 6.6], inks: [1, 4] },
  sights: [0.5, 0.8, 1.15, 1.3, 2.05, 2.15, 2.35, 2.5, 2.65, 2.8, 2.95, 3.15, 3.6, 4.2, 5, 5.6, 6.1, 6.2, 6.8, 7.4],
  cues: [
    { at: 0, name: 'solidDive' }, { at: 0.25, name: 'moonlessDark' }, { at: PUSH, name: 'moonPush3' },
    ...CUTS.map((at, index) => ({ at, name: 'moonlessCut', pitch: [1, 0.89, 1.12, 0.94, 1.19, 1, 1.26, 1.33][index], side: [-0.5, 0.55, -0.7, 0.35, -0.3, 0.75, -0.6, 0.5][index] })),
    { at: 3.05, name: 'moonlessSweep' }, { at: 3.36, name: 'moonlessSheathe' }, { at: 4.42, name: 'heartbeat' }, { at: CLICK, name: 'sheathClick' }, { at: 5.17, name: 'moonlessInk' }, { at: 5.7, name: 'ruinRain' },
  ],
  stage: { near: 1.6, empty: 6, share: 0.4, lean: 3.6, seat: 122, room: 7 },
  colors: { hot: [0.94, 0.91, 1], glow: [0.47, 0.37, 1], deep: [0.1, 0.07, 0.31], high: [0.0035, 0.0032, 0.013], low: [0.026, 0.021, 0.07], stone: [0.17, 0.165, 0.235], dust: [0.42, 0.4, 0.56], smoke: [0.2, 0.18, 0.33] },
  cloudHigh: 40,
  scar: { soil: '#3d3a49', glow: '#c9b8ff', wait: 2.3, rim: 0.07, stones: 0.45, size: [2, 6], step: 0.32, slim: 0.55, wander: 0.2, jag: 0.4 },
  haze: {
    seed: 88, wait: 2.3, life: 2.2, slow: 1.1, wind: [16, -7],
    puffs: { count: 34, spread: 24, size: [22, 54], speed: [6, 26], opacity: 0.36, grow: 0.9, color: '#d6cdee' },
    motes: { count: 26, spread: 40, size: [0.7, 1.7], speed: [4, 26], opacity: 0.85, color: '#f3efff' },
  },
  moon: {
    lift: 0.16, face: [-0.55, 0.6, 1],
    gloom: [[0.3, 1], [1.2, 0.9], [2, 0.35], [LAND, 0.35], [6.2, 1], [7.6, 1]],
    phase: [[PUSH, 0], [1.96, 3.1416], [LAND, 3.1416], [LAND + 0.06, 0]],
    ring: [[1.6, 0], [1.95, 1], [2.08, 0.32], [4.7, 0.32], [LAND - 0.001, 0.4], [LAND, 0]],
    bright: [[0.2, 0.9], [1.2, 1.15], [2, 1], [LAND, 1], [LAND + 0.2, 1.6], [7.5, 1.1]],
  },
  shots: [
    { kind: 'opening', start: 0, moon: [-4.8, 9.2], size: 5.8, far: [[0.3, 5, 'smooth'], [1.2, 10.6]], hold: 2.72, side: [[0.3, -1.3], [1.2, -0.9]], high: [[0.3, 1.1], [1.2, 0.72]], look: [[0.3, 1.5], [1.2, 1.45]], roll: [[0.3, 4], [1, 0]], veil: 2.4 },
    { kind: 'guarding', start: DRAW, moon: [58, 18], size: 7.6, at: [[DRAW, [-1.05, 1.12, -3.5], 'rest'], [1.7, [-1.08, 1.17, -2.62], 'line'], [DARK, [-1.06, 1.17, -2.5]]], look: [[DRAW, [0, 1.14, -0.8], 'rest'], [1.7, [-0.26, 1.03, -1.05], 'line'], [DARK, [-0.24, 1.02, -1.05]]], fov: [[DRAW, 33, 'rest'], [1.7, 25, 'line'], [DARK, 24]], roll: [[DRAW, -6, 'rest'], [1.7, -4, 'line'], [DARK, -3.5]], veil: 0.8 },
    { kind: 'chasing', start: DARK, moon: [6, 15], size: 5.2, steps: 300, first: { at: [1.8, 1.5, -5.4], look: [0, 1.1, 1] }, far: 6.4, turn: 34, high: [1, 1.9, 0.8, 1.6], ahead: 0.9, before: 1.7, early: 0.012, eye: { rate: 13, damp: 0.92 }, look: { rate: 25, damp: 0.72 }, fov: [[DARK, 60], [STILL, 54]], roll: [[DARK, -5], [2.4, 4], [2.7, -4], [STILL, 2]], veil: 1.4 },
    { kind: 'circling', start: STILL, moon: [-4, 13], size: 5.2, wide: [[STILL, 1, 'smooth'], [4.7, 0]], turn: [[STILL, 52, 'smooth'], [4.95, -7]], far: [[STILL, 9.4, 'smooth'], [4.9, 3.5]], high: [[STILL, 1.5, 'smooth'], [4.9, 1.5]], look: [[STILL, 1.5]], fov: [[STILL, 42, 'smooth'], [4.9, 31]], roll: [[STILL, -3], [4.9, 0]], veil: 1.6 },
    { kind: 'pulling', start: LAND, moon: [-4, 15], size: 5.2, far: [[LAND, 0, 'out'], [LAND + 0.27, 3.9, 'rest'], [6.2, 4.7]], high: [[LAND, 0, 'out'], [LAND + 0.27, 1.7, 'rest'], [6.2, 2.3]], look: [[LAND, 1.7], [6.2, 2.9]], lead: [[LAND, 0, 'out'], [LAND + 0.3, 0.5], [6.2, 0.66]], fov: [[LAND, 31, 'out'], [LAND + 0.22, 63, 'rest'], [6.2, 58]], roll: [[LAND, 0, 'out'], [LAND + 0.05, 5, 'out'], [LAND + 0.5, 0]], veil: 2 },
    { kind: 'rising', start: RISE, moon: [0, 14], size: 4.6, far: [[RISE, 7.4, 'smooth'], [7.4, 9.4]], high: [[RISE, 0.55, 'smooth'], [7.4, 2.5]], tilt: [[RISE, -13, 'smooth'], [6.95, 10, 'rest'], [7.4, 9]], fov: [[RISE, 52], [7.4, 58]], roll: [[RISE, 0]], veil: 2.4 },
  ],
  guarded: DRAW,
  hidden: [DARK, STILL],
  halo: [[PUSH, 1], [1.94, 0], [LAND + 0.05, 0], [6.3, 1]],
  hero: {
    turn: [0.1, 0.58], home: [7, 7.9],
    high: [[0, 0]],
    lean: [[0.2, 0], [0.55, 0.05], [0.95, -0.2], [2, -0.2], [DARK, -0.23], [STILL, -0.06], [3.5, 0.02], [LAND, 0.02], [LAND + 0.05, 0.1, 'out'], [6, 0]],
    roll: [[0.3, 0], [0.9, -0.03]],
    squat: [[0.2, 1], [0.55, 1.015], [0.98, 0.94], [1.5, 0.945], [2.09, 0.94], [STILL, 0.96], [3.7, 1.012], [4.6, 0.985], [CLICK, 0.98], [6.2, 0.98], [6.9, 1.01], [7.4, 1]],
    wind: [[0.1, 0.7], [0.6, 1.3], [1.2, 0.5], [1.6, 0.05], [DARK, 2.6], [STILL, 2.4, 'out'], [3.8, 0.35], [4.8, 0.04], [LAND, 0.02], [LAND + 0.05, 3.2, 'out'], [6.4, 0.7], [7.4, 0.45]],
    hand: [[0, [0.8, 0.9, -0.9]]], along: [[0, [-0.9, 0.3, 0.2]]], facing: [[0, [0, 0, 1]]], free: [[0.4, [-0.9, 0.98, -0.86]]],
    out: [[PUSH, 0, 'out'], [1.5, 0.15, 'out'], [2.08, 0.27]], grab: [[0.5, 0], [0.95, 1]],
  },
  flash: {
    show: 0.062, slide: 2.6, place: 0.42, squat: 0.9,
    poses: [
      { hand: [1.12, 0.98, -0.6], along: [0.9, 0.1, 0.42], facing: [0.1, 1, 0.1] },
      { hand: [0.86, 1.46, -0.74], along: [0.5, 0.85, 0.15], facing: [0.9, -0.4, 0.1] },
      { hand: [0.95, 0.66, -0.98], along: [0.72, -0.2, -0.66], facing: [0.1, 1, 0] },
    ],
  },
  still: { back: 0.75, guard: [0.05, 1.03, -1.18], worn: { at: [-0.5, 1.02, -0.98], along: [-0.86, -0.13, 0.5], facing: [0.42, 0.24, 0.87] }, free: [-0.7, 1, -1.02], out: [[STILL, 0.56], [3.36, 0.55, 'smooth'], [4.1, 0.26], [4.36, 0.23, 'smooth'], [4.84, 0.05], [CLICK - 0.03, 0.035, 'in'], [CLICK, 0]], rest: [6.9, 7.4] },
  light: {
    key: { toward: [[0, [0, 1, 0]]], color: [[0.1, [2.3, 2.1, 2.4]], [0.6, [2.6, 2.5, 3.3]], [DRAW - GAP, [2.9, 2.8, 3.8]], [DRAW, [0.95, 0.9, 1.4]], [1.5, [0.9, 0.85, 1.35]], [1.94, [0.05, 0.045, 0.11]], [DARK, [0.1, 0.09, 0.2]], [LAND, [0.1, 0.09, 0.2]], [LAND + 0.05, [0.9, 0.85, 1.3], 'out'], [6.3, [3.1, 2.95, 3.9]], [7.5, [2, 1.95, 2.1]]] },
    ambient: [[0.1, [0.5, 0.5, 0.58]], [0.6, [0.14, 0.13, 0.25]], [DRAW - GAP, [0.12, 0.11, 0.22]], [DRAW, [0.06, 0.055, 0.13]], [1.95, [0.014, 0.012, 0.034]], [DARK - GAP, [0.012, 0.01, 0.03]], [DARK, [0.03, 0.027, 0.066]], [LAND, [0.03, 0.027, 0.066]], [6.3, [0.1, 0.095, 0.19]], [7.4, [0.14, 0.13, 0.22]], [7.85, [0.45, 0.45, 0.55]]],
    bounce: [[0.1, [0.22, 0.17, 0.16]], [0.7, [0.045, 0.04, 0.085]], [LAND, [0.03, 0.026, 0.06]], [6.4, [0.06, 0.055, 0.11]], [7.85, [0.2, 0.18, 0.19]]],
    face: [[0.2, [0.22, 0.2, 0.26]], [0.6, [0.2, 0.18, 0.3]], [DRAW - GAP, [0.3, 0.27, 0.46]], [DRAW, [0.07, 0.06, 0.13]], [1.95, [0.008, 0.007, 0.02]], [DARK - GAP, [0.008, 0.007, 0.02]], [DARK, [0.05, 0.045, 0.1]], [STILL, [0.24, 0.21, 0.4]], [4.9, [0.18, 0.16, 0.3]], [LAND + 0.05, [0.4, 0.36, 0.6], 'out'], [6.4, [0.18, 0.16, 0.28]]],
    rim: [1.3, 1.1, 2.7],
    rimmed: [[DRAW - GAP, 1], [DRAW, 0.75], [1.95, 0.3], [DARK - GAP, 0.26], [DARK, 1]],
    haze: { color: [0.02, 0.017, 0.05], rate: 0.0125 },
  },
  lens: {
    exposure: [[0.1, 1.1], [0.8, 1.3], [DRAW - GAP, 1.25], [DRAW, 1.05], [DARK, 1.1], [STILL, 1.3], [4.9, 1.2], [LAND, 1.05], [6.4, 1.15], [7.6, 1.05]],
    rush: [[0.1, 0], [0.26, 0.12, 'out'], [0.6, 0], [LAND, 0], [LAND + 0.03, 0.1, 'out'], [LAND + 0.3, 0]],
    blur: [[0.5, [0, 0]], [0.9, [6, 3]], [DRAW - GAP, [6, 3]], [DRAW, [9, 8]], [DARK - GAP, [9, 8]], [DARK, [0, 0]], [STILL, [0, 0]], [3.8, [16, 6]], [4.8, [30, 9]], [LAND - 0.001, [30, 9]], [LAND, [0, 0]]],
  },
  shake: [[0, 0]],
  jog: { power: 0.05, grow: 0.16, fade: 17, rate: 52 },
  hush: [[3.2, 0], [3.7, 1], [LAND - 0.001, 1], [LAND, 0]],
  nearing: [4.55, 5],
  open: { stars: [[0.2, 0.05], [1, 0.8], [2, 1.1], [LAND, 1.1], [6.4, 0.7], [7.6, 0.4]] },
  mist: { thick: [[0.2, 0], [1, 0.9], [DARK, 0.75], [LAND, 0.8], [6.4, 0.8], [7.4, 0]], reach: [[LAND, 0], [6, 26, 'out']], power: [[LAND, 0], [LAND + 0.03, 0.2, 'out'], [6, 0]], bound: [30, 9] },
  cuts: {
    times: CUTS, own: 4, empty: 6, flight: 0.05, flash: 0.15, reach: [9, 14], lean: [0.1, 0.62], along: 0.34, spread: 4, high: [1, 3], late: 0.007,
    flare: { wide: 0.075, color: [5, 4.7, 6.6] }, line: { wide: 0.0085, color: [1.5, 1.3, 2.6], shimmer: 0.35 }, gleam: { every: 0.8, long: 0.09, wide: 0.02, color: [3.6, 3.4, 5] },
    swing: { life: 0.16, wide: 0.42, bend: 1.1, power: 1.5, room: [2, 7] },
    burst: { bend: 1.5, wide: 0.62, life: 0.42, power: 2, grow: 0.05, room: [3, 10] },
  },
  sweep: { ahead: 1.6, high: 0.5, reach: [9.4, 7.2], span: [0.3, 2.84], open: { wide: 1.7, life: 0.46, power: 2.6, grow: 0.7 } },
  split: {
    life: 0.34, shift: 0.26, seam: 3.2, flash: 0.05, mark: { hot: 2.4, calm: 0.28, near: 1.1 },
    late: 0.035, closing: 0.62, warm: [[0, 3.2], [0.5, 1.7], [1.6, 0.9]], stagger: { lean: 0.2, peak: 0.1, end: 0.7 }, fade: { from: 7, life: 0.42 },
  },
  flood: { amount: [[0.28, 0], [0.6, 1], [7.3, 1], [7.7, 0]], front: [[0.3, 0, 'soft'], [1, 34], [1.3, 90]], waves: [[0.4, 1.4], [1.2, 0.7], [DARK, 1], [STILL, 0.5], [3.8, 0.06], [LAND - 0.001, 0.04], [LAND, 2.2, 'out'], [6.6, 0.9], [7.4, 0.6]], rings: [[0, 1]] },
  rings: { speed: 5.5, fade: 1.9, cut: 0.2, land: 0.5, fall: 0.28, drops: [{ from: 0.32, power: 0.25 }, { from: 0.98, power: 0.1 }] },
  thud: { life: 0.7, puffs: 7, size: 0.55, speed: 1.5, high: 0.5, power: 0.4, bump: 0.05, least: 0.25, sound: 'moonlessFall', pitch: [1.25, 0.9] },
  rend: { angle: 38, gap: [[LAND, 0, 'line'], [LAND + 0.03, 0.015], [LAND + 0.1, 0.05], [RISE, 0.34], [7.3, 2.6]], slide: [[LAND, 0], [RISE, 0.22], [7.3, 1.6]], glow: [[LAND, 0], [LAND + 0.03, 1.6, 'out'], [5.8, 1], [7.2, 0.5]], beyond: [[LAND, 1]] },
  sheet: { wide: [[LAND, 0], [LAND + 0.08, 0.35], [RISE, 1.4], [7.2, 16]], dim: 0.06, share: [[LAND - 0.001, 0], [LAND, 1], [7, 1], [7.3, 0]] },
  beam: { power: [[LAND, 0], [5.6, 0.006], [6.3, 0.0085], [7, 0.007], [7.5, 0]], strand: 1.1, fall: 0.06 },
  shine: { power: [[0.6, 0], [1.1, 0.25], [1.9, 0], [LAND, 0], [LAND + 0.07, 0.14], [6.4, 0.14], [7.3, 0.1], [7.5, 0]], streak: [[0.5, 0], [1, 0.25], [2, 0.1], [DARK, 0.35], [STILL, 0.3], [3.6, 0.12], [LAND, 0.12], [LAND + 0.02, 0.6], [6.3, 0.3], [7.5, 0]], tint: [0.75, 0.68, 1] },
  rush: [[DARK - GAP, 0], [DARK, 0.5], [STILL - GAP, 0.5], [STILL, 0], [LAND, 0], [LAND + 0.01, 1], [5.9, 0.5], [RISE, 0]],
  bladeMoon: { at: 0.27, size: 0.075, power: [[1.4, 0], [1.44, 1], [2.05, 1], [DARK, 0]] },
  vanish: { from: DARK, count: 34, life: 0.4, color: [1.5, 1.3, 2.7], size: 0.03 },
  slow: {
    snap: LAND, veil: 2.1, rate: [[0, 1], [0.001, 1]], tint: [0.9, 0.86, 1.14], gray: 0.6,
    stones: { count: 0, reach: [4, 12], size: [0.015, 0.06], high: [0.2, 2], from: [0.2, 0.9], rise: 1.8, life: 0.3, out: [20, 54], spin: 0.5 },
    motes: { reach: 9, high: 4, size: 0.012, rise: 0.12, color: [0.9, 0.8, 1.7] },
    slide: { wide: 0.028, color: [2.6, 2.4, 3.8], rate: 0.85, star: 0.24 },
  },
  lamp: { color: [0.72, 0.62, 1], cut: 46, fade: 0.13, hang: [[DARK, 0], [3.05, 9], [3.4, 7], [4.8, 5], [LAND, 3], [LAND + 0.03, 100, 'out'], [6, 14], [7.2, 0]], blade: [[1.4, 0], [1.44, 0.7, 'out'], [1.7, 0.1], [2.09, 0.05], [DARK, 0], [STILL, 1.6], [4.8, 0.8], [CLICK, 0.4], [LAND, 0.4], [LAND + 0.03, 5, 'out'], [6, 0]], high: 3.6, near: 3 },
  glint: [{ from: 1.44, life: 0.24, size: 0.8, color: [3.4, 3.2, 4.6] }, { from: CLICK, life: 0.09, size: 2.2, color: [5, 4.8, 6.4] }],
  shards: { count: 56, reach: [1.5, 11], high: [0.3, 4.6], long: 0.09, wide: [0.006, 0.02], flow: [1.5, -0.35], turn: 2.2, out: [16, 40], color: [1.1, 0.98, 1.9], from: DARK, gone: 0.5, calm: [[DARK, 0, 'line'], [STILL, 1, 'out'], [LAND, 1.35]] },
  wave: { from: LAND, life: 0.5, reach: 27, power: 1.15 },
  burst: { ahead: 7, from: LAND + 0.01, life: 0.6, reach: 13, high: 3.2, size: 1.7, strength: 0.5, shell: 0.5, heat: 0.35, cool: 5, fade: 1 },
  wake: { count: 44, fan: 1.7, from: LAND + 0.004, life: 0.55, reach: 25, high: 0.9, size: 1.5, strength: 0.5, shell: 0.8, fade: 0.8 },
  flecks: { count: 90, speed: [7, 26], life: 0.6, size: 0.026, color: [2.6, 2.3, 4.2] },
  ring: { from: LAND + 0.002, grow: 1.5, life: 0.45, wide: 0.09, push: 0.055 },
  gust: [[0.2, 0.4], [1.4, 0.05], [DARK, 0.7], [3, 0.6], [3.4, 0.05], [LAND, 0.02], [LAND + 0.03, 3, 'out'], [6.4, 0.3]],
  ruin: {
    turned: true,
    bowls: [],
    cuts: [
      { line: [[-11, 1], [8, 7]], wide: 0.12, deep: 0.5, size: 0.3, from: LAND + 0.005, grow: 0.05, force: 0.35 }, { line: [[10, -2], [-7, 8]], wide: 0.12, deep: 0.5, size: 0.3, from: LAND + 0.017, grow: 0.05, force: 0.35 },
      { line: [[-10, 6], [11, 2.6]], wide: 0.14, deep: 0.5, size: 0.3, from: LAND + 0.029, grow: 0.05, force: 0.35 }, { line: [[9, 9], [-9, -1]], wide: 0.14, deep: 0.5, size: 0.3, from: LAND + 0.041, grow: 0.05, force: 0.35 },
      { line: [[-12, 3.4], [12, 4.6]], wide: 0.14, deep: 0.5, size: 0.3, from: LAND + 0.053, grow: 0.05, force: 0.35 }, { line: [[11, 6], [-10, 0.6]], wide: 0.14, deep: 0.5, size: 0.3, from: LAND + 0.065, grow: 0.05, force: 0.35 },
      { line: [[0.3, 1.6], [-0.4, 17]], wide: 0.62, deep: 1.7, size: 0.46, from: LAND, grow: 0.14, force: 0.6 },
    ],
    melt: [[DARK, 0], [2.3, 0.6], [3.4, 0.3], [LAND, 0.35], [LAND + 0.03, 4.5, 'out'], [6.2, 2.4], [7.4, 1]], fling: [5, 10, 3.5, 3], soil: [0.2, 0.19, 0.25],
    chunks: [{ count: 18, reach: [2, 9], size: [0.06, 0.24], up: [10, 34], out: [10, 34], spin: 22 }, { count: 60, reach: [1, 10], size: [0.02, 0.08], up: [10, 46], out: [12, 50], spin: 40 }],
    fall: { drag: 5, pull: 20 }, passing: { count: 0, from: LAND, life: 0.3, late: 0.1, size: [0.1, 0.3], wide: 4.4, high: 1.8 }, surge: { count: 0, from: LAND, life: 0.38, reach: 25, size: 1.5, strength: 0.7 },
    jolts: [[1.92, 0.05], [LAND, 0.4], [LAND + 0.05, 0.25]],
  },
  ink: [
    { style: 2, hold: 0.07, time: 1.02, from: 'hip', at: [-1.6, 1.5, -3.6], look: [0.25, 1.02, -1.1], fov: 40, roll: -10, clear: 4.6, pose: { lean: -0.3, out: 0.06 } },
    { style: 5, hold: 0.07, time: 2.05, from: 'hip', at: [1.7, 0.7, -4.1], look: [0.5, 1.3, -0.2], fov: 56, roll: -9, clear: 5.2, pose: { lean: -0.3, loose: 1, out: 0, hand: [1.12, 0.98, -0.6], along: [0.9, 0.35, 0.2], facing: [0.1, 1, 0.1] } },
    { style: 7, hold: 0.07, time: 3.05, turned: true, from: 'crowd', at: [3, 0.7, -6.4], look: [0, 1.9, 1], fov: 62, roll: -7, clear: 2.6 },
    { style: 9, hold: 0.08, time: 3.08, turned: true, from: 'heart', at: [0, 1.2, -9], look: [0, 2, 2], fov: 60, roll: 0, clear: 2.6 },
    { style: 12, hold: 0.09, time: LAND + 0.06, turned: true, from: 'heart', at: [0, 1.4, -10], look: [0, 2.4, 2], fov: 60, roll: 0, clear: 2.6 },
  ],
};
