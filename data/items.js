export const RARITIES = {
  common: { name: 'Common', color: '#cfd8e3', ink: '#5d6470' },
  rare: { name: 'Rare', color: '#4fc3ff', ink: '#2f6a8c' },
  epic: { name: 'Epic', color: '#c77dff', ink: '#6b3f8c' },
};

const MATERIAL_SHAPES = {
  shard: { name: 'Shard', rarity: 'common', shape: 'diamond' },
  crystal: { name: 'Crystal', rarity: 'rare', shape: 'hexagon' },
  core: { name: 'Core', rarity: 'epic', shape: 'core' },
};

const MATERIAL_EXP = {
  1: { shard: 10, crystal: 50, core: 250 },
  2: { shard: 50, crystal: 250, core: 1250 },
  3: { shard: 250, crystal: 1250, core: 6250 },
};

const MATERIAL_STACK_LIMIT = 9999;

export const ITEMS = Object.fromEntries(Object.entries(MATERIAL_EXP).flatMap(([difficulty, values]) => (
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

export function getItem(id) {
  return ITEMS[id] ?? null;
}

export function rarityColor(item) {
  return RARITIES[item.rarity].color;
}

export function materialsFor(difficulty) {
  return Object.values(ITEMS)
    .filter((item) => item.type === 'material' && item.difficulty === difficulty)
    .sort((a, b) => b.exp - a.exp);
}
