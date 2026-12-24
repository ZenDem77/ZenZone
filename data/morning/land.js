export const LAND = {
  seed: 7717,
  noise: 64,
  slopes: [{ from: 14, to: 48, drop: 8.5 }, { from: 52, to: 190, drop: 30 }],
  rolls: { from: 48, to: 210, high: 15, wide: 62 },
  bumps: { from: 10, to: 60, high: 1.1, wide: 13 },
  peaks: { from: 380, to: 1000, high: 170, wide: 210 },
  behind: { from: 14, to: 210, high: 44, wide: 44, rough: 40 },
  river: { from: 85, to: 700, sway: [[46, 0.016, 0.4], [21, 0.041, 2]], across: -14, width: [5, 0.02], deep: 5 },
  snow: { near: [55, 120], side: [-0.05, 0.4] },
  desert: [0.2, 0.52],
  towns: [
    { at: [-84, -240], homes: 17, spread: 24, size: [3, 4.6], roof: '#8b4a3c' },
    { at: [74, -262], homes: 14, spread: 22, size: [3, 4.4], roof: '#dbe6f2' },
    { at: [-232, -350], homes: 16, spread: 34, size: [4.4, 6.4], roof: '#d9a560' },
  ],
  trees: { count: 520, near: 26, far: 330, wide: 0.95, size: [2, 4.4], clear: 7, behind: { count: 90, near: 12, far: 90, wide: 1.6 } },
};
