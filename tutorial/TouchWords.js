import { TOUCH_CAPS, TOUCH_KEYS, TOUCH_WORDS } from '../data/touchWords.js';
import { TouchMode } from '../systems/TouchMode.js';

export class TouchWords {
  static keys() {
    return TouchMode.on ? TOUCH_KEYS : {};
  }

  static of(entry) {
    return (TouchMode.on && entry.touch) || entry;
  }

  static say(text) {
    if (!TouchMode.on) return text;
    return TOUCH_WORDS.reduce((said, [pattern, words]) => said.replace(pattern, words), text);
  }

  static caps(keys) {
    if (!TouchMode.on) return keys.map((key) => ({ label: key, keys: [key] }));
    const labels = [...new Set(keys.map((key) => TOUCH_CAPS[key] ?? key))];
    return labels.map((label) => ({ label, keys: keys.filter((key) => (TOUCH_CAPS[key] ?? key) === label) }));
  }
}
