export const STAGE = {
  width: 448,
  height: 240,
  rest: 1.1,
  fade: 0.35,
  light: { near: '#4a4296', far: '#1f1a4e' },
  ground: { seed: 88, count: 70, wide: 520, tall: 260, length: [10, 34], line: 1.6, opacity: 0.4 },
};

export const STAGE_FOE = { color: '#3a3376', outline: '#cfc8ea', attackStyles: ['slash'], feint: 0.62 };

export const STAGE_NIGHT = {
  seed: 612,
  dusk: 0.24,
  first: 0.3,
  every: 0.075,
  cuts: 9,
  turn: 2.4,
  reach: [210, 330],
  home: 1.02,
  click: 1.72,
  dawn: 0.42,
  most: 0.94,
  mark: -0.6,
  zoom: { peak: 1.06, inTime: 0.04, outTime: 0.5 },
  shake: { magnitude: 6, duration: 0.18, decay: true },
};

const TAP = (wait) => [wait, 'tap'];
const CHAIN = [TAP(0.5), TAP(0.52), TAP(0.52), TAP(0.52)];
const HIT = 0.12;

export const SCROLL_SCENES = {
  chain: { zoom: 0.92, at: [-34, 4], foes: [[74, 4], [-150, -34]], script: [...CHAIN, [1, 'pause']] },
  rhythm: { zoom: 0.92, at: [-70, 4], foes: [[40, 4]], script: [TAP(0.5), TAP(0.52), [0.5, 'dash', -1, 0], [0.12, 'walk', 0, 0], [0.24, 'walk', 1, 0], [0.42, 'walk', 0, 0], TAP(0.05), TAP(0.52), [1, 'pause']] },
  drop: { zoom: 1.35, at: [-36, 16], foes: [[66, 16]], script: [...CHAIN, [1.1, 'pause']] },
  phases: { zoom: 2, look: [0, -26], script: [[0.7, 'gain', 1], [0.5, 'gain', 1], [0.8, 'gain', 1], [0.5, 'gain', 1], [0.8, 'gain', 1], [0.5, 'gain', 1], [1.2, 'pause']] },
  drawCrescent: { zoom: 0.78, at: [-70, 6], moon: 2, foes: [[70, 6], [36, -92]], script: [[0.6, 'hold'], [{ charged: 0.62 }, 'release'], [1.1, 'pause']] },
  drawPhases: { zoom: 0.4, at: [-120, 10], moon: 2, foes: [[60, 10], [-10, -170], [150, 130]], script: [[0.6, 'hold'], [{ charged: 0.6 }, 'release'], [1, 'gain', 4], [0.4, 'hold'], [{ charged: 0.85 }, 'release'], [1, 'gain', 6], [0.4, 'hold'], [{ charged: 1.1 }, 'release'], [1.4, 'pause']] },
  chargeSteps: { zoom: 0.72, at: [-60, 10], moon: 6, script: [[0.5, 'hold'], [{ charged: 1.35 }, 'release'], [1.3, 'pause']] },
  fullCrowd: { zoom: 0.36, at: [-150, 10], moon: 6, foes: [[-20, 10], [70, -120], [60, 150], [170, 20], [-130, -200]], script: [[0.5, 'hold'], [{ charged: 1.15 }, 'release'], [1.6, 'pause']] },
  chargeDash: { zoom: 0.6, at: [40, 40], moon: 4, foes: [[150, 40]], script: [[0.4, 'attack', 0, 'red'], [0.2, 'hold'], [{ before: HIT }, 'dash', -1, 0], [0.16, 'walk', 0, 0], [0.55, 'release'], [1.2, 'pause']] },
  redDodge: { zoom: 0.92, at: [-10, 14], foes: [[92, 14]], script: [[0.6, 'attack', 0, 'red'], [{ before: HIT }, 'dash', -1, 0], [0.16, 'walk', 0, 0], [1.3, 'pause']] },
  dashCut: { zoom: 0.78, at: [-10, 14], foes: [[92, 14]], script: [[0.4, 'attack', 0, 'red'], [{ before: HIT }, 'dash', -1, 0], [0.16, 'walk', 0, 0], TAP(0.32), [1.3, 'pause']] },
  parry: { zoom: 0.92, at: [-48, 14], foes: [[54, 14]], script: [[0.6, 'attack', 0, 'gold'], [{ before: 0.26 }, 'space'], [1.5, 'pause']] },
  perfectParry: { zoom: 0.92, at: [-48, 14], foes: [[54, 14]], script: [[0.6, 'attack', 0, 'gold'], [{ before: 0.08 }, 'space'], [1.7, 'pause']] },
  loseRed: { zoom: 0.92, at: [-48, 14], moon: 6, foes: [[54, 14]], script: [[0.6, 'attack', 0, 'red'], [2.6, 'attack', 0, 'gold'], [2.6, 'pause']] },
  safeHits: { zoom: 0.92, at: [-48, 14], moon: 6, foes: [[54, 14]], script: [[0.5, 'attack', 0, 'normal'], [2.2, 'attack', 0, 'blue', 'surge'], [3.4, 'pause']] },
  spendFirst: { zoom: 0.72, at: [-48, 14], moon: 6, foes: [[70, 14]], script: [[0.3, 'hold'], [{ charged: 1.02 }, 'release'], [1, 'attack', 0, 'red'], [2, 'pause']] },
  threads: { zoom: 1.5, look: [-10, -4], at: [10, 4], script: [[0.6, 'thread'], [0.55, 'thread'], [0.55, 'thread'], [0.55, 'thread'], [0.55, 'thread'], [1.6, 'pause']] },
  threadsCut: { zoom: 1.25, at: [-40, 10], threads: 5, moon: 2, foes: [[62, 10]], script: [[0.8, 'attack', 0, 'red'], [2.4, 'attack', 0, 'gold'], [2.4, 'pause']] },
  sense: { zoom: 1.15, at: [-64, 14], foes: [[62, 14]], script: [[0.9, 'attack', 0, 'gold'], [{ before: 0.1 }, 'space'], [1.7, 'pause']] },
  senseColors: { zoom: 0.92, at: [-76, 14], foes: [[62, 14]], script: [[0.6, 'attack', 0, 'red'], [{ before: HIT }, 'dash', -1, 0], [0.16, 'walk', 0, 0], [1.9, 'attack', 0, 'normal'], [2.3, 'attack', 0, 'gold'], [{ before: 0.1 }, 'space'], [1.6, 'pause']] },
  senseFeint: { zoom: 0.92, at: [-76, 14], foes: [[56, 14]], script: [[0.7, 'feint', 0, 'gold'], [1.7, 'attack', 0, 'gold'], [{ before: 0.1 }, 'space'], [1.7, 'pause']] },
  unseenPass: { zoom: 0.72, at: [-250, 50], foes: [[-90, -34], [70, -50], [190, 20]], script: [[0.4, 'walk', 1, 0], [2.1, 'walk', 0, 0], [0.9, 'pause']] },
  unseenFirst: { zoom: 0.72, at: [-130, 20], foes: [[-6, 20], [110, -60], [150, 70]], script: [[0.9, 'tap'], TAP(0.52), TAP(0.52), TAP(0.52), [1.3, 'pause']] },
  petalOne: { zoom: 0.92, at: [-30, 6], moon: 6, foes: [[74, 6]], script: [[0.5, 'hold'], [0.2, 'attack', 0, 'red'], [{ charged: 2.1 }, 'release'], [1.5, 'pause']] },
  petalNew: { zoom: 0.78, at: [-20, 6], moon: 4, foes: [[84, 6], [-120, -40]], script: [[0.4, 'hold'], [0.1, 'attack', 0, 'normal'], [0.55, 'attack', 1, 'red'], [{ charged: 2.4 }, 'release'], [0.9, 'gain', 6], [0.3, 'hold'], [{ charged: 1.2 }, 'release'], [1.4, 'pause']] },
  flicker: { zoom: 0.72, at: [-160, 10], foes: [[-30, 0], [40, 24]], script: [[0.6, 'look', 140, 10], [0.1, 'skill'], [1.6, 'pause']] },
  flickerSlip: { zoom: 0.72, at: [-150, 10], foes: [[-46, 10]], script: [[0.4, 'look', 130, 10], [0.2, 'attack', 0, 'red'], [{ before: 0.1 }, 'skill'], [0.75, 'look', -200, 10], [0.15, 'skill'], [1.5, 'pause']] },
  flickerCombo: { zoom: 0.66, at: [-150, 10], foes: [[-46, 10]], script: [[0.5, 'look', 130, 10], [0.3, 'attack', 0, 'red'], [{ before: 0.1 }, 'skill'], [0.3, 'look', -200, 10], [0.12, 'skill'], [0.15, 'look', 130, 10], [0.1, 'hold'], [{ charged: 0.69 }, 'release'], [0.45, 'skill'], [0.2, 'look', -200, 10], [0.15, 'skill'], [1.6, 'pause']] },
  night: { zoom: 0.4, at: [0, 10], foes: [[130, -50], [-110, 90], [-150, -90], [60, 150]], script: [[0.7, 'nightfall'], [1.4, 'pause']] },
  nightMoon: { zoom: 0.4, at: [-60, 10], moon: 6, foes: [[90, -20], [40, 120], [20, -140]], script: [[0.3, 'hold'], [{ charged: 1.05 }, 'release'], [0.9, 'nightfall'], [0.5, 'hold'], [{ charged: 1.05 }, 'release'], [1.5, 'pause']] },
  breath: { zoom: 0.72, at: [-20, 14], foes: [[86, 14]], script: [[0.3, 'attack', 0, 'red'], [{ before: HIT }, 'dash', -1, 0], [0.16, 'walk', 0, 0], TAP(0.32), [0.9, 'attack', 0, 'gold'], [{ before: 0.07 }, 'space'], [1.7, 'pause']] },
  breathFlow: { zoom: 0.5, at: [-20, 14], foes: [[86, 14], [150, -90]], script: [[0.3, 'attack', 0, 'red'], [{ before: HIT }, 'dash', -1, 0], [0.16, 'walk', 0, 0], TAP(0.32), [0.9, 'attack', 0, 'gold'], [{ before: 0.07 }, 'space'], [0.35, 'look', -200, 14], [0.05, 'hold'], [{ charged: 1.02 }, 'release'], [1.5, 'pause']] },
};
