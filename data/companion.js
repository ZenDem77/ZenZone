export const COMPANION = {
  radius: 11,
  seed: 5150,
  colors: { body: '#fffaf0', shade: '#d4f2e2', edge: '#7fa595', eye: '#33433f', glow: '#dcfbec', cheek: '#c5ecd8', flake: '#f4fffa' },
  charm: { shell: '#cfd6cf', shellEdge: '#55635c', crack: '#e9fff5', violet: '#a47dff', cord: '#8d7f68' },
  light: { radius: 34, opacity: 0.5 },
  trail: { every: 0.09, life: 1.1, fall: 13, drift: 9, size: [0.8, 2], finalSize: [1.2, 2.8], finalLife: 2 },
  final: { scale: 1.22, wing: { length: 1.7, width: 0.62, rate: 5, swing: 0.32 } },
  follow: { back: 34, lift: 30, bob: { rate: 2.1, amount: 4 }, ease: 5, far: 420, wander: 0.5 },
  combat: { opacity: 0.35, back: 46, lift: 8, ease: 7, fade: 4 },
  nap: { after: 6, yawn: 1.1, x: -17, y: -20 },
  curious: { every: [7, 13], stay: 1.8, reach: 260, speed: 3.4, spot: [70, 150] },
  hide: { legend: 700, back: 27, lift: 6 },
  gate: { near: 250, shake: 1.3 },
  hop: { gap: 4, time: 0.45, height: 20, sparks: { count: 7, speed: 85, size: 2.4, duration: 0.45 } },
  spin: { time: 1.4, radius: 40, turns: 2 },
  droop: { below: 0.3, back: 24, lift: 22 },
  rest: { x: 34, y: 14 },
  sad: { ahead: 46, lift: 20 },
  fallen: { x: 26, y: 6, ease: 1.4 },
  greet: { time: 3.2, lift: 40 },
  point: { every: 20, time: 2, lean: 44 },
  dread: { whimper: 11 },
  laugh: { gap: 90, chance: 0.4, face: 1.5 },
  blink: { period: 3.7, duration: 0.13 },
};

export const CHARM_SPOT = {
  distance: [500, 800],
  clearance: 40,
  tries: 160,
  touch: 34,
  chime: { reach: 700, every: 3.2 },
  entrance: { reach: 460, speed: 900 },
  size: 12,
  light: { color: '#dcfbec', opacity: 0.55, radius: 44 },
};

export const CHARM_WAKE = {
  duration: 4,
  zoom: 1.75,
  zoomTime: 0.8,
  lift: { at: 0.2, time: 0.8, height: 46 },
  crack: { at: 1, time: 0.5 },
  tumble: { at: 1.45, time: 0.6, height: 24 },
  yawn: 2.2,
  open: 2.75,
  hop: 3.25,
  end: 0.5,
};

export const BOND = {
  newsDelay: 3.4,
  points: { waypoint: 1, camp: 1, legend: 1, dungeon: 2, quest: 2, keepsake: 3, zen: 8 },
  ranks: [{ id: 'stranger', at: 0 }, { id: 'friend', at: 10 }, { id: 'partner', at: 30 }, { id: 'soulbound', at: 70 }],
};

export const HELP = {
  pickup: [325, 325, 400, 400],
  campfire: { base: 0.5, ranks: [0.6, 0.6, 0.65, 0.65] },
  point: [1500, 1500, 2000, 2000],
};

export const COMPANION_VIEW = {
  portrait: { x: 74, y: 112, scale: 3.1, wash: 62 },
  name: { x: 158, y: 86, size: 24 },
  rank: { y: 112 },
  bar: { y: 126, height: 12, note: 158, reach: 6 },
  help: { titleY: 214, y: 240, row: 24 },
  charm: { titleY: 336, y: 372, x: 24, textX: 58, size: 15, button: { width: 150, height: 34 } },
  shelf: { titleY: 432, y: 474, radius: 17, plank: 26, reach: 26 },
  tooltip: { width: 270, padding: 12, line: 19 },
  menu: { x: 74, y: -58, scale: 1.35 },
  card: { x: 32, y: -30, scale: 0.72 },
  icons: { y: 172, radius: 8, gap: 23 },
};

export const MENDING = { cost: 1 };
