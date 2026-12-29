const FULL_CIRCLE = { arcDegrees: 360, sweepDuration: 0.12, visualDuration: 0.24 };
const FAR = { reach: Infinity, blind: true };

const named = (text) => ({ standard: text, simple: text });

export const PASH = {
  title: 'The Far Fist',
  colors: { glow: '#f4e6c0', rage: '#d98f5a', shot: '#fff4d6' },
  brain: { reactionDelay: 0.16, turnRate: 300, aimLead: 0.35 },
  rules: { opening: 1.4 },
  gap: 0.45,
  stunShare: 0.5,
  multipliers: { red: 1, gold: 1.5 },
  moves: {
    surge: { name: named('Deep Breath'), style: 'surge', type: 'blue', ...FAR, pace: { first: 15, cooldown: 25 } },
    long: { name: named('Long Fist'), style: 'projectile', type: 'red', windup: 0.75, ...FAR, speed: 450, radius: 34, burst: 60 },
    mountain: { name: named('Mountain Fist'), style: 'projectile', type: 'gold', windup: 1.1, ...FAR, speed: 380, radius: 62, burst: 60, sentBack: { speed: 1100 } },
    twins: { name: named('Twin Mountains'), style: 'projectile', type: 'gold', windup: 0.9, ...FAR, speed: 420, radius: 56, count: 2, every: 0.6, sentBack: { speed: 1100 } },
    returning: { name: named('Returning Fist'), style: 'projectile', type: 'gold', windup: 0.8, ...FAR, speed: 760, radius: 44, turn: { beside: 130, behind: 260, back: 560, hang: 0.2, notice: 0.65 } },
    door: { name: named('Close Door'), style: 'slash', type: 'red', windup: 0.8, reach: 190, radius: 210, ...FULL_CIRCLE, instead: 'palm' },
    palm: { name: named('Falling Palm'), style: 'cast', type: 'normal', lands: 'red', windup: 0.5, ...FAR, cast: 'fallingPalm', radius: 115, delay: 0.75 },
    hands: { name: named('Closing Hands'), style: 'cast', type: 'normal', lands: 'red', windup: 0.6, ...FAR, cast: 'closingHands', from: 420, delay: 0.8, linger: 0.25, radius: 40 },
    step: { name: named('One Step'), style: 'lunge', type: 'gold', windup: 0.95, reach: 300, maxDistance: 190, travelDuration: 0.2, punch: 70, instead: 'mountain' },
    rising: { name: named('Rising Fist'), style: 'cast', type: 'normal', lands: 'red', windup: 0.6, ...FAR, cast: 'risingFist', radius: 105, delay: 1, alone: true },
    storm: { name: named('Hundred Fists'), style: 'script', type: 'normal', ...FAR, script: 'storm' },
  },
  combos: [
    { intent: 'pressure', weight: 2, suits: ['far'], moves: ['long', 'mountain'] },
    { intent: 'bait', weight: 2, suits: ['far', 'early'], moves: ['long', 'palm', 'returning'] },
    { intent: 'pressure', weight: 2.6, suits: ['near'], moves: ['door', 'step'] },
    { intent: 'pressure', weight: 1.8, suits: ['cornered', 'early'], moves: ['hands', 'mountain'] },
    { intent: 'punish', weight: 1.8, suits: ['greedy'], moves: ['palm', 'long', 'twins'] },
    { intent: 'punish', weight: 1.6, suits: ['near', 'greedy'], moves: ['returning', 'door', 'mountain'] },
    { intent: 'pressure', weight: 1.8, phase: 2, suits: ['far'], moves: ['long', 'hands', 'twins', 'palm'] },
    { intent: 'pressure', weight: 1.8, phase: 2, suits: ['near'], moves: ['step', 'door', 'returning', 'long'] },
    { intent: 'pressure', weight: 1.8, phase: 2, suits: ['far', 'early'], moves: ['rising', 'mountain', 'hands', 'twins'] },
    { intent: 'bait', weight: 1.8, phase: 2, suits: ['near', 'greedy'], moves: ['rising', 'step', 'door', 'returning'] },
  ],
  signature: { cooldown: 26, moves: ['storm', 'mountain'], enraged: ['storm', 'twins'] },
  storm: { warn: 1, time: 4, width: 230, turn: 0.35, hitGap: 0.6, share: 0.3, fists: 26, speed: 1050, seed: 7502 },
  bow: { time: 1.6, down: [0.1, 0.5], up: [0.95, 1.35], robe: 1 },
  breath: { windup: 3, still: 0, marks: 5, stun: 1, strong: ['ultimate'], worth: { normal: 1, heavy: 3, skill: 3, parry: 3 }, apart: { heavy: 0.5 }, pull: 70, hits: 3, spares: 0.5 },
  room: { edge: 130, nearBurst: 150 },
};

export const PASH_VIEW = {
  clash: { startRadius: 20, endRadius: 120, duration: 0.3, lineWidth: 8 },
  sentBack: { startRadius: 30, endRadius: 130, duration: 0.3, lineWidth: 9 },
  slam: { magnitude: 7, duration: 0.2, decay: true },
  rising: { deep: '#05060f', eye: '#ff6a5a', shards: 12 },
  fist: { edge: '#2b1d2b', wind: '#ffffff', trail: 5, bandage: '#f7efdc' },
};
