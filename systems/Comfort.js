import { CONFIG } from '../data/config.js';

export class Comfort {
  static shake = 1;

  static reduceFlashes = false;

  static hideCompanion = false;

  static get settings() {
    return { shake: Comfort.shake, reduceFlashes: Comfort.reduceFlashes, hideCompanion: Comfort.hideCompanion };
  }

  static apply({ shake, reduceFlashes, hideCompanion = false }) {
    Comfort.hideCompanion = hideCompanion;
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

  static flash(opacity) {
    return Comfort.reduceFlashes ? opacity * CONFIG.comfort.reducedFlash : opacity;
  }
}
