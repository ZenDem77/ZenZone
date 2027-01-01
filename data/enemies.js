export const ENEMY_TIERS = {
  common: {
    name: 'Common',
    sides: 3,
    radius: 22,
    color: '#b594ff',
    mapDot: { color: '#b594ff', radius: 2.5 },
    levelRange: [1, 8],
    moveSpeed: 90,
    windups: { normal: 0.6, red: null, gold: null },
    recovery: 1,
    detectionRange: 250,
    exp: 10,
    expPerLevel: 0.1,
    attackStyles: ['lunge'],
    attackTypeWeights: { normal: 1 },
  },
  elite: {
    name: 'Elite',
    sides: 4,
    radius: 26,
    color: '#8a4fe0',
    mapDot: { color: '#a06bf0', radius: 3 },
    levelRange: [6, 14],
    moveSpeed: 110,
    windups: { normal: 0.5, red: 0.9, gold: null },
    recovery: 0.8,
    detectionRange: 350,
    exp: 35,
    expPerLevel: 0.1,
    attackStyles: ['lunge', 'projectile'],
    attackTypeWeights: { normal: 0.5, red: 0.5 },
  },
  legend: {
    name: 'Legend',
    sides: 5,
    radius: 34,
    color: '#4a2f9e',
    mapDot: { color: '#e0ccff', radius: 4 },
    light: { color: '#8a5cff', opacity: 0.3 },
    face: { ink: '#e9ddff' },
    levelRange: [12, 20],
    moveSpeed: 130,
    windups: { normal: 0.5, red: 0.9, gold: 1.1 },
    recovery: 0.6,
    detectionRange: 450,
    exp: 150,
    expPerLevel: 0.1,
    attackStyles: ['lunge', 'projectile', 'slash'],
    attackTypeWeights: { normal: 0.2, red: 0.3, gold: 0.5 },
  },
};

const ALL_ROOM = { detectionRange: Infinity, expPerLevel: 0.1 };

export const DUNGEON_TIERS = {
  shieldbearer: {
    ...ALL_ROOM, name: 'Shieldbearer', material: 'armor', sides: 6, radius: 29, color: '#5a78c9', mapDot: { color: '#5a78c9', radius: 3 }, moveSpeed: 95,
    windups: { normal: 0.6, red: 0.95, gold: null }, recovery: 1.1, exp: 45, attackTypeWeights: { normal: 0.65, red: 0.35 },
    shield: { arcDegrees: 150, offset: 9, width: 9, face: '#dfe8ff', edge: '#26304f', broken: 5, flash: 0.14, sparks: { count: 7, duration: 0.22, speed: 260, size: 5, fanDegrees: 120 }, shatter: { count: 18, duration: 0.4, speed: 420, size: 8 } },
  },
  bomber: {
    ...ALL_ROOM, name: 'Bomber', sides: 9, radius: 21, color: '#c65fd6', mapDot: { color: '#c65fd6', radius: 3 }, moveSpeed: 165,
    windups: { normal: null, red: 0.9, gold: null }, recovery: 1, exp: 30, attackTypeWeights: { red: 1 },
    fuse: { length: 14, spark: '#fff2c8', rate: 9, swell: 0.22 }, enemyDamageShare: 0.4, bossDamageShare: 0.04,
    blastView: { color: '#ff8a8a', ring: { startRadius: 10, endRadius: 150, duration: 0.3, lineWidth: 8 }, sparks: { count: 22, duration: 0.4, speed: 520, size: 8 }, shake: { magnitude: 8, duration: 0.22, decay: true } },
  },
  mender: {
    ...ALL_ROOM, name: 'Mender', sides: 5, radius: 24, color: '#7fd6a8', outline: '#1f4a3a', mapDot: { color: '#7fd6a8', radius: 3 }, moveSpeed: 105,
    windups: { normal: 0.7, red: null, gold: null }, recovery: 1.1, exp: 45, attackTypeWeights: { normal: 1 },
    mend: { reach: 520, share: 0.12, below: 0.95, channel: 1.2, cooldown: 5, first: 2.5, color: '#b6ffd6', width: 5, halo: 26 },
  },
  burrower: {
    ...ALL_ROOM, name: 'Burrower', material: 'stone', sides: 7, radius: 28, color: '#9c6b4f', outline: '#3a241a', face: { ink: '#fff0de' }, mapDot: { color: '#c08a68', radius: 3 }, moveSpeed: 110,
    windups: { normal: null, red: null, gold: 0.95 }, recovery: 1.6, exp: 55, attackTypeWeights: { gold: 1 },
    dig: { sink: 0.35, speed: 300, maxTime: 2.2, close: 14, mound: '#5b4133', dust: '#d9bfa4', crumbs: 9, eruption: { startRadius: 16, endRadius: 120, duration: 0.3, lineWidth: 8 }, sparks: { count: 18, duration: 0.4, speed: 420, size: 8 }, shake: { magnitude: 7, duration: 0.2, decay: true } },
  },
  splitter: {
    ...ALL_ROOM, name: 'Splitter', sides: 8, radius: 32, color: '#4fb3c9', outline: '#143a47', mapDot: { color: '#4fb3c9', radius: 3 }, moveSpeed: 100,
    windups: { normal: 0.6, red: 0.95, gold: null }, recovery: 1, exp: 45, attackTypeWeights: { normal: 0.6, red: 0.4 },
    children: 2, seam: { color: '#dcf8ff', width: 3 },
  },
  summoner: {
    ...ALL_ROOM, name: 'Caller', sides: 3, radius: 30, color: '#7c4fd0', outline: '#efe0ff', face: { ink: '#f1e6ff' }, mapDot: { color: '#a37bff', radius: 3.5 }, moveSpeed: 90,
    windups: { normal: 0.7, red: null, gold: null }, recovery: 1.2, exp: 70, attackTypeWeights: { normal: 1 },
    call: { count: 2, max: 4, channel: 1.1, cooldown: 7, first: 2, color: '#d3b8ff', radius: 58, width: 4 },
  },
  spawnling: {
    ...ALL_ROOM, name: 'Spawnling', sides: 3, radius: 15, color: '#c3adff', mapDot: { color: '#c3adff', radius: 2 }, moveSpeed: 135,
    windups: { normal: 0.55, red: null, gold: null }, recovery: 1.1, exp: 0, attackTypeWeights: { normal: 1 },
  },
  matt: {
    ...ALL_ROOM, name: 'Matt', material: 'wood', sides: 9, radius: 64, color: '#7a5138', outline: '#2f1b18', light: { color: '#ffb347', opacity: 0.4 }, face: { ink: '#ffe7c2' }, mapDot: { color: '#ffb347', radius: 5 }, moveSpeed: 105,
    recovery: 1, exp: 450, attackTypeWeights: { normal: 1 },
  },
  qyrie: {
    ...ALL_ROOM, name: 'Qyrie', sides: 14, radius: 46, color: '#6a55b8', outline: '#241643', light: { color: '#cbb8ff', opacity: 0.4 }, face: { ink: '#f4eeff' }, mapDot: { color: '#cbb8ff', radius: 5 }, moveSpeed: 165,
    recovery: 1, exp: 450, attackTypeWeights: { normal: 1 },
  },
  moonTwin: {
    ...ALL_ROOM, name: 'Qyrie', sides: 14, radius: 46, color: '#6a55b8', outline: '#241643', light: { color: '#cbb8ff', opacity: 0.4 }, face: { ink: '#f4eeff' }, mapDot: { color: '#cbb8ff', radius: 5 }, moveSpeed: 120,
    windups: { normal: 0.8, red: null, gold: null }, recovery: 1.3, exp: 0, attackStyles: ['projectile', 'slash'], attackTypeWeights: { normal: 1 },
  },
  terence: {
    ...ALL_ROOM, name: 'Terence', material: 'ice', sides: 6, radius: 58, color: '#5aa6d6', outline: '#17385c', light: { color: '#a9e8ff', opacity: 0.45 }, face: { ink: '#0f2c49' }, mapDot: { color: '#a9e8ff', radius: 5 }, moveSpeed: 120,
    recovery: 1, exp: 450, attackTypeWeights: { normal: 1 },
  },
  frank: {
    ...ALL_ROOM, name: 'Frank', material: 'armor', sides: 16, radius: 54, color: '#e88f2a', outline: '#6b3417', light: { color: '#ffd76b', opacity: 0.5 }, face: { ink: '#4a1f0c' }, mapDot: { color: '#ffd76b', radius: 5 }, moveSpeed: 140,
    recovery: 1, exp: 450, attackTypeWeights: { normal: 1 },
  },
  pash: {
    ...ALL_ROOM, name: 'Master Pash', material: 'armor', sides: 32, radius: 40, color: '#e2b98d', outline: '#3a2418', light: { color: '#f4e6c0', opacity: 0.45 }, face: { ink: '#3a2418' }, mapDot: { color: '#f4e6c0', radius: 5 }, moveSpeed: 0,
    recovery: 0.5, exp: 0, attackTypeWeights: { normal: 1 },
  },
  yori: {
    ...ALL_ROOM, name: 'Yori', material: 'armor', sides: 32, radius: 44, color: '#2b2630', outline: '#0d0c11', light: { color: '#fff3e6', opacity: 0.35 }, face: { ink: '#0d0c11' }, mapDot: { color: '#fff3e6', radius: 5 }, moveSpeed: 95,
    recovery: 0.5, exp: 0, attackTypeWeights: { normal: 1 },
  },
};

export const DUNGEON_BEHAVIORS = {
  shieldbearer: { lunge: { triggerRange: 190, maxDistance: 190, travelDuration: 0.22, rush: { distance: 190, duration: 0.22, turnaround: 0.3 } } },
  bomber: { blast: { triggerRange: 80, radius: 135, arcDegrees: 360 } },
  mender: { projectile: { triggerRange: 420, minColoredRange: 0, speed: { normal: 380 }, radius: 9, range: 620 } },
  burrower: { burrow: { triggerRange: 640, radius: 98, arcDegrees: 360 } },
  splitter: {},
  summoner: { projectile: { triggerRange: 460, minColoredRange: 0, speed: { normal: 360 }, radius: 10, range: 660 } },
  spawnling: { lunge: { triggerRange: 130, maxDistance: 130, travelDuration: 0.2 } },
  moonTwin: {
    slash: { triggerRange: 170, radius: 195, arcDegrees: 130, sweepDuration: 0.1, visualDuration: 0.2 },
    projectile: { triggerRange: 700, minColoredRange: 0, speed: { normal: 380 }, radius: 12, range: 1000 },
  },
};

export const ENEMY_STAT_TARGETS = {
  common: { playerHitsToKill: 3, enemyHitsToKill: 10, defenseMultiplier: 1 },
  elite: { playerHitsToKill: 8, enemyHitsToKill: 8, defenseMultiplier: 1 },
  legend: { playerHitsToKill: 20, enemyHitsToKill: 6, defenseMultiplier: 1 },
  boss: { playerHitsToKill: 81, enemyHitsToKill: 6, defenseMultiplier: 1 },
  shieldbearer: { playerHitsToKill: 9, enemyHitsToKill: 8, defenseMultiplier: 1 },
  bomber: { playerHitsToKill: 3, enemyHitsToKill: 6, defenseMultiplier: 1 },
  mender: { playerHitsToKill: 6, enemyHitsToKill: 10, defenseMultiplier: 1 },
  burrower: { playerHitsToKill: 8, enemyHitsToKill: 8, defenseMultiplier: 1 },
  splitter: { playerHitsToKill: 7, enemyHitsToKill: 8, defenseMultiplier: 1 },
  summoner: { playerHitsToKill: 8, enemyHitsToKill: 10, defenseMultiplier: 1 },
  spawnling: { playerHitsToKill: 1.5, enemyHitsToKill: 16, defenseMultiplier: 1 },
  matt: { playerHitsToKill: 51.6, enemyHitsToKill: 6, defenseMultiplier: 1 },
  qyrie: { playerHitsToKill: 66, enemyHitsToKill: 7, defenseMultiplier: 1 },
  moonTwin: { playerHitsToKill: 5, enemyHitsToKill: 12, defenseMultiplier: 1 },
  terence: { playerHitsToKill: 60, enemyHitsToKill: 6, defenseMultiplier: 1 },
  frank: { playerHitsToKill: 63.6, enemyHitsToKill: 6, defenseMultiplier: 1 },
  pash: { playerHitsToKill: 200, enemyHitsToKill: 6, defenseMultiplier: 1 },
  yori: { playerHitsToKill: 200, enemyHitsToKill: 6, defenseMultiplier: 1 },
  kiyo: { playerHitsToKill: 200, enemyHitsToKill: 6, defenseMultiplier: 1 },
  dummy: { enemyHitsToKill: 1500, defenseMultiplier: 0 },
  dodge: { enemyHitsToKill: 1500, defenseMultiplier: 0 },
  parry: { enemyHitsToKill: 1500, defenseMultiplier: 0 },
  evade: { enemyHitsToKill: 1500, defenseMultiplier: 0 },
  target: { playerHitsToKill: 3, enemyHitsToKill: 1500, defenseMultiplier: 0 },
};

const TRAINER_BASE = {
  name: 'Trainer',
  sides: 5,
  radius: 30,
  color: '#8a8a8a',
  levelRange: [1, 1],
  hp: 100000,
  moveSpeed: 120,
  windups: { normal: 0.6, red: 0.9, gold: 1.1 },
  recovery: 1.2,
  detectionRange: 2000,
  exp: 0,
  attackStyles: ['lunge', 'projectile', 'slash'],
};

export const TUTORIAL_TRAINERS = {
  dummy: { ...TRAINER_BASE, name: 'Dummy', moveSpeed: 0, detectionRange: 0, attackStyles: ['lunge'], attackTypeWeights: { normal: 1 } },
  dodge: { ...TRAINER_BASE, attackTypeWeights: { red: 0.5, gold: 0.5 } },
  parry: { ...TRAINER_BASE, attackTypeWeights: { gold: 1 } },
  evade: { ...TRAINER_BASE, attackTypeWeights: { gold: 1 } },
  target: { ...TRAINER_BASE, name: 'Target', color: '#c9a36b', radius: 26, moveSpeed: 0, detectionRange: 0, attackStyles: ['lunge'], attackTypeWeights: { normal: 1 } },
};

export const ENEMY_BEHAVIOR = {
  alertDuration: 0.6,
  leashMultiplier: 1.5,
  homeTolerance: 6,
  returnHealPerSecond: 0.2,
  aimLockBeforeHit: 0.2,
  lunge: { triggerRange: 170, maxDistance: 170, travelDuration: 0.2, rush: { distance: 220, duration: 0.24, turnaround: 0.3 } },
  projectile: { triggerRange: 320, minColoredRange: 280, speed: { normal: 420, red: 420, gold: 400 }, radius: 9, range: 520 },
  slash: { triggerRange: 130, radius: 150, arcDegrees: 150, sweepDuration: 0.12, visualDuration: 0.2 },
};

export const ENEMY_AI = {
  strafeSpeed: 0.8,
  retreatSpeed: 0.9,
  spacing: 30,
  feelers: { length: 80, spreadDegrees: 40, pondSamples: 4 },
  searchDuration: 2.0,
  aimLockFraction: 0.7,
  velocityWindow: 0.1,
  standstillTime: 0.1,
  feint: { cancelAt: 0.7, recovery: 0.2, followChance: 0.6, followDelay: 0.25 },
  heavyDodge: {
    heavyDodgeChance: 0.3,
    reaction: 0,
    releaseWindow: 0.1,
    distance: 180,
    duration: 0.15,
    invincibility: 0.25,
    probeStep: 10,
    cooldown: 4.0,
    flash: 0.06,
    afterimages: { count: 2, duration: 0.2, opacity: 0.5 },
    fanArcDegrees: 180,
    eligibleModes: ['approach', 'strafe'],
    eligibleStates: ['alerted', 'recovery'],
    unawareStates: ['idle', 'returning'],
    text: { label: 'Dodged', color: '#ffffff', outline: '#2b1d2b', size: 16, offset: 30, rise: 24, duration: 0.6 },
  },
  historyPadding: 0.05,
};

const LUNGER = { reactionDelay: 0.3, turnRate: 220, aimLead: 0.2, bands: [{ max: Infinity, weights: { lunge: 1 } }] };
const CASTER = { reactionDelay: 0.25, turnRate: 270, aimLead: 0.4, ranges: { projectile: [260, 440] }, holdsProjectileRange: true, repositionLimit: 2.4, bands: [{ max: Infinity, weights: { projectile: 1 } }] };

export const ENEMY_PROFILES = {
  shieldbearer: { ...LUNGER, turnRate: 95, aimLead: 0, ranges: { slash: 125, lunge: 185 }, bands: [{ max: 140, weights: { slash: 1 } }, { max: Infinity, weights: { lunge: 0.6, slash: 0.4 } }] },
  bomber: { ...LUNGER, turnRate: 300, ranges: { blast: 78 }, bands: [{ max: Infinity, weights: { blast: 1 } }] },
  mender: CASTER,
  burrower: { ...LUNGER, turnRate: 300, ranges: { burrow: 640 }, bands: [{ max: Infinity, weights: { burrow: 1 } }] },
  splitter: { ...LUNGER, ranges: { lunge: 165 } },
  summoner: CASTER,
  spawnling: { ...LUNGER, ranges: { lunge: 120 }, speedWobble: { amount: 0.15, period: 1.2 } },
  common: {
    reactionDelay: 0.35,
    turnRate: 180,
    aimLead: 0,
    speedWobble: { amount: 0.1, period: 1.5 },
    ranges: { lunge: 160 },
    bands: [{ max: Infinity, weights: { lunge: 1 } }],
  },
  elite: {
    reactionDelay: 0.25,
    turnRate: 270,
    aimLead: 0.5,
    ranges: { lunge: 200, projectile: [200, 300] },
    bands: [
      { max: 120, weights: { lunge: 0.5, projectile: 0.5 } },
      { max: 200, weights: { lunge: 1 } },
      { max: Infinity, weights: { projectile: 1 } },
    ],
    strafe: { before: 'lunge', range: [120, 200], duration: [0.5, 1.0] },
    retreat: { before: 'projectile', within: 120, until: 200, maxTime: 0.6 },
    dodgesHeavy: true,
  },
  legend: {
    reactionDelay: 0.15,
    turnRate: 360,
    aimLead: 0.8,
    neutralVariation: 0.1,
    feintChance: 0.15,
    ranges: { slash: 130, lunge: 170, projectile: [200, 450] },
    bands: [
      { max: 200, weights: { slash: 0.6, lunge: 0.4 } },
      { max: 320, weights: { lunge: 0.5, projectile: 0.3, reposition: 0.2 } },
      { max: Infinity, weights: { projectile: 0.7, advance: 0.3 } },
    ],
    reposition: { duration: [0.5, 1.0] },
    advance: { flankChance: 0.5, until: 320, maxTime: 1.5 },
    flank: { angleDegrees: 70, radius: [260, 340], lookaheadDegrees: 35, toleranceDegrees: 8, maxTime: 3.5 },
    followUp: { after: 'slash', style: 'lunge', chance: 0.35, delay: 0.4 },
    dodgesHeavy: true,
    dodgesMidAttack: ['red', 'gold'],
  },
  boss: {
    reactionDelay: 0.1,
    turnRate: 360,
    aimLead: 1.0,
    neutralVariation: 0.1,
    feintChance: 0.15,
    ranges: { lunge: 160, slash: 200, projectile: [350, Infinity] },
    holdsProjectileRange: true,
    repositionLimit: 1.2,
    dodgesHeavy: true,
    dodgesMidAttack: ['normal', 'red', 'gold'],
    dodgesInAnyMode: true,
  },
};

export const AI_LOD = { fullRange: 850, restEvery: 4, activeRange: 1200, farEvery: 30 };

export const ENEMY_SPAWNS = {
  counts: { common: 25, elite: 12 },
  legendCornerInset: 250,
  cornerExclusion: 650,
  bossEntranceExclusion: 600,
  waypointExclusion: 340,
  playerSafeRadius: 600,
  respawnDelay: 20,
  respawnMinPlayerDistance: 800,
  placementPadding: 10,
  maxPlacementAttempts: 50,
  roamingLegend: { respawnDelay: 60, minLegendDistance: 800, levelsBelowCap: 1 },
};
