import { CONFIG } from '../data/config.js';

export class Comfort {
  static shake = 1;

  static reduceFlashes = false;

  static hideCompanion = false;

  static strongLanguage = true;

  static get settings() {
    return { shake: Comfort.shake, reduceFlashes: Comfort.reduceFlashes, hideCompanion: Comfort.hideCompanion, strongLanguage: Comfort.strongLanguage };
  }

  static apply({ shake, reduceFlashes, hideCompanion = false, strongLanguage = true }) {
    Comfort.hideCompanion = hideCompanion;
    Comfort.strongLanguage = strongLanguage;
    Comfort.shake = shake;
    Comfort.reduceFlashes = reduceFlashes;
  }

  static cycleShake() {
    const { shakeLevels } = CONFIG.comfort;
    Comfort.shake = shakeLevels[(shakeLevels.indexOf(Comfort.shake) + 1) % shakeLevels.length];
  }

  static toggleFlashes() {
    Comfort.reduceFlashes = !Comfort.reduceFlashes;
  }

  static toggleCompanion() {
    Comfort.hideCompanion = !Comfort.hideCompanion;
  }

  static toggleLanguage() {
    Comfort.strongLanguage = !Comfort.strongLanguage;
  }

  static flash(opacity) {
    return Comfort.reduceFlashes ? opacity * CONFIG.comfort.reducedFlash : opacity;
  }
}
