export const SERPENT = {
  paint: { size: 512, reach: 1.9 },
  head: {
    around: 44, steps: 4, square: 0.72, lip: 0.07, rim: 3, ridge: { high: 0.12, wide: 0.1, from: [1.06, 0.24], to: [-0.12, 0.64] }, socket: 0.07,
    sections: [
      [-1.46, 0.02, 0.02], [-1.42, 0.4, 0.32], [-1.2, 0.66, 0.5], [-1, 0.9, 0.61], [-0.8, 1.03, 0.67], [-0.62, 1.06, 0.69], [-0.3, 1.02, 0.68], [0, 0.92, 0.63], [0.25, 0.82, 0.56], [0.5, 0.72, 0.49],
      [0.8, 0.63, 0.43], [1.1, 0.56, 0.39], [1.35, 0.46, 0.34], [1.52, 0.34, 0.28], [1.64, 0.2, 0.2], [1.72, 0.01, 0.1],
    ],
  },
  jaw: {
    around: 30, steps: 3, square: 0.8, hinge: [-0.62, -0.02], open: 0.6, lift: 0.26,
    sections: [[-1.3, 0.02, 0.02], [-1.2, 0.5, 0.3], [-0.8, 0.92, 0.46], [-0.4, 0.93, 0.46], [0, 0.82, 0.4], [0.5, 0.64, 0.33], [1, 0.5, 0.27], [1.35, 0.38, 0.2], [1.52, 0.24, 0.13], [1.62, 0.01, 0.04]],
  },
  gullet: { at: [-0.72, -0.1, 0], size: [0.5, 0.42, 0.84], around: 20 },
  fangs: {
    sides: 7, fold: 1.45,
    upper: [{ at: [1.16, -0.04, 0.33], long: 0.62, wide: 0.075, back: 0.22 }, { at: [0.84, -0.04, 0.46], long: 0.28, wide: 0.05, back: 0.1 }],
    lower: [{ at: [1.32, 0, 0.26], long: 0.26, wide: 0.05, back: 0.06 }, { at: [1, 0, 0.38], long: 0.18, wide: 0.04, back: 0.05 }],
  },
  neck: { around: 22, steps: 3, stations: 14, flat: 0.94, slim: 0.74 },
  rise: { high: 3, back: 0.6, base: 5.9, arch: 1.9, bulge: 0.75, bend: 0.78, under: 3, look: 0.86, most: 0.7 },
  life: { sway: 0.26, rate: 1.5, roll: 0.05, breath: 0.12, calm: 0.1, hiss: 0.8, rear: 0.7, lift: 0.3, lean: 0.5 },
  flinch: { life: 0.75, back: 1.7, up: 0.7, pitch: 0.55, gape: 1 },
  spot: { high: 1.1, size: 2 },
  colors: { skin: '#0b1119', high: '#2c4052', belly: '#33465a', line: '#010204', ember: '#ff2a12', core: '#ffc861', slit: '#060000', gum: '#4a0c16', throat: '#120206', fang: '#f3ead6', foam: '#cfe9f2' },
};
