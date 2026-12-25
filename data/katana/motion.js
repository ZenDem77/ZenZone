export const KATANA_POSES = {
  home: {
    lean: [0, 0], turn: -6, look: 0, long: 1, wide: 1, hand: [7, 23], blade: 30, rise: 0, edge: 1, left: [14, -17], saya: [12, -18, -163], feet: [8, -10, -5, 11], out: 0, free: 0, grip: 0,
  },
  ready: {
    lean: [1, 0], turn: 16, look: 0, long: 1, wide: 1, hand: [15, 27], blade: 52, rise: 0.12, edge: 1, left: [13, -18], saya: [11, -19, -158], feet: [-7, -13, 13, 9], out: 1, free: 1, grip: 0,
  },
};

const WIND = 'rest';
const SNAP = 'in';
const SETTLE = 'out';

export const SHEATH_SOUNDS = [{ sound: 'sheathSlide', before: 0.36 }, { sound: 'sheathClick', before: 0.012 }];

export const KATANA_MOTION = {
  cut1: {
    from: 'home',
    hit: 0.07,
    length: 0.46,
    keys: [
      [0.028, { turn: -44, lean: [-3, -2], hand: [27, -13], left: [10, -20], saya: [9, -20, -160], out: 0.16, free: 0, feet: [-6, -13, 8, 8], edge: 1, rise: 0 }, SNAP],
      [0.044, { turn: 2, lean: [5, 0], hand: [38, -12], blade: -78, out: 1, free: 1, saya: [2, -23, -150], left: [4, -23], feet: [-12, -13, 16, 8] }, 'line'],
      [0.07, { turn: 44, lean: [9, 3], hand: [24, 29], blade: 84, long: 1.05, wide: 0.97, feet: [-15, -13, 20, 9] }, SETTLE],
      [0.12, { turn: 52, lean: [10, 4], hand: [17, 34], blade: 102, saya: [-1, -24, -146], left: [1, -24], long: 1, wide: 1 }, 'hold'],
      [0.14, {}, 'smooth'],
      [0.46, { turn: 28, lean: [4, 1], hand: [13, 32], blade: 78, saya: [7, -21, -155], left: [9, -20], feet: [-11, -13, 16, 9] }],
    ],
  },
  cut2: {
    from: 'ready',
    hit: 0.07,
    length: 0.46,
    keys: [
      [0.028, { turn: 56, lean: [-2, 3], hand: [2, 36], blade: 122, edge: -0.6, rise: 0 }, SNAP],
      [0.042, { turn: 22, lean: [6, 0], hand: [30, 22], blade: 84, edge: -1, feet: [6, -13, 4, 11] }, 'line'],
      [0.07, { turn: -44, lean: [10, -3], hand: [28, -21], blade: -82, saya: [6, -24, -172], left: [8, -24], long: 1.05, wide: 0.97, feet: [19, -9, -13, 12] }, SETTLE],
      [0.12, { turn: -54, lean: [11, -4], hand: [21, -27], blade: -103, long: 1, wide: 1 }, 'hold'],
      [0.14, {}, 'smooth'],
      [0.46, { turn: -30, lean: [4, -1], hand: [20, -24], blade: -78, feet: [15, -9, -10, 12] }],
    ],
  },
  cut3: {
    from: 'ready',
    hit: 0.07,
    length: 0.48,
    keys: [
      [0.032, { turn: -34, lean: [-6, -2], hand: [-3, -27], blade: -152, rise: 0.75, edge: 1, long: 0.95, wide: 1.05 }, SNAP],
      [0.044, { turn: -14, lean: [6, 0], hand: [24, -20], blade: -84, rise: 0.5, feet: [4, -12, 10, 10] }, 'line'],
      [0.07, { turn: 34, lean: [17, 4], hand: [39, 10], blade: 40, rise: 0, saya: [0, -23, -146], left: [2, -23], long: 1.1, wide: 0.94, feet: [-18, -12, 27, 7] }, SETTLE],
      [0.12, { turn: 40, lean: [19, 5], hand: [36, 17], blade: 58, long: 1.03, wide: 0.99 }, 'hold'],
      [0.15, {}, 'smooth'],
      [0.48, { turn: 20, lean: [6, 1], hand: [20, 25], blade: 50, saya: [8, -20, -156], left: [10, -19], feet: [-10, -13, 17, 9] }],
    ],
  },
  cut4: {
    from: 'ready',
    hit: 0.1,
    length: 0.78,
    keys: [
      [0.034, { turn: -62, lean: [-3, -2], hand: [8, -30], blade: -128, rise: 0, edge: 1, long: 0.95, wide: 1.08, left: [6, -20], saya: [4, -22, -162] }, SNAP],
      [0.067, { turn: 118, lean: [3, 0], hand: [-4, 38], blade: 84, long: 0.96, wide: 1.08, feet: [10, 12, -10, -12] }, 'line'],
      [0.1, { turn: 322, lean: [7, 2], hand: [32, 20], blade: 296, long: 0.97, wide: 1.07, feet: [-16, -13, 20, 9] }, SETTLE],
      [0.16, { turn: 398, lean: [8, 4], hand: [16, 35], blade: 474, saya: [0, -23, -146], left: [2, -23] }, 'hold'],
      [0.28, { long: 1, wide: 1 }, SNAP],
      [0.33, { turn: 384, hand: [19, 36], blade: 414, lean: [5, 2] }, SETTLE],
      [0.4, { hand: [17, 34], blade: 408 }, 'smooth'],
      [0.78, { turn: 376, lean: [2, 0], hand: [15, 29], blade: 414, saya: [10, -19, -158], left: [12, -18], feet: [-8, -13, 14, 9] }],
    ],
  },
  lunge: {
    from: 'ready',
    hit: 0.12,
    length: 0.5,
    keys: [
      [0.02, { turn: 62, lean: [2, 0], hand: [-14, 25], blade: 158, edge: -1, long: 1.32, wide: 0.78, saya: [-6, -20, -172], left: [-3, -20], feet: [-18, -8, 18, 6] }, 'line'],
      [0.1, { turn: 48, lean: [6, 0], hand: [-8, 28], blade: 146 }, SNAP],
      [0.12, { turn: -38, lean: [10, -2], hand: [34, -16], blade: -58, long: 1.08, wide: 0.95, feet: [-20, -12, 24, 8] }, SETTLE],
      [0.18, { turn: -50, lean: [11, -3], hand: [25, -26], blade: -96, long: 1, wide: 1 }, 'hold'],
      [0.22, {}, 'smooth'],
      [0.5, { turn: -26, lean: [4, -1], hand: [20, -24], blade: -74, saya: [8, -21, -166], left: [10, -21], feet: [-9, -13, 14, 9] }],
    ],
  },
  draw: {
    from: 'home',
    hit: 0,
    locks: 0.3,
    length: 0.72,
    keys: [
      [0.017, { turn: 60, lean: [13, 5], hand: [11, 37], blade: 126, rise: 0, edge: 1, out: 1, free: 1, long: 1.06, wide: 0.97, saya: [-8, -26, -138], left: [-6, -26], feet: [-24, -13, 25, 9] }, 'hold'],
      [0.2, {}, 'smooth'],
      [0.36, { turn: 64, lean: [12, 5], hand: [9, 38], blade: 131, long: 1.02, wide: 1 }, SNAP],
      [0.41, { turn: 46, hand: [18, 35], blade: 66, lean: [8, 3] }, SETTLE],
      [0.5, { hand: [16, 33], blade: 60 }, 'smooth'],
      [0.72, { turn: 18, lean: [2, 0], hand: [15, 28], blade: 53, saya: [10, -19, -158], left: [12, -18], feet: [-8, -13, 14, 9] }],
    ],
  },
  pass: {
    from: 'ready',
    hit: 0.03,
    length: 0.62,
    keys: [
      [0.02, { turn: -26, lean: [4, 0], hand: [25, -14], blade: -96, rise: 0, edge: 1, out: 1, free: 1, long: 1.14, wide: 0.9, saya: [-2, -21, -166], left: [0, -21] }, 'line'],
      [0.06, { turn: 26, lean: [7, 0], hand: [31, 15], blade: 28, long: 1.34, wide: 0.78, feet: [-18, -8, 20, 6] }, 'line'],
      [0.12, { turn: 52, hand: [17, 34], blade: 92, long: 1.02, wide: 1, lean: [11, 4], feet: [-22, -12, 24, 9] }, SETTLE],
      [0.17, { hand: [15, 35], blade: 100 }, 'hold'],
      [0.3, {}, 'smooth'],
      [0.62, { turn: 18, lean: [2, 0], hand: [16, 28], blade: 53, saya: [10, -19, -158], left: [12, -18], feet: [-8, -13, 14, 9] }],
    ],
  },
  passPerfect: {
    from: 'ready',
    hit: 0.03,
    locks: 0.44,
    length: 1.02,
    ends: 'home',
    clicks: 0.94,
    keys: [
      [0.017, { turn: -30, lean: [4, 0], hand: [25, -15], blade: -100, rise: 0, edge: 1, out: 1, free: 1, long: 1.2, wide: 0.86, saya: [-2, -21, -166], left: [0, -21] }, 'line'],
      [0.05, { turn: 20, lean: [5, 0], hand: [32, 13], blade: 22, long: 1.42, wide: 0.72, feet: [-18, -8, 20, 6] }, 'line'],
      [0.1, { turn: 42, hand: [23, 31], blade: 58, long: 1, wide: 1, lean: [6, 3], feet: [-16, -12, 19, 10] }, SETTLE],
      [0.14, { hand: [22, 32], blade: 62 }, 'hold'],
      [0.32, {}, 'smooth'],
      [0.44, { turn: 8, hand: [36, 12], blade: 30, rise: 0.55, lean: [2, 0], saya: [-22, -23, -164], left: [-18, -23], feet: [-10, -12, 13, 10] }, 'smooth'],
      [0.56, { turn: -18, lean: [0, -1], hand: [46, 2], blade: -163, rise: 0, out: 0.86, free: 0.02, saya: [-36, -23, -163], left: [-32, -23], feet: [-6, -12, 9, 10] }, 'smooth'],
      [0.58, { free: 0 }, 'soft'],
      [0.94, { out: 0.06, turn: -9, saya: [9, -18, -163], left: [11, -17], feet: [2, -11, 2, 11] }, SNAP],
      [0.97, { out: 0, saya: [12, -18, -163], left: [14, -17], lean: [2, -1] }, SETTLE],
      [1.02, { lean: [0, 0], turn: -6 }],
    ],
  },
  sheathe: {
    from: 'ready',
    length: 0.98,
    ends: 'home',
    clicks: 0.86,
    keys: [
      [0.18, { turn: 4, hand: [36, 10], blade: 30, rise: 0.55, lean: [1, 0], saya: [-20, -23, -164], left: [-16, -23] }, 'smooth'],
      [0.36, { turn: -18, hand: [46, 2], blade: -163, rise: 0, out: 0.86, free: 0.02, lean: [0, -1], saya: [-36, -23, -163], left: [-32, -23], feet: [-4, -12, 8, 10] }, 'smooth'],
      [0.38, { free: 0 }, 'soft'],
      [0.86, { out: 0.06, turn: -9, saya: [9, -18, -163], left: [11, -17], feet: [3, -11, 1, 11] }, SNAP],
      [0.89, { out: 0, saya: [12, -18, -163], left: [14, -17], lean: [2, -1] }, SETTLE],
      [0.98, { lean: [0, 0], turn: -6 }],
    ],
  },
  charge: {
    from: 'home',
    length: 0.1,
    ends: 'charge',
    keys: [
      [0.1, { turn: -30, lean: [2, 0], long: 0.97, wide: 1.06, hand: [27, -12], left: [12, -19], saya: [11, -19, -160], out: 0, free: 0, feet: [-15, -13, 16, 8] }],
    ],
  },
  guard: {
    from: 'home',
    length: 0.06,
    ends: 'guard',
    keys: [
      [0.06, { turn: -8, lean: [-3, 0], hand: [27, 11], left: [25, -15], saya: [24, -12, -86], out: 0.42, free: 0, long: 0.97, wide: 1.04, feet: [6, -13, -9, 12], rise: 0, edge: -1 }],
    ],
  },
  dash: {
    from: 'home',
    locks: 0.13,
    length: 0.24,
    ends: 'home',
    keys: [
      [0.03, { turn: -20, lean: [9, 0], hand: [25, -9], left: [8, -20], saya: [4, -20, -176], feet: [-16, -9, 17, 8] }, 'hold'],
      [0.13, {}, 'smooth'],
      [0.24, { turn: -8, lean: [1, 0], hand: [16, 14], left: [13, -18], saya: [11, -19, -165], feet: [6, -10, -4, 11] }],
    ],
  },
  dashArmed: {
    from: 'ready',
    locks: 0.13,
    length: 0.24,
    keys: [
      [0.03, { turn: 34, lean: [9, 0], hand: [-9, 28], blade: 152, edge: -1, rise: 0.1, left: [3, -21], saya: [-2, -21, -174], feet: [-17, -9, 18, 8] }, 'hold'],
      [0.13, {}, 'smooth'],
      [0.24, { turn: 18, lean: [1, 0], hand: [14, 28], blade: 62, edge: 1, left: [12, -18], saya: [10, -19, -160], feet: [-6, -12, 10, 10] }],
    ],
  },
  flickerCast: {
    from: 'home',
    locks: 2,
    length: 2,
    ends: 'home',
    keys: [
      [0.13, { turn: -32, lean: [-4, -1], hand: [27, -12], left: [11, -20], saya: [10, -20, -160], out: 0, free: 0, long: 0.94, wide: 1.08, feet: [-19, -14, 18, 8] }, 'smooth'],
      [0.35, { turn: -40, lean: [-6, -2], long: 0.92, wide: 1.1, feet: [-22, -14, 20, 8] }, SETTLE],
      [0.37, { out: 0.06, left: [12, -19] }, 'smooth'],
      [0.4, { out: 0.07 }, 'soft'],
      [0.466, { turn: -20, lean: [5, 0], hand: [31, -11], left: [-8, -22], saya: [-9, -22, -166], out: 0.6, long: 1.02, wide: 1.02, feet: [-24, -14, 23, 8] }],
      [2, {}],
    ],
  },
  flickerQuick: {
    from: 'home',
    locks: 2,
    length: 2,
    ends: 'home',
    keys: [
      [0.08, { turn: -34, lean: [-4, -1], hand: [27, -12], left: [11, -20], saya: [10, -20, -160], out: 0.05, free: 0, long: 0.94, wide: 1.08, feet: [-19, -14, 18, 8] }, SETTLE],
      [0.15, { turn: -38, out: 0.07 }, 'soft'],
      [0.216, { turn: -18, lean: [5, 0], hand: [30, -11], left: [-6, -22], saya: [-7, -22, -166], out: 0.55, long: 1.02, wide: 1.02, feet: [-24, -14, 23, 8] }],
      [2, {}],
    ],
  },
  flickerHome: {
    from: 'home',
    locks: 0.32,
    length: 0.62,
    ends: 'home',
    keys: [
      [0.001, { turn: 58, lean: [13, 5], hand: [12, 37], blade: 118, rise: 0, edge: 1, out: 1, free: 1, long: 1.08, wide: 0.96, saya: [-8, -26, -138], left: [-6, -26], feet: [-24, -13, 25, 9] }, 'smooth'],
      [0.09, { lean: [12, 5], blade: 124, long: 1.02, wide: 1 }, SNAP],
      [0.14, { turn: 8, lean: [6, 2], hand: [36, 12], blade: 30, rise: 0.5, saya: [-22, -23, -164], left: [-18, -23] }, SETTLE],
      [0.17, { turn: -16, lean: [3, 0], hand: [46, 2], blade: -163, rise: 0, out: 0.86, free: 0.02, saya: [-36, -23, -163], left: [-32, -23], feet: [-16, -13, 19, 9] }, SNAP],
      [0.172, { free: 0 }, 'soft'],
      [0.25, { out: 0.05, turn: -10, lean: [2, -1], saya: [9, -18, -163], left: [11, -17] }, SNAP],
      [0.26, { out: 0, saya: [12, -18, -163], left: [14, -17] }, SETTLE],
      [0.34, { lean: [3, -1], turn: -8 }, 'smooth'],
      [0.62, { lean: [0, 0], turn: -6, feet: [8, -10, -5, 11] }],
    ],
  },
};
