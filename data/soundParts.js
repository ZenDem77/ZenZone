export const VOID = { D1: 36.71, Eb2: 77.78, Bb2: 116.54, Eb3: 155.56, Ab3: 207.65, Bb3: 233.08, D4: 293.66, Eb4: 311.13, Ab4: 415.3 };

export const AAH = [{ frequency: 720, q: 6, level: 1 }, { frequency: 1150, q: 8, level: 0.7 }, { frequency: 2700, q: 10, level: 0.35 }];
export const OOH = [{ frequency: 340, q: 5, level: 1 }, { frequency: 820, q: 8, level: 0.5 }, { frequency: 2400, q: 10, level: 0.12 }];

const SOFT = { pitch: 0.05, gain: 0.12 };
const SWELL = { from: 0.2, share: 0.14 };
const swelling = (layers = []) => layers.map((layer) => (layer.attack >= SWELL.from ? { swell: SWELL.share, ...layer } : layer));

export const bossRecipe = ({ tones, noises, bells, crackles, ...recipe }) => ({
  priority: true, floor: 0.7, vary: SOFT, ...recipe,
  tones: swelling(tones), noises: swelling(noises), bells: swelling(bells), crackles: swelling(crackles),
});
