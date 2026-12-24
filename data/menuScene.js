export const MENU_SCENE = {
  seed: 9177,
  parallax: 14,
  ease: 3,
  themes: {
    menu: { sky: ['#090b2a', '#2a2366', '#7d5bb0', '#d79ac4'], star: '#eef0ff', world: ['#8f86dc', '#4b4298'], land: '#6fbfae', halo: '#b9a8ff', ridges: ['#5a4a94', '#3d3375', '#272154', '#141133'], ground: '#0c0a22', rim: '#8a78d8', mote: '#ffe2a0', portal: true, stars: 1 },
    win: { sky: ['#33468a', '#a56f9c', '#f2a77f', '#ffe3ae'], star: '#fff6e0', world: ['#ffe9c4', '#e0a68f'], land: '#f7cf9a', halo: '#fff0c8', ridges: ['#b97f8f', '#8a5c80', '#5a3f6b', '#352848'], ground: '#231a35', rim: '#ffd99a', mote: '#fff3c9', portal: false, stars: 0.25 },
    loss: { sky: ['#05040c', '#170f2b', '#35213f', '#5e3247'], star: '#c9bfe0', world: ['#5b3a55', '#261a33'], land: '#7a3f52', halo: '#a8587a', ridges: ['#33233f', '#241a32', '#171124', '#0c0916'], ground: '#070510', rim: '#7a4a6a', mote: '#c79adf', portal: true, stars: 0.5 },
  },
  stars: { count: 130, minSize: 0.6, maxSize: 2, twinkle: 1.1, floor: 430 },
  comet: { every: 11, life: 0.9, length: 130, travel: 420, width: 2 },
  world: { x: 1130, y: 92, radius: 150, depth: 0.25, spin: 0.01, lands: 9, halo: 1.8 },
  islands: [
    { x: 640, y: 236, size: 50, depth: 0.7, bob: 7, rate: 0.5, seed: 3 },
    { x: 1120, y: 372, size: 46, depth: 0.9, bob: 9, rate: 0.62, seed: 8 },
    { x: 560, y: 370, size: 28, depth: 0.55, bob: 5, rate: 0.8, seed: 14 },
  ],
  ridges: [
    { base: 520, rise: 92, wave: 190, depth: 0.35, phase: 0.4 },
    { base: 568, rise: 70, wave: 140, depth: 0.6, phase: 2.2 },
    { base: 616, rise: 48, wave: 105, depth: 1, phase: 4.1 },
  ],
  castle: { x: 390, y: 498, scale: 1, depth: 0.6, light: '#ffd98a' },
  ground: { base: 660, crest: 74, center: 905, spread: 330, depth: 1.5, tufts: 90 },
  portal: { x: 905, y: 330, radius: 122, depth: 0.8, spin: 0.22, arms: 5, runes: 12, core: '#0d0724', swirl: '#8a5cff', edge: '#cbb2ff', rune: '#efe6ff', glow: '#8a5cff' },
  eyes: { every: 12, open: 5, fade: 0.6, blink: 2.4, blinkTime: 0.14, gap: 34, width: 17, height: 8, follow: 9, color: '#e4d6ff', pupil: '#2a1458' },
  hero: { x: 905, y: 598, scale: 1.05, depth: 1.5, shadow: 0.4, light: 0.35 },
  motes: { count: 34, rise: 16, sway: 18, minSize: 1, maxSize: 2.8, depth: 2 },
  shade: { menu: 0, win: 0, loss: 0.1, page: 0.34 },
  heroOn: ['menu'],
  vignette: 0.5,
};

export const PORTAL_DIVE = { duration: 1.05, zoom: 13, clear: 0.25, flashFrom: 0.62, flash: '#e9deff' };
