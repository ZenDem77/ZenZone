const base = { type: 'usable', difficulty: 0, exp: 0, permanent: true };

export const WAYSTONE_SHARD = {
  ...base,
  id: 'waystoneShard',
  kind: 'waystone',
  name: 'Waystone Shard',
  rarity: 'rare',
  color: '#8fe3d0',
  shape: 'waystone',
  sound: 'pickupRare',
  stackLimit: 5,
  lines: ['Sets down your own waypoint.', 'You can travel back to it once.'],
  hint: 'Click it, then press Use',
};

export const CAMPFIRE_KIT = {
  ...base,
  id: 'campfireKit',
  kind: 'campfire',
  name: 'Campfire Kit',
  rarity: 'rare',
  color: '#ffb163',
  shape: 'campfire',
  sound: 'pickupRare',
  stackLimit: 5,
  lines: ['Lights a small fire. Stand still', 'beside it to sit down and heal.'],
  hint: 'Click it, then press Use',
};

export const FATE_COIN = {
  ...base,
  id: 'fateCoin',
  kind: 'coin',
  name: 'Fate Coin',
  rarity: 'epic',
  color: '#ffe08a',
  shape: 'coin',
  sound: 'pickupEpic',
  stackLimit: 3,
  lines: ['Changes all three blessing', 'choices. Once per dungeon visit.'],
  hint: 'Toss it while choosing a blessing',
};

export const HUNTERS_WHISTLE = {
  ...base,
  id: 'huntersWhistle',
  kind: 'whistle',
  name: 'Hunter’s Whistle',
  rarity: 'epic',
  color: '#e9dcc0',
  shape: 'whistle',
  sound: 'pickupEpic',
  stackLimit: 3,
  lines: ['Calls one Legend. It comes', 'hunting you, so be ready.'],
  hint: 'Click it, then press Use',
};

export const LUCKY_CLOVER = {
  ...base,
  id: 'luckyClover',
  kind: 'clover',
  name: 'Lucky Clover',
  rarity: 'epic',
  color: '#7fdc7a',
  shape: 'clover',
  sound: 'pickupEpic',
  stackLimit: 1,
  lines: ['The next Legend that falls', 'surely drops a Penta Crystal.'],
  hint: 'Click it, then press Use',
};

export const BAIT = {
  ahead: 80,
  clearance: 26,
  tries: [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3.1],
  throw: { time: 0.34, height: 46 },
  tiers: ['common', 'elite'],
  most: 5,
  range: 650,
  notice: 0.6,
  stagger: 0.12,
  walk: 0.85,
  seat: { gap: 26, near: 12, crowded: 60, patience: 0.8 },
  eat: 6,
  waits: 12,
  fade: 0.7,
  campAlarm: 400,
  pleased: { face: 'smug', time: 2 },
  puff: { color: '#e9b48a', startRadius: 6, endRadius: 40, duration: 0.4, lineWidth: 3 },
  look: { size: 17, flesh: '#c4574a', fat: '#f2b9a0', seared: '#8c3a33', bone: '#f6ecd8', outline: '#33202a', shade: 0.28, smell: { color: '#ffe2c4', count: 3, rise: 46, period: 2.1, sway: 7, opacity: 0.55 } },
  lake: { reach: 170, dark: 0.35, taken: 0.74, wakes: 1.05, sink: 0.12, ring: { color: '#9fc4d6', startRadius: 8, endRadius: 90, duration: 0.6, lineWidth: 3 }, pull: { color: '#4d7387', startRadius: 120, endRadius: 14, duration: 0.32, lineWidth: 5 } },
};

export const MEAT_BAIT = {
  ...base,
  id: 'meatBait',
  kind: 'bait',
  name: 'Meat Bait',
  rarity: 'common',
  color: '#d9705f',
  shape: 'bait',
  sound: 'pickup',
  stackLimit: 5,
  lines: [`Up to ${BAIT.most} enemies come to eat. Something`, 'in Lake Stillwater would like it too.'],
  hint: 'Click it, then press Use',
};

export const GATE_KEY = {
  from: { S: 70 },
  instead: 'A',
  distance: 120,
  clearance: 62,
  tries: [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.3, -2.3, 3.1],
  gaps: { camp: 320, gate: 300, lake: 200 },
  turning: { time: 1.7, rise: 0.35, turn: [0.42, 0.72], back: 0.24, crack: 0.72, open: [0.86, 1.36], height: 74, size: 30, cracks: 9, reach: 118 },
  teeth: { count: 12, reach: 1.34, size: 9, width: 2.5, spin: 0.16 },
  shake: 6,
  ring: { startRadius: 14, endRadius: 170, duration: 0.7, lineWidth: 6 },
};

const gateKey = (rank, rarity, color, line) => ({
  ...base,
  id: `gateKey${rank}`,
  kind: 'gateKey',
  rank,
  name: `Gate Key ${rank}`,
  rarity,
  color,
  shape: 'gateKey',
  sound: rank === 'B' ? 'pickupRare' : 'pickupEpic',
  stackLimit: 2,
  lines: [`Opens an extra rank ${rank} dungeon`, line],
  hint: 'Click it, then press Use',
});

export const GATE_KEYS = {
  B: gateKey('B', 'rare', '#7fb8ff', 'gate in front of you. Apex only.'),
  A: gateKey('A', 'epic', '#cf9dff', 'gate in front of you. Apex only.'),
  S: gateKey('S', 'legendary', '#ffae70', `gate. Apex only, from level ${GATE_KEY.from.S}.`),
};

export const USABLE_ITEMS = [WAYSTONE_SHARD, CAMPFIRE_KIT, FATE_COIN, HUNTERS_WHISTLE, LUCKY_CLOVER, MEAT_BAIT, ...Object.values(GATE_KEYS)];

export const ITEM_DROPS = {
  camp: [
    { item: 'campfireKit', chance: 0.4 },
    { item: 'waystoneShard', chance: 0.25 },
    { item: 'meatBait', chance: 0.35 },
    { pick: [{ item: 'gateKeyB', chance: 0.15 }, { item: 'gateKeyA', chance: 0.1 }, { item: 'gateKeyS', chance: 0.05 }], difficulties: [3] },
  ],
  treasure: [{ item: 'fateCoin', chance: 0.25 }],
  bossChest: [{ item: 'fateCoin', chance: 0.5 }, { item: 'luckyClover', chance: 0.5 }],
  kiyo: [
    { item: 'luckyClover', chance: 0.25 },
    { item: 'meatBait', chance: 0.2 },
    { item: 'gateKeyB', chance: 0.15 },
    { item: 'gateKeyA', chance: 0.1 },
    { item: 'gateKeyS', chance: 0.05 },
  ],
  kills: [
    { item: 'campfireKit', chance: 0.25, tier: 'legend', difficulties: [1] },
    { item: 'huntersWhistle', chance: 0.02, tier: 'elite', difficulties: [1, 2, 3] },
    { item: 'meatBait', chance: 0.03, tier: 'elite', difficulties: [1, 2, 3] },
  ],
  quests: { gather: 'waystoneShard', rescue: 'waystoneShard', escort: 'waystoneShard', hunt: 'huntersWhistle' },
  gifts: {
    bait: { sure: 'meatBait', count: 2 },
    records: { sure: 'gateKeyB', count: 1 },
    temple: { sure: 'gateKeyA', count: 1 },
    walls: { name: 'Gate Key', pick: [{ item: 'gateKeyA', chance: 0.7 }, { item: 'gateKeyS', chance: 0.3 }] },
    hearth: { name: 'Gate Key', pick: [{ item: 'gateKeyA', chance: 0.7 }, { item: 'gateKeyS', chance: 0.3 }] },
    nightwatch: { name: 'Gate Key', pick: [{ item: 'gateKeyA', chance: 0.7 }, { item: 'gateKeyS', chance: 0.3 }] },
  },
};

export const WAYSTONE = {
  id: 'own',
  gateGap: 120,
  campGap: 320,
  size: 15,
  lift: 24,
  bob: { rate: 1.7, amount: 3 },
  colors: { face: '#d9fff4', side: '#5fb8a4', outline: '#1f4a44', rune: '#ffffff', stone: '#8b93a3', moss: '#6f9c84' },
  light: { color: '#8fe3d0', opacity: 0.35 },
  ring: { color: '#bdf6e6', startRadius: 12, endRadius: 110, duration: 0.7, lineWidth: 4 },
};

export const LUCK = {
  color: '#8ff08a',
  use: { ring: { startRadius: 12, endRadius: 120, duration: 0.7, lineWidth: 5 }, sparks: { count: 14, duration: 0.5, speed: 260, size: 6 } },
  paid: { ring: { startRadius: 20, endRadius: 190, duration: 0.8, lineWidth: 7 }, sparks: { count: 22, duration: 0.6, speed: 380, size: 7 } },
  callout: { size: 18, color: '#c9ffc2', outlineWidth: 3, offset: 30, pop: { scale: 1.5, duration: 0.14 }, drift: 12, lifetime: 1.3, fadeStart: 0.9 },
  leaf: { every: 5.5, lasts: 2.2, turns: 1.5, reach: 34, flat: 0.42, lift: 8, rise: 26, size: 8, tilt: 0.5, stem: '#4c9a4a', outline: '#24452c' },
};

export const CAMPFIRE = {
  distance: 74,
  clearance: 30,
  tries: [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1],
  reach: 120,
  settle: 0.45,
  still: 2,
  healPerSecond: 0.05,
  burnTime: 60,
  fadeOut: 2.5,
  sitTime: 0.3,
  sit: { squash: 0.84, stretch: 1.08, drop: 4 },
  ring: { color: '#ffcf8a', startRadius: 10, endRadius: 90, duration: 0.6, lineWidth: 4 },
  bar: { width: 54, height: 5, lift: 52, back: '#2b1d2b', fill: '#ffcf8a' },
};

export const FATE_TOSS = {
  key: 'KeyR',
  duration: 1,
  leave: 0.35,
  swap: 0.8,
  height: 190,
  spins: 5,
  radius: 26,
  coin: { face: '#ffe08a', edge: '#b9822f', ink: '#7a4f16' },
  button: { width: 268, height: 42, y: 628, fontSize: 17 },
};

export const WHISTLE = {
  delay: 2,
  answerAt: 0.95,
  distance: [700, 900],
  pursuit: 1700,
  shake: 7,
  arrive: { color: '#ffd9a0', startRadius: 30, endRadius: 230, duration: 0.8, lineWidth: 7 },
  gone: { color: '#b7a9d6', startRadius: 20, endRadius: 140, duration: 0.6, lineWidth: 6 },
};

export const ITEM_TEXT = {
  limit: { standard: 'Carry up to {limit}', simple: 'Carry up to {limit}' },
  full: { standard: 'Full {count}/{limit}', simple: 'Full {count}/{limit}' },
  last: { standard: '{itemName} {count}/{limit}', simple: '{itemName} {count}/{limit}' },
  use: { standard: 'Use', simple: 'Use' },
  replace: { standard: 'Replace it?', simple: 'Move it?' },
  replaceNote: { standard: 'Your old waystone will crumble.', simple: 'The old one goes away.' },
  blocked: {
    lucky: { standard: 'You’re lucky already', simple: 'You’re lucky already' },
    casual: { standard: 'Legends here carry no Penta Crystals', simple: 'No Penta Crystals in this world' },
    eating: { standard: 'Your last bait is still out', simple: 'Your bait is still there' },
    spot: { standard: 'No room for it here', simple: 'No room here' },
    unseen: { standard: 'The lake is holding its breath', simple: 'Not yet' },
    risen: { standard: 'It is awake already', simple: 'It is awake already' },
    apex: { standard: 'It only fits the ground of Apex', simple: 'Only works on Apex' },
    heavy: { standard: 'Too heavy for you until level {keyLevel}', simple: 'You need level {keyLevel}' },
    opened: { standard: 'Your last gate is still open', simple: 'Your gate is still open' },
    quest: { standard: 'Too close to a quest', simple: 'Too close to a quest' },
    nearTown: { standard: 'Too close to a town', simple: 'Too close to a town' },
    lake: { standard: 'Too close to Lake Stillwater', simple: 'Too close to the lake' },
    fighting: { standard: 'Not while fighting', simple: 'Not in a fight' },
    dungeon: { standard: 'Not in a dungeon', simple: 'Not in a dungeon' },
    here: { standard: 'Not in this place', simple: 'Not here' },
    picker: { standard: 'Toss it while choosing a blessing', simple: 'Use it when you pick a blessing' },
    town: { standard: 'Not inside a town', simple: 'Not in a town' },
    camp: { standard: 'Too close to a camp', simple: 'Too close to a camp' },
    gate: { standard: 'Too close to a gate', simple: 'Too close to a gate' },
    water: { standard: 'Not in water', simple: 'Not in water' },
    burning: { standard: 'Your last fire still burns', simple: 'You already have a fire' },
    room: { standard: 'No room for a fire here', simple: 'No room here' },
    called: { standard: 'One Legend is already coming', simple: 'A Legend is coming already' },
  },
  clover: {
    used: { standard: 'You feel lucky. The next Legend will drop a Penta Crystal.', simple: 'You’re lucky! Beat a Legend now.' },
    paid: { standard: 'LUCKY', simple: 'LUCKY' },
  },
  bait: {
    down: { standard: 'Step back and wait. Your first hit on anyone eating is a sneak attack.', simple: 'Step back. Hit them while they eat!' },
    alone: { standard: 'Nobody was hungry.', simple: 'Nobody came.' },
    lake: { standard: 'The meat sinks. Something moves.', simple: 'Something takes the meat.' },
  },
  gateKey: {
    ask: { standard: 'Open it?', simple: 'Open it?' },
    note: { standard: '{place}, level {level}', simple: '{place}, level {level}' },
    opened: { standard: 'Your rank {rank} gate stays until its boss falls.', simple: 'Your {rank} gate is open!' },
  },
  waystone: {
    name: { standard: 'Your waystone', simple: 'Your waystone' },
    text: { standard: 'You set this down. You can travel here once, then it crumbles.', simple: 'You can go here one time.' },
    set: { standard: 'Your waystone stands here. Travel back to it once from the map ({mapKey}).', simple: 'Waystone placed! Press {mapKey} to come back.', touch: { standard: 'Your waystone stands here. Tap the minimap to travel back to it once.', simple: 'Waystone placed! Tap the small map to come back.' } },
    crumbled: { standard: 'Your waystone crumbles behind you.', simple: 'The waystone is gone now.' },
  },
  campfire: {
    lit: { standard: 'Stand still by the fire to sit down and rest.', simple: 'Stand still here to heal.' },
    noticed: { standard: 'An enemy saw you. You stamp out the fire.', simple: 'Enemies! The fire is out.' },
  },
  whistle: {
    called: { standard: 'Something far away answers. It’s coming for you.', simple: 'A Legend is coming!' },
    gone: { standard: 'The Legend lost your trail and turned back.', simple: 'The Legend went away.' },
  },
  toss: { standard: 'Toss a Fate Coin ({tossKey}) · {count} left', simple: 'New cards ({tossKey}) · {count} left', touch: { standard: 'Toss a Fate Coin · {count} left', simple: 'New cards · {count} left' } },
};
