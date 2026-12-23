export const QUEST_RULES = {
  difficulty: 3,
  maxActive: 3,
  twistChance: 0.34,
  twistBonus: 1.4,
  rest: 240,
  abandonRest: 45,
  spawnRange: 1150,
  touch: 78,
  packRadius: [90, 170],
  ambushRadius: [210, 290],
  site: { distance: [1000, 2300], hop: [750, 1200], clearance: 80, attempts: 90, gateGap: 420, campGap: 640, legendGap: 620, questGap: 500 },
  gateSiteGap: 380,
  tries: 24,
};

export const QUEST_TYPES = {
  hunt: { worth: 1.2, packs: [['legend'], ['legend']], twistPack: ['legend', 'elite', 'elite'], fleeBelow: 0.5, returnHp: 0.6 },
  trial: { worth: 4, packs: [[]] },
  gather: { worth: 0.8, packs: [[], ['legend']], twistDistance: [420, 560] },
  rescue: { worth: 1, packs: [['elite', 'common', 'common', 'common'], [], ['elite', 'elite', 'common', 'common'], []] },
  dungeon: { worth: 1.8, packs: [[], ['legend', 'elite', 'elite']] },
  defend: {
    worth: 1.8,
    packs: [[], ['common', 'common', 'common', 'common', 'elite'], ['elite', 'elite', 'common', 'common', 'common'], ['legend', 'elite', 'elite']],
    waves: 2,
    banner: { outside: 180, step: 20, tries: 12 },
    startDistance: [560, 700],
    spread: 0.5,
    ringTime: 0.8,
    drain: { reach: 150, perSecond: 0.035, states: ['idle', 'returning'] },
    quitDistance: 1500,
    failWait: 6,
  },
};

export const TRUST = {
  ranks: [
    { at: 0, bonus: 0, name: { standard: 'Stranger', simple: 'New here' } },
    { at: 2, bonus: 0.1, name: { standard: 'Friend', simple: 'Friend' } },
    { at: 7, bonus: 0.2, name: { standard: 'Trusted', simple: 'Good friend' } },
    { at: 15, bonus: 0.3, name: { standard: 'Family', simple: 'Family' } },
  ],
};

export const QUEST_VIEW = {
  gold: '#ffd35c',
  goldInk: '#3b2508',
  idle: '#c9c3da',
  story: '#c8b2ff',
  greet: { reach: 260, size: 9, color: '#ff8fae', lift: 34, beside: 32 },
  mark: { lift: 48, aboveLabel: 122, size: 26, bob: 3, rate: 2.4 },
  name: { lift: 62, size: 15 },
  hint: { drop: 62, size: 15 },
  ring: { color: '#ffd35c', startRadius: 14, endRadius: 150, duration: 0.7, lineWidth: 5 },
  smoke: { color: '#b594ff', startRadius: 20, endRadius: 130, duration: 0.5, lineWidth: 8 },
  freed: 2.2,
  keep: 70,
  gateOffset: 200,
  banner: { pole: '#8a6446', cloth: '#d8574f', clothLow: '#8d8a99', outline: '#2b2436', height: 96, width: 52, bar: { width: 92, height: 9, lift: 116, back: '#1b2330', fill: '#8fe6a4', low: '#ff9a5c', lowBelow: 0.4 }, ring: { radius: 62, width: 5 } },
  callout: { size: 16, color: '#ffe6a3', outlineWidth: 3, offset: 26, pop: { scale: 1.4, duration: 0.12 }, drift: 14, lifetime: 1.1, fadeStart: 0.7 },
};

export const QUEST_PANEL = {
  x: 16,
  y: 252,
  width: 250,
  height: 88,
  padding: 12,
  radius: 12,
  background: '#17142a',
  opacity: 0.78,
  edge: '#ffd35c',
  edgeWidth: 1.5,
  title: 15,
  body: 13,
  bodyTop: 32,
  bodyHeight: 34,
  distance: 13,
  text: '#ffffff',
  muted: '#ffe6a3',
  metersPerPixel: 0.05,
};

export const QUEST_PAGE = {
  card: { height: 112, gap: 8, padding: 12, title: 17, small: 13, lineHeight: 16, trackedWidth: 2.5 },
  button: { width: 84, height: 28, gap: 8, fontSize: 13 },
  trust: { height: 122, row: 27, title: 17, bar: { left: 130, width: 200, height: 9 } },
};

export const QUESTS = {
  pages: { type: 'gather', giver: 'ysolde', trust: 1, points: 1, tier: 'elite', need: 4, story: 1, once: true },
  witness: { type: 'rescue', giver: 'hroald', trust: 0, points: 1, story: 2, once: true, after: 'pages' },
  keybearer: { type: 'hunt', giver: 'zahra', trust: 0, points: 1, story: 3, once: true, after: 'witness', totem: true },
  echoes: { type: 'trial', giver: 'ysolde', trust: 0, points: 3, crystals: 2, story: 4, once: true, after: 'keybearer', title: 'remembered' },
  dream: { type: 'hunt', giver: 'noor', trust: 0, points: 2, hidden: true, talks: 5, once: true, twist: true, title: 'dreamwalker' },
  prowler: { type: 'hunt', giver: 'tobin', trust: 0, points: 1 },
  apples: { type: 'gather', giver: 'odile', trust: 0, points: 1, tier: 'common', need: 8 },
  records: { type: 'dungeon', giver: 'ysolde', trust: 0, points: 1, rank: 'B' },
  steel: { type: 'gather', giver: 'brannoc', trust: 1, points: 2, tier: 'elite', need: 5 },
  runner: { type: 'rescue', giver: 'wick', trust: 1, points: 2, totem: true },
  walls: { type: 'defend', giver: 'maren', trust: 2, points: 3, gate: 'west', crystals: 1 },
  lampless: { type: 'hunt', giver: 'pell', trust: 2, points: 3, crystals: 1 },
  bait: { type: 'gather', giver: 'eskil', trust: 0, points: 1, tier: 'common', need: 7 },
  snowbeast: { type: 'hunt', giver: 'liv', trust: 0, points: 1 },
  soup: { type: 'rescue', giver: 'sunniva', trust: 1, points: 2, totem: true },
  hearth: { type: 'defend', giver: 'hroald', trust: 2, points: 3, gate: 'south', crystals: 1 },
  relics: { type: 'gather', giver: 'samir', trust: 0, points: 1, tier: 'elite', need: 4 },
  caravan: { type: 'rescue', giver: 'idris', trust: 0, points: 1 },
  temple: { type: 'dungeon', giver: 'zahra', trust: 1, points: 2, rank: 'A', totem: true },
  nightwatch: { type: 'defend', giver: 'noor', trust: 2, points: 3, gate: 'north', crystals: 1 },
};
