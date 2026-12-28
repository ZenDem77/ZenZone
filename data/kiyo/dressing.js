export const LAKE_DRESSING = {
  abyss: {
    steps: 26, from: 46, to: 330, opacity: 0.13, shades: ['#2b6d86', '#1f586f', '#17475c', '#113a4d', '#0d3042'],
    veil: { color: '#071d2b', opacity: 0.34, inner: 0.1, middle: 0.5, share: 0.68 },
    ledge: { color: '#0b2a3c', opacity: 0.4, line: 5, wobble: 7, at: [62, 128, 205] },
  },
  trunks: {
    wood: '#39363c', dark: '#1d1c22', light: '#6d6a72', wet: '#0f3247', wetOpacity: 0.25, soak: [14, 34, 58, 86], shadow: '#04121f',
    list: [
      { angle: 2.18, out: 34, turn: 0.35, length: 250, width: 22, branches: [[0.42, 0.8, 58], [0.6, -0.9, 74], [0.78, 0.6, 40]] },
      { angle: 2.36, out: -40, turn: -0.5, length: 190, width: 17, branches: [[0.5, -0.8, 46], [0.7, 0.9, 52]] },
      { angle: -2.5, out: 22, turn: -0.4, length: 230, width: 20, branches: [[0.36, 0.9, 62], [0.58, -0.7, 50], [0.8, 0.7, 34]] },
      { angle: 0.9, out: 26, turn: 0.55, length: 200, width: 18, branches: [[0.46, -0.9, 56], [0.68, 0.8, 44]] },
    ],
  },
  bones: { angle: 2.86, inset: 74, turn: 1.25, ribs: 8, gap: 21, reach: 60, line: 6, color: '#c9cfc4', shade: '#5d6a6a', opacity: 0.62, skull: 24 },
  shed: {
    angle: 5.84, out: 94, turn: -2, length: 640, step: 16, width: 58, sway: 34, wave: 260, curl: 0.0016,
    fill: '#cfc9b4', fold: '#8f8a78', line: '#a8a28e', light: '#f1ecd9', shadow: '#0b1420', opacity: 0.72, holes: 5, seed: 77,
    bands: [[1, 0.62, 'fold', 0.5], [1, 0.82, 'fold', 0.45], [-1, -0.84, 'fold', 0.4], [-0.7, -0.34, 'light', 0.32]],
  },
  fresh: {
    angle: 0.88, out: 122, turn: -1, length: 700, step: 16, width: 64, sway: 40, wave: 280, curl: -0.0016,
    fill: '#b9c2b2', fold: '#4f5f5c', line: '#6f7f78', light: '#eef8ee', shadow: '#0b1420', opacity: 0.8, holes: 0, seed: 78, margin: 90,
    bands: [[1, 0.55, 'fold', 0.45], [1, 0.78, 'fold', 0.5], [-1, -0.8, 'fold', 0.45], [-0.72, -0.3, 'light', 0.4], [-0.6, -0.46, 'light', 0.55]],
  },
};
