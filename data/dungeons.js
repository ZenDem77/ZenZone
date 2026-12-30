export const DUNGEON_RANKS = {
  C: { name: 'C', portal: 'rankC', color: '#6fd6b0', rooms: 4, budget: 6, levelOffset: 0, levels: [10, 45], chestLegends: 2 },
  B: { name: 'B', portal: 'rankB', color: '#7fb8ff', rooms: 4, budget: 7, levelOffset: 1, levels: [30, 60], chestLegends: 2.5 },
  A: { name: 'A', portal: 'rankA', color: '#cf9dff', rooms: 5, budget: 9, levels: [75, 75], chestLegends: 3, crystal: 'octaCrystal' },
  S: { name: 'S', portal: 'rankS', color: '#ffae70', rooms: 6, budget: 11, levels: [90, 90], chestLegends: 4, crystal: 'pentaCrystal' },
};

export const GATE_RULES = {
  difficulties: {
    2: { slots: 1, ranks: { C: 0.55, B: 0.45 }, from: { B: 28 } },
    3: { slots: 5, ranks: { B: 0.4, A: 0.25, S: 0.35 }, always: 'A', from: { A: 70, S: 80 } },
  },
  respawn: 240,
  retry: 1,
  radius: 60,
  clearance: 90,
  scenery: { side: 150, above: 170, below: 80 },
  playerDistance: 700,
  gateDistance: 1300,
  dwell: { reach: 44, time: 0.8 },
  cardReach: 240,
  exitOffset: 80,
};

export const STORY_GATE = {
  rank: 'S',
  levelOffset: 5,
  levels: [75, 100],
  portal: 'story',
  distance: [800, 1700],
  floors: [['elite'], ['echo'], ['echo'], ['rest'], ['echo'], ['rest']],
  themes: ['violet', 'amber', 'violet', 'violet', 'frost', 'dune', 'dune'],
  echo: { hp: 0.6, rank: 'B', blessings: 2 },
};

export const DUNGEON_RULES = {
  expBonus: 1.2,
  lowGate: { grace: 5, perLevel: 0.04, least: 0.5 },
  bossLevelBonus: 2,
  enemyDelay: 0.8,
  entryGuard: 0.8,
  eliteBudgetShare: 0.45,
  captiveBudgetShare: 0.8,
  treasureLegends: 1,
  chestPieces: 14,
  restHeal: 0.5,
  touch: 54,
  exit: { delay: 0.8, opens: 0.7 },
  pickDelay: 0.8,
  fade: 0.4,
  spawnClear: { fromBottom: 420, wall: 90, gap: 34, tries: 80 },
  minions: { throwDistance: 90, throwDuration: 0.3, throwEase: 3, delay: 0.45 },
};

export const ENEMY_COSTS = {
  common: { cost: 1, weight: 3, ranks: ['C', 'B', 'A', 'S'] },
  elite: { cost: 2, weight: 2, ranks: ['C', 'B', 'A', 'S'] },
  shieldbearer: { cost: 2, weight: 2, ranks: ['C', 'B', 'A', 'S'] },
  bomber: { cost: 1.5, weight: 2, ranks: ['C', 'B', 'A', 'S'] },
  splitter: { cost: 2, weight: 2, ranks: ['C', 'B', 'A', 'S'] },
  mender: { cost: 2, weight: 1.6, ranks: ['B', 'A', 'S'], limit: 1 },
  burrower: { cost: 2.5, weight: 1.6, ranks: ['B', 'A', 'S'], limit: 2 },
  summoner: { cost: 3, weight: 1.4, ranks: ['A', 'S'], limit: 1 },
};

const BLADES = [
  { type: 'line', points: [[-0.75, -0.75], [0.55, 0.55]] },
  { type: 'line', points: [[0.75, -0.75], [-0.55, 0.55]] },
  { type: 'line', points: [[0.2, 0.75], [0.75, 0.2]] },
  { type: 'line', points: [[-0.2, 0.75], [-0.75, 0.2]] },
];
const SKULL = [{ type: 'line', points: [[-0.4, 0.45], [-0.75, 0.15], [-0.75, -0.45], [-0.4, -0.85], [0.4, -0.85], [0.75, -0.45], [0.75, 0.15], [0.4, 0.45], [0.4, 0.85], [-0.4, 0.85], [-0.4, 0.45]] }, { type: 'circle', cx: -0.3, cy: -0.15, r: 0.17, fill: true }, { type: 'circle', cx: 0.3, cy: -0.15, r: 0.17, fill: true }, { type: 'line', points: [[0, 0.5], [0, 0.85]] }];
const CHEST = [
  { type: 'line', points: [[-0.75, 0.65], [-0.75, -0.2], [-0.5, -0.6], [0.5, -0.6], [0.75, -0.2], [0.75, 0.65], [-0.75, 0.65]] },
  { type: 'line', points: [[-0.75, 0], [0.75, 0]] },
  { type: 'circle', cx: 0, cy: 0.12, r: 0.16, fill: true },
];
const DROPLET = [{ type: 'fill', points: [[0, -0.9], [0.5, -0.05], [0.55, 0.4], [0.3, 0.75], [0, 0.85], [-0.3, 0.75], [-0.55, 0.4], [-0.5, -0.05]] }];
const CAGE = [
  { type: 'arc', cx: 0, cy: 0, r: 0.75, start: Math.PI, end: Math.PI * 2 },
  { type: 'line', points: [[-0.75, 0], [-0.75, 0.75], [0.75, 0.75], [0.75, 0]] },
  { type: 'line', points: [[-0.25, -0.7], [-0.25, 0.75]] },
  { type: 'line', points: [[0.25, -0.7], [0.25, 0.75]] },
];
const CROWN = [{ type: 'fill', points: [[-0.8, 0.6], [-0.85, -0.45], [-0.4, 0], [0, -0.75], [0.4, 0], [0.85, -0.45], [0.8, 0.6]] }];

export const ROOM_TYPES = {
  fight: { glyph: BLADES, layouts: ['pillars', 'walls', 'broken', 'open'], name: { standard: 'Fight', simple: 'Fight' } },
  elite: { glyph: SKULL, layouts: ['pillars', 'open'], name: { standard: 'Legend fight', simple: 'Hard fight' } },
  treasure: { glyph: CHEST, layouts: ['corners'], name: { standard: 'Treasure', simple: 'Treasure' } },
  rest: { glyph: DROPLET, layouts: ['corners'], name: { standard: 'Spring', simple: 'Rest' } },
  captive: { glyph: CAGE, layouts: ['corners', 'pillars'], name: { standard: 'Captive', simple: 'Save someone' } },
  boss: { glyph: CROWN, name: { standard: 'Boss', simple: 'Boss' } },
  echo: { glyph: CROWN, name: { standard: 'Echo', simple: 'Boss' } },
};

export const ROOM_POOL = ['fight', 'elite', 'treasure', 'captive'];

export const DUNGEON_ROOM = {
  width: 1440,
  height: 900,
  grade: 'arena',
  spawn: { x: 720, y: 660 },
  exit: { x: 720, y: 812 },
  prize: { x: 720, y: 400 },
  bossSpawn: { x: 720, y: 280 },
  doors: { 1: [720], 2: [500, 940] },
  doorY: 26,
  layouts: {
    open: [],
    corners: [[150, 170, 84, 84], [1206, 170, 84, 84], [150, 610, 84, 84], [1206, 610, 84, 84]],
    pillars: [[320, 250, 90, 90], [1030, 250, 90, 90], [320, 540, 90, 90], [1030, 540, 90, 90]],
    walls: [[380, 300, 72, 250], [988, 300, 72, 250]],
    broken: [[610, 330, 220, 74], [210, 480, 170, 74], [1060, 480, 170, 74]],
  },
};

export const DUNGEON_THEMES = {
  amber: { name: 'Hollow of Falling Leaves', boss: 'matt', arena: 'pillars', floor: '#8b7767', floorAlt: '#7f6b5d', seam: '#5e4c44', wall: '#4a3638', wallTop: '#6b4f49', trim: '#c98f5f', glow: '#ffc27d', mote: '#ffdba8', rock: '#1d1417', runner: '#6f3f3c' },
  violet: { name: 'Vault of the Quiet Moon', boss: 'qyrie', arena: 'open', floor: '#767296', floorAlt: '#6a6689', seam: '#4b4769', wall: '#2f2b4e', wallTop: '#4a4576', trim: '#9f8fe0', glow: '#b7a4ff', mote: '#dcd2ff', rock: '#100d22', runner: '#46407c' },
  frost: { name: 'Frozen Reliquary', boss: 'terence', arena: 'open', floor: '#8ea3b5', floorAlt: '#8197aa', seam: '#5f7489', wall: '#33465f', wallTop: '#577089', trim: '#bfe6f5', glow: '#a9e8ff', mote: '#eafaff', rock: '#101a28', runner: '#4a6c8c' },
  dune: { name: 'Sunken Sun Temple', boss: 'frank', arena: 'corners', floor: '#a08c70', floorAlt: '#937f64', seam: '#6f5c46', wall: '#55402f', wallTop: '#7a5e42', trim: '#e0b777', glow: '#ffd694', mote: '#ffe9c2', rock: '#1f1610', runner: '#77503a' },
};

export const AREA_THEMES = { amberfall: 'amber', moonreach: 'violet', snow: 'frost', desert: 'dune' };

export const DUNGEON_VIEW = {
  pad: 360,
  tile: 90,
  shade: 0.07,
  crackChance: 0.12,
  wallHeight: 58,
  wallThickness: 40,
  pillarFace: 26,
  runnerWidth: 150,
  outline: '#17121f',
  lampSpacing: 240,
  lamp: { size: 9, radius: 90, opacity: 0.4, pulse: 0.12, rate: 2.2 },
  motes: { count: 26, rise: 26, sway: 16, size: 2.2 },
  vignette: { inner: 0.45, outer: 0.95, opacity: 0.6 },
  door: { width: 104, height: 92, icon: 19, iconLift: 34, locked: '#2a2533', label: 14, bars: '#8f8a9c' },
  exit: { scale: 0.62, ring: { radius: 54, width: 5 } },
  gate: { margin: 180, labelLift: 96, labelSize: 17, subSize: 13, subGap: 18, ring: { radius: 78, width: 6 } },
  spring: { radius: 52, stone: '#c4ccd8', stoneEdge: '#4a5362', water: '#6fe0d2', shine: '#dffff9', dry: '#6d7684' },
  captive: { radius: 21, body: '#ffd8b8', cloth: '#6f9fd8', ink: '#2a2140', cage: '#a9a3b8', cageEdge: '#3a3448', width: 92, height: 96, bars: 5 },
};

export const DUNGEON_PANEL = {
  x: 16,
  y: 16,
  width: 310,
  height: 98,
  padding: 14,
  radius: 12,
  background: '#17142a',
  opacity: 0.82,
  edgeWidth: 2,
  badge: 34,
  title: 18,
  small: 15,
  text: '#ffffff',
  muted: '#b9b0dc',
  dot: { size: 8, gap: 28, y: 68, done: '#8fe6a4', idle: '#4d4868' },
};
