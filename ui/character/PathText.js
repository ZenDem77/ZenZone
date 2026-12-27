import { AIM_TEXT } from '../../data/targetLock.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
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

  static minor(minor, branch, classDef, simple = false) {
    const target = { passive: branch.passive, heavy: { ...classDef.heavy, ...branch.heavy }, skill: branch.next.skill }[minor.target];
    const before = ClassSystem.improved(target, branch, minor.target, branch.minors.indexOf(minor));
    const values = Object.entries(minor.changes).filter(([, value]) => typeof value === 'number').flatMap(([key, value]) => [
      [key, value],
      [`${key}Pct`, Math.round(value * 100)],
      [`${key}From`, before[key]],
      [`${key}FromPct`, Math.round(before[key] * 100)],
    ]);
    return TutorialText.pick(minor.text, simple, Object.fromEntries(values));
  }

  static describe(ability, classDef, simple = false) {
    return TutorialText.pick(ability.text, simple, PathText.values(ability, classDef));
  }

  static explain(ability, classDef, simple = false) {
    const text = PathText.describe(ability, classDef, simple);
    return ability.aimed ? `${text} ${TutorialText.pick(AIM_TEXT.explain, simple)}` : text;
  }
}
