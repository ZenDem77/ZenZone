import { SPEED_WORDS } from '../data/speedWords.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class SpeedWords {
  static pick(key, value, simple = false) {
    const step = SPEED_WORDS[key]?.find(({ upTo }) => value <= upTo);
    return step ? TutorialText.pick(step.word, simple) : null;
  }
}
