import { DAGGER_COMBO_VIDEO } from '../data/dagger/comboList.js';
import { DAGGER_PATHS } from '../data/dagger/paths.js';
import { ClassSystem } from '../systems/ClassSystem.js';

const PRESS = { click: 'tap', skill: 'skill' };

export class LinkScript {
  static keys({ keys }) {
    return keys;
  }

  static answer(key) {
    const { attack, block, dodge, step } = DAGGER_COMBO_VIDEO;
    if (key === 'guard') return [[attack, 'attack', 0, 'gold'], [{ before: block }, 'space']];
    return [[attack, 'attack', 0, 'red'], [{ before: dodge }, 'dash', -1, 0], [step, 'walk', 0, 0]];
  }

  static script([first, ...rest]) {
    const { follow, place } = DAGGER_COMBO_VIDEO;
    if (PRESS[first]) return [first, ...rest].map((key, index) => [index === 0 ? place.first : place.pace, PRESS[key]]);
    return [...LinkScript.answer(first), ...rest.map((key, index) => [follow[index], PRESS[key]])];
  }

  static scene({ keys, rank }) {
    const { presses, end, scenes } = DAGGER_COMBO_VIDEO;
    return {
      ...(scenes[keys[0]] ?? scenes.place),
      presses,
      path: (path) => (path.length >= rank ? path : ClassSystem.fullPath(DAGGER_PATHS[0], rank)),
      script: [...LinkScript.script(keys), [end, 'pause']],
    };
  }
}
