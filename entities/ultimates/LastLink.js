import { CONFIG } from '../../data/config.js';
import { CURRENT } from '../../data/dagger/current.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { BoltStep } from '../dagger/BoltStep.js';
import { Ultimate } from './Ultimate.js';

const EPSILON = CONFIG.loop.timeEpsilon;

export class LastLink extends Ultimate {
  constructor(settings, player, opener) {
    super(settings, player);
    this.opener = opener;
    this.target = null;
    this.strength = 0;
    this.combos = 0;
    this.spot = null;
    this.pending = false;
  }

  get finished() {
    return Math.min(this.player.cuts.row.finished, this.settings.multipliers.length - 1);
  }

  get multiplier() {
    return this.settings.multipliers[this.finished];
  }

  get strongest() {
    return this.combos === this.settings.multipliers.length - 1;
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
    this.combos = this.finished;
    this.spot = BoltStep.across(player, this.target, this.opener.domain, world, 0);
    this.aim(world);
    if (this.settings.scene) world.startUltimate(this);
    else {
      this.land(clock, world);
      this.landAgain(clock, world);
    }
    return true;
  }

  cross(world) {
    const { player, spot } = this;
    if (!spot) return;
    Object.assign(player, { x: spot.x, y: spot.y });
    player.body.figure.reset();
    player.view = null;
    player.updateView(world);
  }

  land(clock, world) {
    const { player, settings, strongest } = this;
    this.pending = strongest;
    this.hit(strongest ? settings.split[0] : 1, clock, world);
    player.scroll?.onLastLink(player.cuts.row.finished);
    this.cross(world);
    if (!strongest) this.finish(clock);
  }

  landAgain(clock, world) {
    if (!this.pending) return;
    this.pending = false;
    const strike = () => this.hit(this.settings.split[1], clock, world, true);
    if (world.damageNumbers) world.damageNumbers.seconded(strike);
    else strike();
    this.finish(clock);
  }

  hit(share, clock, world, follows = false) {
    const { player, target, strength, settings } = this;
    for (const enemy of this.targets) {
      CombatSystem.resolveHit(player, enemy, { attackType: 'ultimate', clock, world, follows, multiplier: share * (enemy === target ? strength : settings.others) });
    }
  }

  finish(clock) {
    const { player, opener, settings } = this;
    player.current.spend(CURRENT.links);
    opener.end(clock);
    this.targets.filter(({ alive }) => alive).forEach((enemy) => enemy.applyStagger(clock, settings.stun));
    player.guard(clock, CONFIG.ultimate.guardAfter);
  }
}
