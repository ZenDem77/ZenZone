import { USABLE_ITEMS } from './usableItems.js';

export const RARITIES = {
  common: { name: 'Common', color: '#cfd8e3', ink: '#5d6470' },
  rare: { name: 'Rare', color: '#4fc3ff', ink: '#2f6a8c' },
  epic: { name: 'Epic', color: '#c77dff', ink: '#6b3f8c' },
  legendary: { name: 'Legendary', color: '#d9ccff', ink: '#5233a8' },
};

const MATERIAL_SHAPES = {
  shard: { name: 'Shard', rarity: 'common', shape: 'diamond', sound: 'pickup' },
  crystal: { name: 'Crystal', rarity: 'rare', shape: 'hexagon', sound: 'pickupRare' },
  core: { name: 'Core', rarity: 'epic', shape: 'core', sound: 'pickupEpic' },
};

const MATERIAL_EXP = {
  1: { shard: 10, crystal: 50, core: 250 },
  2: { shard: 50, crystal: 250, core: 1250 },
  3: { shard: 250, crystal: 1250, core: 6250 },
};

const MATERIAL_STACK_LIMIT = 9999;

export const CLASS_CRYSTAL = {
  id: 'hexaCrystal',
  type: 'classCrystal',
  kind: 'hexa',
  name: 'Hexa Crystal',
  rarity: 'legendary',
  shape: 'hexa',
  sound: 'crystalGain',
  difficulty: 0,
  exp: 0,
  stackLimit: 3,
  lines: ['Zen drops one on each difficulty,', 'the first time you beat him.'],
  hint: 'Spend it on the Class page',
};

export const UPGRADE_CRYSTAL = {
  id: 'pentaCrystal',
  type: 'upgradeCrystal',
  kind: 'penta',
  name: 'Penta Crystal',
  rarity: 'legendary',
  color: '#ffc2e2',
  shape: 'penta',
  sound: 'pentaGain',
  difficulty: 0,
  exp: 0,
  stackLimit: 99,
  permanent: true,
  drop: { tier: 'legend', difficulties: { 2: { chance: 0.1, guaranteedAt: 10 }, 3: { chance: 0.1, guaranteedAt: 8 } } },
  lines: ['Legends past the first world drop one now and then.', 'It never vanishes from the ground.'],
  hint: 'Spend it on the Class page',
};

export const FINAL_CRYSTAL = {
  id: 'octaCrystal',
  type: 'finalCrystal',
  kind: 'octa',
  name: 'Octa Crystal',
  rarity: 'legendary',
  color: '#ffb8a3',
  shape: 'octa',
  sound: 'octaGain',
  difficulty: 0,
  exp: 0,
  stackLimit: 99,
  permanent: true,
  lines: ['Every A-rank dungeon chest', 'on Apex holds one.'],
  hint: 'Spend it on the Class page',
};

export const TOTEM = {
  id: 'totem',
  type: 'totem',
  kind: 'totem',
  name: 'Totem',
  rarity: 'epic',
  color: '#8fe0b4',
  shape: 'totem',
  sound: 'totemGain',
  difficulty: 0,
  exp: 0,
  stackLimit: 3,
  permanent: true,
  lines: ['A deadly hit breaks one instead,', 'and you stand back up at 30% HP.'],
  hint: 'Works by itself',
};

export const TOTEM_BREAK = {
  share: 0.3,
  guard: 2,
  rest: 180,
  reach: 220,
  knockback: { distance: 130, duration: 0.3, easePower: 3 },
  color: '#8fe0b4',
  ring: { startRadius: 24, endRadius: 230, duration: 0.55, lineWidth: 10 },
  sparks: { count: 22, duration: 0.6, speed: 420, size: 7 },
  shake: { magnitude: 9, duration: 0.3, decay: true },
  stop: 0.14,
  view: { duration: 1.25, crackFor: 0.3, lift: 108, radius: 22, fall: 260, spread: 46, spin: 1.3, shiver: 2.4, glow: 74, crack: [[0.1, -1.5], [-0.25, -0.75], [0.2, -0.25], [-0.2, 0.3], [0.22, 0.8], [0, 1.5]] },
};

export const STORY_BLOSSOM = {
  id: 'fifthFlower',
  type: 'keepsake',
  kind: 'blossom',
  name: 'The Fifth Flower',
  rarity: 'legendary',
  color: '#ffffff',
  shape: 'blossom',
  sound: 'pickupEpic',
  difficulty: 0,
  exp: 0,
  stackLimit: 1,
  permanent: true,
  lines: ['Ebba picked five this year.', 'This one is not for a grave.'],
  hint: 'Give it to him',
};

const MATERIALS = Object.fromEntries(Object.entries(MATERIAL_EXP).flatMap(([difficulty, values]) => (
  Object.entries(values).map(([kind, exp]) => {
    const id = `${kind}${difficulty}`;
    return [id, {
      id,
      type: 'material',
      kind,
      difficulty: Number(difficulty),
      stackLimit: MATERIAL_STACK_LIMIT,
      exp,
      ...MATERIAL_SHAPES[kind],
    }];
  })
)));

export const ITEMS = { ...MATERIALS, [CLASS_CRYSTAL.id]: CLASS_CRYSTAL, [UPGRADE_CRYSTAL.id]: UPGRADE_CRYSTAL, [FINAL_CRYSTAL.id]: FINAL_CRYSTAL, [TOTEM.id]: TOTEM, [STORY_BLOSSOM.id]: STORY_BLOSSOM, ...Object.fromEntries(USABLE_ITEMS.map((item) => [item.id, item])) };

export function getItem(id) {
  return Object.hasOwn(ITEMS, id) ? ITEMS[id] : null;
}

export function rarityColor(item) {
  return item.color ?? RARITIES[item.rarity].color;
}

export function materialsFor(difficulty) {
  return Object.values(ITEMS)
    .filter((item) => item.type === 'material' && item.difficulty === difficulty)
    .sort((a, b) => b.exp - a.exp);
}
