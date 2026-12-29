import { COMBO_VIDEO } from '../data/reaper/comboList.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { REAPER_PATHS } from '../data/reaper/paths.js';

const [PATH] = REAPER_PATHS;
const HELD = { hold1: 1, hold2: 2, hold3: 3 };

export class ComboScript {
  static keys({ keys, lead = [] }) {
    return [...lead, ...keys];
  }

  static kind(key) {
    return HELD[key] ? 'hold' : key;
  }

  static wait(kind, before) {
    const { first, waits } = COMBO_VIDEO;
    return before ? waits[before][kind] : first[kind];
  }

  static press(key, before) {
    const kind = ComboScript.kind(key);
    const wait = ComboScript.wait(kind, before);
    const { hit, step, charges } = COMBO_VIDEO;
    if (kind === 'hold') return [[wait, 'hold'], [{ charged: charges[HELD[key] - 1] }, 'release']];
    if (kind === 'dodge') return [[wait, 'attack', 0, 'red'], [{ before: hit }, 'dash', -1, 0], [step, 'walk', 0, 0]];
    return [[wait, kind === 'click' ? 'tap' : 'skill']];
  }

  static scene(row) {
    const { places, end, presses } = COMBO_VIDEO;
    const keys = ComboScript.keys(row);
    const kinds = keys.map(ComboScript.kind);
    const place = kinds.includes('dodge') ? places.dodge : kinds.includes('hold') ? places.hold : places.near;
    return {
      ...place,
      blood: row.blood ?? 0,
      presses,
      path: (path) => (path.length >= row.rank ? path : ClassSystem.fullPath(PATH, row.rank)),
      script: [...keys.flatMap((key, index) => ComboScript.press(key, kinds[index - 1])), [end, 'pause']],
    };
  }
}
