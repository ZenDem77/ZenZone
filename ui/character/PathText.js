import { TutorialText } from '../../tutorial/TutorialText.js';

export class PathText {
  static values(ability, classDef) {
    const numbers = Object.entries(ability).filter(([, value]) => typeof value === 'number');
    const percent = (value) => Math.round(value * 100);
    return {
      ...Object.fromEntries(numbers),
      ...Object.fromEntries(numbers.map(([key, value]) => [`${key}Pct`, percent(value)])),
      ...Object.fromEntries(numbers.map(([key, value]) => [`${key}Less`, percent(1 - value)])),
      shield: percent(ability.shieldShare ?? 0),
      baseAttackSpeed: classDef.stats.attackSpeed,
    };
  }

  static describe(ability, classDef, simple = false) {
    return TutorialText.pick(ability.text, simple, PathText.values(ability, classDef));
  }
}
