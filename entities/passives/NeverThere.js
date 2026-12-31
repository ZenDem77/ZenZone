import { CONFIG } from '../../data/config.js';
import { CalloutText } from '../../effects/CalloutText.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { TitleEffect } from '../../systems/TitleEffect.js';
import { ClassPassive } from './ClassPassive.js';

const EPSILON = CONFIG.loop.timeEpsilon;

export class NeverThere extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.until = -Infinity;
    this.left = null;
    this.fooled = new WeakMap();
  }

  seen(clock, left = this.player) {
    this.until = clock + this.settings.lasts;
    this.left = { x: left.x, y: left.y };
  }

  misses(attackType, attacker, clock, world) {
    const { hits, passes, bossRest } = this.settings;
    if (!hits.includes(attackType)) return false;
    const since = clock - (this.fooled.get(attacker) ?? -Infinity);
    if (since < passes - EPSILON) return true;
    if (clock >= this.until - EPSILON) return false;
    if (TitleEffect.isBoss(attacker) && since < bossRest - EPSILON) return false;
    this.fooled.set(attacker, clock);
    this.show(attacker, clock, world);
    return true;
  }

  show(attacker, clock, world) {
    const { player, settings } = this;
    player.showFeedback(settings.miss.text, settings.miss.color, clock);
    world.sound(settings.sound, { at: attacker });
    DaggerArt.leftover(player, this.left, attacker, world);
    world.effects.add(new CalloutText(attacker, settings.lost.text, settings.lost));
    player.scroll?.onMissed();
  }
}
