const RICH = { blades: 1, rich: true, detail: 1, lines: true, blur: true, beams: true, mirror: true };

export const MOONLESS_LOOK = {
  units: { rays: 12, streak: 13, mirror: 14, wound: 15 },
  wound: 1024,
  levels: [
    { ...RICH, size: 1.5, shade: 2048, limit: 0.0125 },
    { ...RICH, size: 1.25, shade: 2048, limit: 0.0135 },
    { ...RICH, size: 1, shade: 1024, limit: 0.0145 },
    { ...RICH, size: 1, shade: 1024, detail: 0, lines: false, limit: 0.015 },
    { ...RICH, size: 1, shade: 1024, detail: 0, lines: false, blur: false, limit: 0.0155 },
    { ...RICH, size: 1, shade: 1024, detail: 0, lines: false, blur: false, beams: false, limit: 0.016 },
    { size: 1, shade: 1024, blades: 0.5, rich: false, detail: 0, lines: false, blur: false, beams: false, mirror: false, limit: 0.018 },
    { size: 0.667, shade: 1024, blades: 0.35, rich: false, detail: 0, lines: false, blur: false, beams: false, mirror: false, limit: 0.02 },
  ],
  mirror: { share: 0.5, lift: 0.5, strength: 0.94 },
  motion: { shutter: 0.011, most: 0.032 },
  lines: { reach: 0.82 },
  feet: { high: 0.9, wide: 0.8 },
  trial: { count: 12, near: 130, step: 95, fan: { wide: 4, angle: 1.6 }, body: { radius: 24, sides: 5, color: '#6a4bd0' } },
  body: {
    each: 1,
    shape: { steps: 40, bevel: 0.2, thick: 0.18, rim: 20, blank: 0.62 },
    cut: { steep: 0.56, tilt: 0.5 },
    closing: { gap: 0.09, life: 0.62 },
    fall: { pull: 11, bounce: 0.24, grip: 0.45, heft: 0.24, soft: 0.6, calm: 1.4, sink: 0.7, thud: 0.8, gap: 0.12, leastSlope: 0.3, wait: 0.24, open: 0.07, opening: 0.06, reach: 0.3, tip: 3.4, topple: 3.2, recoil: 0.5, follow: 0.12, inset: 0.86, brink: 0.4, step: 1 / 240 },
  },
};
