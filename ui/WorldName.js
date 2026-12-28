import { AREAS } from '../data/areas.js';
import { WORLD_TEXT } from '../data/crossing.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Run } from '../world/Run.js';

export class WorldName {
  static count(difficulty, simple = false) {
    return TutorialText.pick(WORLD_TEXT.count, simple, { number: difficulty, total: AREAS.length });
  }

  static line(difficulty, simple = false) {
    return `${WorldName.count(difficulty, simple)} · ${Run.difficultyName(difficulty)}`;
  }
}
