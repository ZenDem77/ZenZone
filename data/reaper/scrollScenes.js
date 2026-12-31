const TAP = (wait = 0.46) => [wait, 'tap'];
const CUT = (wait = 0.5) => [wait, 'skill'];
const SWINGS = [TAP(0.5), TAP(), TAP()];
const WOUND = [TAP(0.5), TAP(), CUT(), CUT()];
const BUTCHERY = [TAP(0.5), TAP(), TAP(), CUT(0.52), CUT(), CUT()];
const DRINK = (wait = 0.5) => [[wait, 'hold'], [{ charged: 0.91 }, 'release']];
const HIT = 0.12;
const END = (wait = 1.2) => [wait, 'pause'];
const AWAY = [[{ before: HIT }, 'dash', -1, 0], [0.16, 'walk', 0, 0]];

export const REAPER_SCENES = {
  swings: { zoom: 0.86, at: [-40, 8], foes: [[76, 8], [-150, -40]], script: [...SWINGS, END()] },
  swingDash: { zoom: 0.86, at: [-40, 8], foes: [[70, 8]], script: [TAP(0.5), TAP(), [0.4, 'dash', -1, 0], [0.14, 'walk', 0, 0], TAP(0.35), END()] },
  bleed: { zoom: 1.25, at: [-40, 12], foes: [[66, 12]], script: [...SWINGS, END(1.4)] },
  bloodMarks: { zoom: 1.1, at: [-40, 12], blood: 0.06, foes: [[66, 12]], script: [...SWINGS, END(1.5)] },
  bloodLost: { zoom: 0.92, at: [-48, 14], blood: 0.18, foes: [[54, 14]], script: [[0.6, 'attack', 0, 'red'], [2.4, 'attack', 0, 'blue', 'surge'], END(3.4)] },
  drinkCharge: { zoom: 0.62, at: [-110, 10], blood: 0.18, foes: [[70, 10], [120, -70]], script: [...DRINK(0.6), END(1.7)] },
  drinkHalf: { zoom: 0.72, at: [-90, 10], blood: 0.12, foes: [[70, 10]], script: [[0.6, 'hold'], [{ charged: 0.66 }, 'release'], END(1.6)] },
  drinkHeal: { zoom: 0.72, at: [-90, 10], blood: 0.18, hp: 0.5, foes: [[70, 10]], script: [...DRINK(0.8), END(1.7)] },
  hook: { zoom: 0.8, at: [-48, 14], foes: [[54, 14]], script: [[0.6, 'attack', 0, 'gold'], [{ before: 0.26 }, 'space'], END(1.7)] },
  perfectHook: { zoom: 0.8, at: [-48, 14], foes: [[54, 14]], script: [[0.6, 'attack', 0, 'gold'], [{ before: 0.08 }, 'space'], END(1.8)] },
  wound: { zoom: 0.92, at: [-40, 10], foes: [[66, 10]], script: [...WOUND, END(1.5)] },
  woundAfter: { zoom: 0.86, at: [-40, 10], foes: [[66, 10]], script: [...WOUND, TAP(0.8), TAP(), END(1.3)] },
  butchery: { zoom: 0.86, at: [-40, 10], foes: [[66, 10], [96, -70]], script: [...BUTCHERY, END(1.5)] },
  butcheryDash: { zoom: 0.8, at: [-30, 10], foes: [[66, 10]], script: [TAP(0.5), TAP(), TAP(), CUT(0.52), [0.4, 'dash', -1, 0], [0.14, 'walk', 0, 0], CUT(0.4), CUT(), END(1.4)] },
  hysterics: { zoom: 0.8, at: [-40, 10], foes: [[66, 10]], script: [...WOUND, TAP(0.6), TAP(), CUT(), CUT(), CUT(), END(1.4)] },
  carve: { zoom: 0.86, at: [-40, 10], foes: [[66, 10]], script: [TAP(0.5), CUT(0.46), TAP(), TAP(), CUT(0.52), CUT(), CUT(), END(1.4)] },
  tired: { zoom: 0.86, at: [-40, 10], foes: [[66, 10]], script: [...SWINGS, ...SWINGS, END(1.4)] },
  paybackDodge: { zoom: 0.78, at: [-10, 14], foes: [[92, 14]], script: [[0.5, 'attack', 0, 'red'], ...AWAY, CUT(0.3), CUT(), END(1.5)] },
  paybackHook: { zoom: 0.78, at: [-48, 14], foes: [[54, 14]], script: [[0.5, 'attack', 0, 'gold'], [{ before: 0.08 }, 'space'], CUT(0.75), CUT(), END(1.5)] },
  counterStep: { zoom: 0.78, at: [-10, 14], foes: [[92, 14]], script: [TAP(0.5), TAP(), TAP(), [0.2, 'attack', 0, 'red'], ...AWAY, CUT(0.3), CUT(), END(1.5)] },
  comboSlip: { zoom: 0.86, at: [-40, 14], foes: [[62, 14]], script: [TAP(0.5), TAP(), [0.1, 'attack', 0, 'red'], [1.9, 'tap'], CUT(), CUT(), END(1.5)] },
  floor: { zoom: 0.92, at: [-40, 10], hp: 0.33, foes: [[66, 10]], script: [...WOUND, TAP(0.6), TAP(), CUT(), CUT(), CUT(), END(1.4)] },
  floorDrink: { zoom: 0.72, at: [-90, 10], hp: 0.3, blood: 0.18, foes: [[70, 10]], script: [...DRINK(0.8), END(1.7)] },
  burst: { zoom: 0.62, at: [-110, 10], blood: 0.18, foes: [[60, 10], [110, -80], [40, 110]], script: [...DRINK(0.6), END(1.8)] },
  worse: { zoom: 0.72, at: [-40, 10], foes: [[66, 10]], script: [...WOUND, TAP(0.6), TAP(), CUT(), CUT(), CUT(), TAP(0.6), TAP(), TAP(), CUT(), CUT(), CUT(), END(1.6)] },
  worseLost: { zoom: 0.72, at: [-40, 10], foes: [[66, 10]], script: [...WOUND, TAP(0.6), TAP(), CUT(), CUT(), CUT(), [0.5, 'attack', 0, 'red'], END(2.4)] },
  encore: { zoom: 0.72, at: [-40, 10], blood: 0.12, foes: [[66, 10]], script: [...WOUND, ...DRINK(0.75), CUT(1.05), CUT(), CUT(), END(1.5)] },
  dread: { zoom: 0.72, at: [-230, 40], foes: [[-60, -36], [80, -50], [170, 30]], script: [[0.4, 'walk', 1, 0], [1.5, 'walk', 0, 0], END(1.6)] },
  dreadHit: { zoom: 0.72, at: [-120, 20], foes: [[-6, 20], [110, -60], [150, 70]], script: [TAP(0.9), TAP(), TAP(), END(1.5)] },
  agony: { zoom: 0.62, at: [0, 10], foes: [[120, -40], [-120, 60]], script: [[0.7, 'agony'], END(1)] },
  agonyHits: { zoom: 0.62, at: [-40, 14], wild: true, foes: [[62, 14]], script: [TAP(0.5), TAP(), TAP(), CUT(0.52), [0.1, 'attack', 0, 'red'], [1.7, 'skill'], CUT(), END(1.4)] },
  agonyWild: { zoom: 0.62, at: [-60, 10], wild: true, foes: [[80, 10], [120, -90], [60, 110]], script: [...BUTCHERY, END(1.4)] },
  loop: { zoom: 0.72, at: [-20, 14], blood: 0.12, foes: [[86, 14]], script: [[0.4, 'attack', 0, 'red'], ...AWAY, CUT(0.3), CUT(), TAP(0.55), TAP(), CUT(), CUT(), CUT(), END(1.3)] },
  loopDrink: { zoom: 0.62, at: [-60, 14], blood: 0.12, foes: [[70, 14], [120, -80]], script: [...BUTCHERY, ...DRINK(0.75), CUT(1.05), CUT(), CUT(), END(1.6)] },
};
