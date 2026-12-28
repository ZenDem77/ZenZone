const ring = (count, distance, from, kind, tiers) => Array.from({ length: count }, (_, index) => {
  const angle = from + (index / count) * Math.PI * 2;
  return { x: Math.round(Math.cos(angle) * distance), y: Math.round(Math.sin(angle) * distance), activity: kind[index % kind.length], tier: tiers[index % tiers.length] };
});

export const CAMP_TYPES = {
  sleepy: {
    name: 'Sleepy camp',
    props: [{ kind: 'hut', x: -170, y: -120 }, { kind: 'hut', x: 160, y: -130 }],
    decor: [{ kind: 'bedroll', x: -110, y: 40 }, { kind: 'bedroll', x: 110, y: 30 }, { kind: 'bedroll', x: -40, y: 130 }, { kind: 'bedroll', x: 60, y: 140 }, { kind: 'log', x: 0, y: -108 }],
    posts: [
      { x: -110, y: 40, activity: 'sleep', tier: 'common' }, { x: 110, y: 30, activity: 'sleep', tier: 'common' }, { x: -40, y: 130, activity: 'sleep', tier: 'common' },
      { x: 60, y: 140, activity: 'sleep', tier: 'elite' }, { x: 0, y: -128, activity: 'doze', tier: 'common' },
    ],
  },
  feast: {
    name: 'Feast camp',
    props: [{ kind: 'hut', x: 0, y: -170 }],
    decor: [{ kind: 'pot', x: 0, y: 0 }, { kind: 'log', x: -120, y: 0 }, { kind: 'log', x: 120, y: 10 }, { kind: 'crate', x: 150, y: -110 }, { kind: 'crate', x: 178, y: -86 }],
    posts: ring(6, 104, 0, ['dance', 'laugh', 'dance', 'chat', 'dance', 'laugh'], ['common', 'common', 'elite', 'common', 'common', 'elite']),
  },
  training: {
    name: 'Training camp',
    props: [{ kind: 'hut', x: -170, y: -140 }],
    decor: [{ kind: 'dummy', x: 150, y: -70 }, { kind: 'dummy', x: 180, y: 50 }, { kind: 'rack', x: -30, y: -130 }, { kind: 'ring', x: -30, y: 110 }],
    posts: [
      { x: -75, y: 110, activity: 'spar', tier: 'elite', faces: { x: 15, y: 110 } }, { x: 15, y: 110, activity: 'spar', tier: 'elite', faces: { x: -75, y: 110 } },
      { x: 95, y: -60, activity: 'spar', tier: 'common', faces: { x: 150, y: -70 } }, { x: 125, y: 60, activity: 'spar', tier: 'common', faces: { x: 180, y: 50 } },
      { x: -140, y: 30, activity: 'laugh', tier: 'common' }, { x: -90, y: -20, activity: 'chat', tier: 'common' },
    ],
  },
  lookout: {
    name: 'Lookout camp',
    props: [{ kind: 'tower', x: -140, y: -60 }, { kind: 'hut', x: 160, y: -110 }],
    decor: [{ kind: 'log', x: 90, y: 60 }, { kind: 'crate', x: -170, y: 60 }, { kind: 'banner', x: 40, y: -140 }],
    posts: [
      { x: -140, y: 0, activity: 'guard', tier: 'elite' }, { x: 100, y: 95, activity: 'chat', tier: 'common' }, { x: 40, y: 110, activity: 'chat', tier: 'common' },
      { x: 130, y: 0, activity: 'sleep', tier: 'common' }, { x: 0, y: 190, activity: 'guard', tier: 'common' },
    ],
  },
};

export const CAMP_RULES = {
  chest: { x: 0, y: -62, touchRadius: 46, expShare: 0.5, maxPieces: 14 },
  refillTime: 240,
  refillDistance: 1300,
  discoverRadius: 620,
  alarm: { baseDelay: 0.15, speed: 420, sleepExtra: 0.75 },
  spawnClearRadius: 330,
};

export const ACTIVITIES = {
  sleep: { awareness: 0.4, asleep: true, face: 'closed', bubble: 'sleep', sound: 'snore', every: [2.6, 3.4], breathe: { rate: 0.32, amount: 0.07 } },
  doze: { awareness: 0.6, asleep: true, face: 'closed', bubble: 'sleep', sound: 'snore', every: [4, 7], breathe: { rate: 0.3, amount: 0.05 }, nod: { rate: 0.18, angle: 0.16 } },
  chat: { awareness: 0.8, face: 'talk', bubble: 'talk', sound: 'mumble', every: [2.4, 5], nod: { rate: 1.3, angle: 0.09 } },
  laugh: { awareness: 0.75, face: 'happy', bubble: 'laugh', sound: 'giggle', every: [3, 6.5], hop: { rate: 3.4, height: 4, share: 0.45, period: 4 } },
  dance: { awareness: 0.7, face: 'happy', bubble: 'music', sound: 'danceStep', every: [0.9, 1.8], hop: { rate: 1.8, height: 9, share: 1, period: 1 }, nod: { rate: 0.9, angle: 0.24 } },
  spar: { awareness: 0.8, face: 'focus', sound: 'sparHit', every: [1, 2.2], jab: { rate: 0.7, reach: 13 } },
  sniff: { awareness: 0.4, face: 'happy', bubble: 'hungry', sound: 'sniff', every: [1.1, 2.2], hop: { rate: 2.6, height: 5, share: 1, period: 1 } },
  eat: { awareness: 0.4, face: 'happy', bubble: null, sound: 'chew', every: [0.45, 0.9], nod: { rate: 1.6, angle: 0.16 }, jab: { rate: 1.1, reach: 6 } },
  stand: { awareness: 1, face: 'calm' },
  work: { awareness: 1, face: 'focus', sound: 'anvil', every: [1.1, 2.4], jab: { rate: 0.7, reach: 9 } },
  guard: { awareness: 1.4, face: 'focus', bubble: null, scan: { rate: 0.12, angle: 1.1 }, turnRate: 3 },
};

export const WANDERERS = { sleep: 0.3, pairs: 0.3, pairGap: 72, laughShare: 0.4 };

export const TALK_PICTURES = ['meat', 'sword', 'star', 'moon', 'fish', 'skull'];
