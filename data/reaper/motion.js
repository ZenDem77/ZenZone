export const REAPER_POSES = {
  home: { lean: [1, 0], turn: 10, long: 1, wide: 1, grip: [-4, 25], pole: 158, rise: 0.1, edge: 1, feet: [7, -11, -6, 11], tip: 0, left: [15, -14], both: 0 },
  ready: { lean: [3, 0], turn: 18, long: 1, wide: 1, grip: [6, 27], pole: 122, rise: 0.15, edge: 1, feet: [-7, -13, 12, 10], tip: 0, left: [12, -8], both: 1 },
  wild: { lean: [7, 0], turn: 24, long: 1.05, wide: 1.02, grip: [2, 29], pole: 138, rise: 0.05, edge: 1, feet: [-12, -15, 16, 13], tip: -2, left: [16, -10], both: 0.7 },
};

const SNAP = 'in';
const SETTLE = 'out';

const swingOut = (over = {}) => ({
  hit: 0.1,
  length: 0.56,
  keys: [
    [0.05, { turn: 74, lean: [-5, 4], grip: [-10, 28], pole: 172, rise: 0, edge: 1, both: 1, feet: [-10, -14, 12, 10] }, SNAP],
    [0.075, { turn: 20, lean: [6, 0], grip: [24, 20], pole: 84, long: 1.06, wide: 0.95 }, 'line'],
    [0.1, { turn: -46, lean: [12, -5], grip: [26, -14], pole: -46, feet: [18, -11, -13, 12] }, SETTLE],
    [0.17, { turn: -72, lean: [13, -8], grip: [10, -28], pole: -112, long: 1, wide: 1, tip: 3 }, 'hold'],
    [0.22, {}, 'smooth'],
    [0.56, { turn: -40, lean: [4, -2], grip: [6, -26], pole: -132, tip: 0, feet: [13, -10, -9, 12] }],
  ],
  ...over,
});

const swingBack = (over = {}) => ({
  hit: 0.1,
  length: 0.56,
  keys: [
    [0.05, { turn: -82, lean: [-4, -5], grip: [-8, -30], pole: -168, rise: 0, edge: -1, both: 1, feet: [14, -11, -10, 12] }, SNAP],
    [0.075, { turn: -20, lean: [7, 0], grip: [24, -18], pole: -80, long: 1.06, wide: 0.95 }, 'line'],
    [0.1, { turn: 48, lean: [13, 5], grip: [27, 15], pole: 48, feet: [-16, -12, 20, 10] }, SETTLE],
    [0.17, { turn: 76, lean: [14, 8], grip: [10, 30], pole: 118, long: 1, wide: 1, tip: -3 }, 'hold'],
    [0.22, {}, 'smooth'],
    [0.56, { turn: 34, lean: [4, 2], grip: [5, 28], pole: 136, edge: 1, tip: 0, feet: [-9, -13, 13, 10] }],
  ],
  ...over,
});

const spin = (turns, length) => ({
  hit: 0.13,
  length,
  keys: [
    [0.05, { turn: 68, lean: [-6, 2], grip: [-10, 26], pole: 150, rise: 0, edge: -1, both: 1, long: 0.93, wide: 1.1, feet: [-13, -12, 14, 10] }, SNAP],
    [0.09, { turn: -120, lean: [2, 0], grip: [18, -22], pole: -60, feet: [12, 12, -12, -12] }, 'line'],
    [0.13, { turn: -260 - (turns - 1) * 360, lean: [8, 0], grip: [24, 16], pole: -300 - (turns - 1) * 360, long: 0.96, wide: 1.08, feet: [-14, -14, 18, 10] }, SETTLE],
    [0.21, { turn: -330 - (turns - 1) * 360, lean: [6, 6], grip: [4, 30], pole: -420 - (turns - 1) * 360, tip: -5 }, 'hold'],
    [0.29, { long: 1, wide: 1 }, 'smooth'],
    [length, { turn: -342 - (turns - 1) * 360, lean: [2, 0], grip: [5, 27], pole: -238 - (turns - 1) * 360, tip: 0, feet: [-7, -13, 12, 10] }],
  ],
});

export const REAPER_MOTION = {
  swing1: { from: 'ready', ...swingOut() },
  swing2: { from: 'ready', ...swingBack() },
  swing3: { from: 'ready', ...spin(1, 0.72) },
  wildSwing1: {
    from: 'wild',
    ...swingOut({
      keys: [
        [0.05, { turn: 118, lean: [-12, 8], grip: [-16, 30], pole: 206, rise: 0, edge: 1, both: 1, long: 0.9, wide: 1.12, feet: [-16, -18, 18, 12], tip: -7 }, SNAP],
        [0.075, { turn: 24, lean: [12, 0], grip: [32, 20], pole: 84, long: 1.22, wide: 0.86 }, 'line'],
        [0.1, { turn: -70, lean: [21, -8], grip: [32, -18], pole: -62, feet: [28, -12, -22, 14] }, SETTLE],
        [0.18, { turn: -118, lean: [20, -14], grip: [6, -34], pole: -146, long: 1.04, wide: 1, tip: 6 }, 'hold'],
        [0.24, {}, 'smooth'],
        [0.56, { turn: -58, lean: [8, -3], grip: [2, -30], pole: -152, tip: -3, feet: [18, -13, -14, 14] }],
      ],
    }),
  },
  wildSwing2: {
    from: 'wild',
    ...swingBack({
      keys: [
        [0.05, { turn: -124, lean: [-11, -8], grip: [-15, -32], pole: -204, rise: 0, edge: -1, both: 1, long: 0.9, wide: 1.12, feet: [20, -13, -17, 15], tip: 7 }, SNAP],
        [0.075, { turn: -24, lean: [13, 0], grip: [32, -20], pole: -82, long: 1.22, wide: 0.86 }, 'line'],
        [0.1, { turn: 72, lean: [22, 8], grip: [33, 19], pole: 64, feet: [-23, -14, 29, 11] }, SETTLE],
        [0.18, { turn: 122, lean: [21, 14], grip: [6, 36], pole: 150, long: 1.04, wide: 1, tip: -6 }, 'hold'],
        [0.24, {}, 'smooth'],
        [0.56, { turn: 48, lean: [8, 3], grip: [2, 30], pole: 146, edge: 1, tip: -3, feet: [-13, -15, 17, 12] }],
      ],
    }),
  },
  wildSwing3: { from: 'wild', ...spin(2, 0.8) },
  pounce: {
    from: 'ready',
    hit: 0.16,
    length: 0.6,
    keys: [
      [0.03, { turn: 50, lean: [-4, 0], grip: [-18, 24], pole: 176, rise: 0, edge: 1, both: 1, long: 1.28, wide: 0.8, feet: [-20, -9, 18, 7] }, 'line'],
      [0.12, { turn: 66, lean: [8, 0], grip: [-14, 27], pole: 168 }, SNAP],
      [0.16, { turn: -38, lean: [15, -3], grip: [30, -8], pole: -30, long: 1.1, wide: 0.93, feet: [-22, -13, 25, 9] }, SETTLE],
      [0.23, { turn: -60, lean: [15, -5], grip: [14, -26], pole: -96, long: 1, wide: 1, tip: 4 }, 'hold'],
      [0.28, {}, 'smooth'],
      [0.6, { turn: -34, lean: [4, -1], grip: [6, -25], pole: -128, tip: 0, feet: [13, -10, -9, 12] }],
    ],
  },
  wildPounce: {
    from: 'wild',
    hit: 0.16,
    length: 0.62,
    keys: [
      [0.03, { turn: 16, lean: [10, 0], grip: [-30, 16], pole: 184, rise: 0, edge: 1, both: 0, left: [34, -14], long: 1.42, wide: 0.72, feet: [-34, -12, -12, 12], tip: 7 }, 'line'],
      [0.075, { left: [20, -20], feet: [-14, -13, -34, 11] }, 'line'],
      [0.12, { turn: 40, left: [36, -12], feet: [-34, -12, -10, 12] }, SNAP],
      [0.16, { turn: -58, lean: [22, -4], grip: [34, -10], pole: -34, both: 1, long: 1.14, wide: 0.9, feet: [-26, -15, 30, 10] }, SETTLE],
      [0.24, { turn: -96, lean: [20, -9], grip: [10, -32], pole: -126, long: 1, wide: 1, tip: -4 }, 'hold'],
      [0.3, {}, 'smooth'],
      [0.62, { turn: -50, lean: [7, -2], grip: [3, -29], pole: -146, feet: [17, -13, -13, 14] }],
    ],
  },
  carve: {
    from: 'ready',
    hit: 0.09,
    length: 0.48,
    keys: [
      [0.04, { turn: -48, lean: [-5, -3], grip: [2, -26], pole: -118, rise: 0, edge: -1, both: 1, long: 0.92, wide: 1.08, tip: -3 }, SNAP],
      [0.09, { turn: 34, lean: [13, 4], grip: [33, 6], pole: 34, rise: 0.2, long: 1.1, wide: 0.94, feet: [-14, -12, 21, 10] }, SETTLE],
      [0.15, { turn: 50, lean: [13, 6], grip: [20, 22], pole: 78, long: 1, wide: 1, tip: 3 }, 'hold'],
      [0.48, { turn: 38, lean: [6, 3], grip: [11, 27], pole: 112, rise: 0, tip: 0 }],
    ],
  },
  wound1: {
    from: 'ready',
    hit: 0.1,
    length: 0.52,
    keys: [
      [0.045, { turn: 60, lean: [-7, 5], grip: [-4, 32], pole: 138, rise: 0.5, edge: 1, both: 1, long: 0.95, wide: 1.06 }, SNAP],
      [0.07, { turn: 14, lean: [7, 1], grip: [28, 18], pole: 60, rise: 0.25 }, 'line'],
      [0.1, { turn: -40, lean: [16, -4], grip: [32, -12], pole: -58, rise: 0, long: 1.08, wide: 0.95, feet: [20, -12, -15, 12] }, SETTLE],
      [0.16, { turn: -56, lean: [16, -6], grip: [22, -26], pole: -102 }, 'hold'],
      [0.52, { turn: -44, lean: [7, -3], grip: [14, -27], pole: -116, long: 1, wide: 1 }],
    ],
  },
  wound2: {
    from: 'ready',
    hit: 0.12,
    length: 0.66,
    keys: [
      [0.055, { turn: -92, lean: [-9, -6], grip: [-6, -32], pole: -176, rise: 0.4, edge: -1, both: 1, long: 0.94, wide: 1.08, tip: -4 }, SNAP],
      [0.085, { turn: -26, lean: [10, 0], grip: [28, -16], pole: -70, rise: 0.2 }, 'line'],
      [0.12, { turn: 58, lean: [21, 5], grip: [34, 14], pole: 42, rise: 0, long: 1.14, wide: 0.92, feet: [-20, -13, 29, 9] }, SETTLE],
      [0.2, { turn: 92, lean: [20, 9], grip: [8, 34], pole: 124, tip: 5 }, 'hold'],
      [0.28, { long: 1, wide: 1 }, 'smooth'],
      [0.66, { turn: 26, lean: [4, 1], grip: [5, 28], pole: 134, edge: 1, tip: 0, feet: [-8, -13, 13, 10] }],
    ],
  },
  butchery1: {
    from: 'ready',
    hit: 0.1,
    length: 0.5,
    keys: [
      [0.045, { turn: -70, lean: [-6, -4], grip: [-10, -28], pole: -150, rise: 0, edge: -1, both: 1 }, SNAP],
      [0.1, { turn: 40, lean: [15, 3], grip: [31, 10], pole: 24, long: 1.1, wide: 0.94, feet: [-17, -12, 24, 9] }, SETTLE],
      [0.17, { turn: 66, lean: [16, 6], grip: [18, 26], pole: 88, long: 1, wide: 1 }, 'hold'],
      [0.5, { turn: 58, lean: [9, 4], grip: [12, 28], pole: 104 }],
    ],
  },
  butchery2: {
    from: 'ready',
    hit: 0.1,
    length: 0.5,
    keys: [
      [0.045, { turn: 96, lean: [-5, 6], grip: [-10, 31], pole: 186, rise: 0, edge: 1, both: 1 }, SNAP],
      [0.1, { turn: -44, lean: [17, -4], grip: [32, -10], pole: -40, long: 1.12, wide: 0.93, feet: [24, -12, -18, 12] }, SETTLE],
      [0.17, { turn: -76, lean: [17, -8], grip: [14, -29], pole: -112, long: 1, wide: 1, tip: 4 }, 'hold'],
      [0.5, { turn: -64, lean: [8, -4], grip: [6, -29], pole: -128 }],
    ],
  },
  butchery3: {
    from: 'ready',
    hit: 0.15,
    length: 0.86,
    keys: [
      [0.08, { turn: -34, lean: [-12, 0], grip: [-16, -8], pole: -172, rise: 0.8, edge: 1, both: 1, long: 0.88, wide: 1.14, tip: -7, feet: [-13, -15, 6, 13] }, SNAP],
      [0.115, { turn: -8, lean: [12, 0], grip: [20, -6], pole: -22, rise: 0.6 }, 'line'],
      [0.15, { turn: 20, lean: [27, 2], grip: [42, 4], pole: 6, rise: 0, long: 1.2, wide: 0.88, feet: [-26, -14, 35, 9], tip: 4 }, SETTLE],
      [0.26, { turn: 26, lean: [27, 3], grip: [40, 7], pole: 12, long: 1.04, wide: 1 }, 'hold'],
      [0.38, {}, 'smooth'],
      [0.86, { turn: 18, lean: [3, 0], grip: [6, 27], pole: 124, tip: 0, feet: [-7, -13, 12, 10] }],
    ],
  },
  wildButchery1: {
    from: 'wild',
    hit: 0.1,
    length: 0.5,
    keys: [
      [0.045, { turn: 84, lean: [-14, 8], grip: [-14, 34], pole: 160, rise: 0, edge: -1, both: 1, long: 0.86, wide: 1.16, tip: 7, feet: [-20, -18, 15, 14] }, SNAP],
      [0.1, { turn: -66, lean: [24, -6], grip: [36, -14], pole: -30, rise: 0.55, long: 1.24, wide: 0.86, feet: [30, -13, -24, 14] }, SETTLE],
      [0.17, { turn: -110, lean: [20, -12], grip: [12, -34], pole: -120, rise: 0.75, long: 1, wide: 1, tip: -6 }, 'hold'],
      [0.5, { turn: -84, lean: [6, -5], grip: [-6, -30], pole: -160, rise: 0.8 }],
    ],
  },
  wildButchery2: {
    from: 'wild',
    hit: 0.1,
    length: 0.5,
    keys: [
      [0.045, { turn: -16, lean: [-14, 0], grip: [-18, -4], pole: 178, rise: 0.9, edge: 1, both: 1, long: 0.84, wide: 1.18, tip: -8 }, SNAP],
      [0.1, { turn: 10, lean: [28, 0], grip: [43, 0], pole: 0, rise: 0, long: 1.3, wide: 0.82, feet: [-28, -15, 34, 11] }, SETTLE],
      [0.18, { lean: [28, 2], grip: [41, 4], pole: 8, long: 1.06, wide: 1 }, 'hold'],
      [0.5, { turn: 20, lean: [12, 2], grip: [24, 18], pole: 60 }],
    ],
  },
  wildButchery3: {
    from: 'wild',
    hit: 0.15,
    length: 0.96,
    keys: [
      [0.07, { turn: -200, lean: [-6, 0], grip: [-4, -20], pole: -260, rise: 0.95, edge: 1, both: 1, long: 0.8, wide: 0.8, tip: -8, feet: [-6, -8, 6, 8] }, 'line'],
      [0.115, { turn: -340, lean: [14, 0], grip: [16, -6], pole: -378, rise: 0.8, long: 1.16, wide: 1.16 }, 'line'],
      [0.15, { turn: -352, lean: [32, 2], grip: [46, 2], pole: -358, rise: 0, long: 1.32, wide: 0.86, feet: [-34, -18, 38, 12], tip: 7 }, SETTLE],
      [0.3, { turn: -346, lean: [31, 3], grip: [44, 5], pole: -352, long: 1.06, wide: 1.02 }, 'hold'],
      [0.46, {}, 'smooth'],
      [0.96, { turn: -336, lean: [7, 0], grip: [2, 29], pole: -222, tip: -2, feet: [-12, -15, 16, 13] }],
    ],
  },
  hook: {
    from: 'ready',
    hit: 0.02,
    locks: 0.26,
    length: 0.62,
    keys: [
      [0.02, { turn: -30, lean: [6, 0], grip: [30, -8], pole: -12, rise: 0, edge: 1, both: 1, long: 1.1, wide: 0.94 }, SNAP],
      [0.1, { turn: 70, lean: [-6, 5], grip: [22, 20], pole: 80, feet: [10, -14, -10, 14] }, 'line'],
      [0.24, { turn: 176, lean: [-4, -4], grip: [-12, 28], pole: 176, feet: [-12, 14, 12, -13] }, SETTLE],
      [0.32, { turn: 196, lean: [2, -5], grip: [-18, 24], pole: 204, long: 1, wide: 1, tip: -5 }, 'smooth'],
      [0.62, { turn: 378, lean: [3, 0], grip: [6, 27], pole: 482, tip: 0, feet: [-7, -13, 12, 10] }],
    ],
  },
  charge: {
    from: 'ready',
    length: 0.16,
    ends: 'charge',
    keys: [[0.16, { turn: 54, lean: [-6, 3], grip: [-12, 27], pole: 178, rise: 0, edge: 1, both: 1, long: 0.93, wide: 1.09, tip: -6, feet: [-17, -15, 15, 11] }]],
  },
  guard: {
    from: 'ready',
    length: 0.06,
    ends: 'guard',
    keys: [[0.06, { turn: 6, lean: [-4, 0], grip: [27, 6], pole: 78, rise: 0, edge: -1, both: 1, long: 0.97, wide: 1.05, feet: [6, -14, -9, 13] }]],
  },
  drinkLand: {
    from: 'ready',
    hit: 0,
    locks: 0.24,
    length: 0.78,
    keys: [
      [0.001, { turn: 88, lean: [8, 0], grip: [-16, 28], pole: 196, rise: 0, edge: 1, both: 1, long: 1.26, wide: 0.86, feet: [-28, -16, 26, 12], tip: 6 }, SETTLE],
      [0.1, { turn: 96, lean: [3, 3], grip: [-20, 26], pole: 206, long: 0.86, wide: 1.14 }, 'hold'],
      [0.26, { tip: 2 }, 'smooth'],
      [0.44, { long: 1, wide: 1, tip: -7 }, 'smooth'],
      [0.78, { turn: 24, lean: [3, 0], grip: [4, 27], pole: 132, tip: 0, feet: [-7, -13, 12, 10] }],
    ],
  },
  dash: {
    from: 'ready',
    locks: 0.13,
    length: 0.26,
    keys: [
      [0.03, { turn: 30, lean: [11, 0], grip: [-22, 20], pole: 176, rise: 0, edge: 1, both: 0.3, left: [8, -20], feet: [-19, -10, 19, 8] }, 'hold'],
      [0.13, {}, 'smooth'],
      [0.26, { turn: 18, lean: [2, 0], grip: [4, 27], pole: 128, both: 1, feet: [-6, -12, 11, 10] }],
    ],
  },
};

export const REAPER_TEMPO = { turn: 20, relax: 10, stride: 27, look: 1.15, follow: 0.07, sway: { rate: 1.7, lean: 2.4, turn: 0.07 }, laugh: { rate: 27, lean: 1.5, back: 5 }, calm: 2.6 };
