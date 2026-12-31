import { MATERIAL_WORTH } from '../data/items.js';

export class MaterialWorth {
  static share(from, difficulty) {
    return MATERIAL_WORTH[difficulty]?.[from] ?? 1;
  }

  static of(item, difficulty) {
    return Math.max(1, Math.round(item.exp * MaterialWorth.share(item.difficulty, difficulty)));
  }

  static fades(difficulty) {
    return MaterialWorth.share(difficulty, difficulty + 1) < 1;
  }
}
