import { SaveSystem } from '../systems/SaveSystem.js';
import { CONFIG } from '../data/config.js';
import { UiSounds } from './UiSounds.js';

export class TextEntry {
  constructor(value = '') {
    this.set(value);
  }

  set(value) {
    this.value = value;
    this.age = 0;
  }

  get name() {
    return SaveSystem.cleanName(this.value);
  }

  get caretShown() {
    return this.age % CONFIG.menus.namePrompt.blink < CONFIG.menus.namePrompt.blink / 2;
  }

  update(realDt, input) {
    this.age += realDt;
    for (const key of input.typed) {
      const next = key === 'Backspace' ? this.value.slice(0, -1) : `${this.value}${key}`.slice(0, CONFIG.save.nameLength);
      UiSounds.emit(next === this.value ? 'uiFail' : 'guideInk');
      this.set(next);
    }
  }
}
