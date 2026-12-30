export const DAGGER_STATS = { attackSpeed: 0.36, moveSpeed: 220 };

const shake = (magnitude, duration) => ({ magnitude, duration, decay: true });

export const DAGGER_ATTACK = {
  reach: 90,
  arcDegrees: 150,
  others: 0.5,
  restart: 1.2,
  buffer: 0.4,
  rush: 180,
  gone: 0.12,
  stand: { gap: 10, side: 80, turns: [0, 20, -20, 40, -40], probe: 6 },
  empty: { step: 46 },
  view: { most: 14, lean: 0.5, reach: 110, lost: 420, room: { x: 110, y: 44 } },
  cuts: [
    { id: 'rush', multiplier: 0.4, parts: 1, travel: 0.08, hits: [0.09], sound: 'daggerRush' },
    { id: 'left', multiplier: 0.4, parts: 2, travel: 0.08, hits: [0.08, 0.15], sound: 'daggerCross' },
    { id: 'right', multiplier: 0.4, parts: 2, travel: 0.08, hits: [0.08, 0.15], sound: 'daggerCross' },
    { id: 'behind', multiplier: 0.7, parts: 1, travel: 0.12, hits: [0.13], sound: 'daggerGone', lands: 'daggerBehind' },
  ],
};

export const DAGGER_FOLLOW = {
  window: 2,
  second: 0.6,
  perfect: 3,
  reach: 340,
  keep: 420,
  throw: { multiplier: 0.3, hit: 0.1, sound: 'daggerThrow' },
  backstab: { travel: 0.08, hit: 0.1, sound: 'daggerBackstab' },
  reel: { travel: 0.14, hit: 0.16, sound: 'daggerReel' },
};

export const DAGGER_GUARD = {
  perfect: 0.15,
  stun: 0.6,
  perfectStun: 1,
  safe: 0.4,
  text: { normal: 'Parry!', perfect: 'Perfect parry!' },
  sounds: { normal: 'daggerParry', perfect: 'daggerParryPerfect' },
};

export const DAGGER_SHADOWS = { after: 0.25, share: 0.15, most: 2, reach: 200, kept: 12 };

export const DAGGER_HEAVY = {
  color: '#8fd2ff',
  cooldown: 0,
  moveShare: 0.45,
  chargeTime: 0.7,
  maxMultiplier: 3.4,
  others: 0.5,
  recovery: 0.2,
  turn: 55,
  hum: { name: 'daggerCharge', levels: [0.35, 0.5, 0.75, 1], hush: [0.08, 0.14, 0.26, 0.4] },
  phases: [
    { time: 0.3, multiplier: 0.5, reach: 100, sound: 'daggerCross' },
    { time: 0.3, multiplier: 1, hits: 1, reach: 180, travel: 0.12, empty: 120, name: 'Spark', push: 'boltPush1', jolt: shake(2, 0.1), sound: 'boltSpark' },
    { time: 0.5, multiplier: 2.1, hits: 3, reach: 260, travel: 0.1, empty: 70, name: 'Surge', push: 'boltPush2', jolt: shake(3.4, 0.13), sound: 'boltSurge' },
    { time: 0.7, multiplier: 3.4, hits: 1, reach: 360, travel: 0.12, empty: 240, name: 'Black Bolt', push: 'boltPush3', jolt: shake(5.4, 0.18), sound: 'boltBlack', answered: true, eye: { freeze: 0.2, sound: 'boltEye', zoom: { peak: 2.5, inTime: 0.17, hold: 0.04, outTime: 0.16 } } },
  ],
};
