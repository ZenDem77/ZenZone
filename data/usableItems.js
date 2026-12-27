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

export const USABLE_ITEMS = [WAYSTONE_SHARD, CAMPFIRE_KIT, FATE_COIN, HUNTERS_WHISTLE];

export const ITEM_DROPS = {
  camp: [{ item: 'campfireKit', chance: 0.4 }, { item: 'waystoneShard', chance: 0.25 }],
  treasure: [{ item: 'fateCoin', chance: 0.25 }],
  bossChest: [{ item: 'fateCoin', chance: 0.5 }],
  kills: [
    { item: 'campfireKit', chance: 0.25, tier: 'legend', difficulties: [1] },
    { item: 'huntersWhistle', chance: 0.02, tier: 'elite', difficulties: [1, 2, 3] },
  ],
  quests: { gather: 'waystoneShard', rescue: 'waystoneShard', escort: 'waystoneShard', hunt: 'huntersWhistle' },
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
