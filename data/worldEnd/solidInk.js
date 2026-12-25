export const SOLID_INK = {
  time: 14.99,
  angles: {
    front: { at: [0, 1.7, 9.6], look: [0, -1.6, -40], roll: -16, fov: 50, cut: 0.5 },
    hero: { at: [3.9, 0.35, 3], look: [-1.1, 0.5, -1.6], roll: 14, fov: 44, cut: 0.34, slab: false },
    eyes: { at: [0, 2.4, -6], look: [0, -14, -160], roll: 3, fov: 25, cut: 0.6, bare: true },
    below: { at: [1.1, -2.6, 5.8], look: [-0.2, 1.4, -5], roll: 20, fov: 66, cut: 0.46, slab: false },
    above: { spot: [0, 40, 34], at: [0.12, 8.4, 2.6], look: [0, 0.4, 0], roll: -24, fov: 66, cut: 0.42, slab: false, change: { uBeams: 0, uHurt: 0.78, uHot: 0.1, uSeam: 0.12, uSunTint: [0.42, 0.38, 0.4] } },
    far: { time: 16.35, at: [62, 40, 300], look: [0, 0, 0], roll: -12, fov: 40, cut: 0.44 },
  },
  change: { uHot: 0.42, uBolt: 1.6, uBeams: 1.6, uSeam: 0.35 },
  held: { gap: 9, change: { uHeld: 1, uBeams: 1.8, uBolt: 0.7 } },
};
