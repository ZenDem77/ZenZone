import { CONFIG } from '../../data/config.js';
import { CURRENT } from '../../data/dagger/current.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { Ultimate } from './Ultimate.js';

const EPSILON = CONFIG.loop.timeEpsilon;

export class LastLink extends Ultimate {
  constructor(settings, player, opener) {
    super(settings, player);
    this.opener = opener;
    this.target = null;
    this.strength = 0;
  }

  get multiplier() {
    const { multipliers } = this.settings;
    return multipliers[Math.min(this.player.cuts.row.finished, multipliers.length - 1)];
  }

  isEarly(clock) {
    return this.opener.domain.age(clock) < this.settings.notBefore - EPSILON;
  }

  isReady(clock) {
    const { player, opener } = this;
    return opener.domain.isOpen && !this.isEarly(clock) && player.current.full && player.lock.target !== null;
  }

  aimShape() {
    return this.opener.aimShape();
  }

  covers(enemy) {
    return enemy.held;
  }

  use(clock, world) {
    if (!this.isReady(clock)) return false;
    const { player } = this;
    this.target = player.lock.target;
    this.strength = this.multiplier;
    this.aim(world);
    if (this.settings.scene) world.startUltimate(this);
    else this.land(clock, world);
    return true;
  }

  land(clock, world) {
    const { player, target, strength, opener, settings } = this;
    player.current.spend(CURRENT.links);
    for (const enemy of this.targets) {
      CombatSystem.resolveHit(player, enemy, { attackType: 'ultimate', clock, world, multiplier: enemy === target ? strength : settings.others });
    }
    player.scroll?.onLastLink(player.cuts.row.finished);
    opener.end(clock);
    this.targets.filter(({ alive }) => alive).forEach((enemy) => enemy.applyStagger(clock, settings.stun));
    player.guard(clock, CONFIG.ultimate.guardAfter);
  }
}
