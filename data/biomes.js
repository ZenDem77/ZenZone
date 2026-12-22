export const BIOMES = {
  snow: { weather: 'snow', trees: ['snowpine', 'snowpine', 'crystal'], plants: { tufts: 0.35, flowers: 0.3, stones: 0.8, pinwheels: 0 }, marks: { kind: 'drift', area: 52000, minSize: 60, maxSize: 170 } },
  desert: { weather: 'sand', trees: ['cactus', 'cactus', 'palm', 'deadwood'], plants: { tufts: 0.16, flowers: 0.12, stones: 1, pinwheels: 0 }, marks: { kind: 'dune', area: 44000, minSize: 90, maxSize: 230 } },
};

export const BIOME_SHAPE = { power: 3, blend: 170, softSteps: 14, steps: 180, waves: [{ count: 7, amount: 0.035 }, { count: 13, amount: 0.018 }], probes: 5, enterDepth: 60 };
