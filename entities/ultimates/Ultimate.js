import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { DamageSystem } from '../../systems/DamageSystem.js';

export class Ultimate {
  constructor(settings, player) {
    this.settings = settings;
    this.player = player;
    this.charge = 0;
    this.readyAt = -Infinity;
    this.origin = null;
    this.center = null;
    this.targets = [];
    this.lastHit = { target: null, at: -Infinity };
  }

  resume({ charge, readyAt }) {
    this.charge = charge;
    this.readyAt = readyAt;
  }

  gain(hits, target, clock) {
    const { window, share } = CONFIG.ultimate.groupCharge;
    const extra = target !== this.lastHit.target && clock - this.lastHit.at < window;
    if (!extra) this.lastHit = { target, at: clock };
    this.charge = Math.min(1, this.charge + (hits * (extra ? share : 1) * (this.player.blessings?.chargeScale() ?? 1)) / this.settings.chargeHits);
  }

  gainDefense() {
    this.charge = Math.min(1, this.charge + CONFIG.ultimate.defenseCharge);
  }

  get charged() {
    return this.charge >= 1 - CONFIG.loop.timeEpsilon;
  }

  cooldownRemaining(clock) {
    return Math.max(0, this.readyAt - clock);
  }

  cooldownProgress(clock) {
    return 1 - Math.min(1, this.cooldownRemaining(clock) / this.settings.cooldown);
  }

  isReady(clock) {
    return this.charged && clock >= this.readyAt - CONFIG.loop.timeEpsilon;
  }

  missing(clock) {
    const cooling = clock < this.readyAt - CONFIG.loop.timeEpsilon;
    return { charge: this.charged ? null : this.charge, cooldown: cooling ? this.cooldownRemaining(clock) : null };
  }

  use(clock, world) {
    if (!this.isReady(clock) || this.player.isHeavyDashing()) return false;
    this.aim(world);
    if (this.targets.length === 0) {
      world.ultimateHint.show(true);
      return false;
    }
    if (Ultimate.refused(this.targets, world)) return false;
    this.charge = 0;
    this.readyAt = clock + this.settings.cooldown;
    this.player.counters.ultimates++;
    world.startUltimate(this);
    return true;
  }

  static refused(targets, world) {
    if (!targets.every(({ immune, head }) => (head ? head.immune : immune))) return false;
    targets.forEach((target) => DamageSystem.refuse(target, world));
    return true;
  }

  aimShape() {
    const { player } = this;
    const { castRange = 0, castLeast = 0, radius, length, width } = this.settings;
    if (length) return { length, width };
    const distance = Math.min(castRange, Math.max(castLeast, Math.hypot(player.aimPoint.x - player.x, player.aimPoint.y - player.y)));
    return { x: player.x + Math.cos(player.aimAngle) * distance, y: player.y + Math.sin(player.aimAngle) * distance, radius };
  }

  aim(world) {
    const { player } = this;
    const { x = player.x, y = player.y } = this.aimShape(world);
    this.angle = player.aimAngle;
    this.origin = { x: player.x, y: player.y };
    this.center = { x, y };
    this.targets = CombatSystem.apart(world.enemies.filter((enemy) => enemy.alive && this.covers(enemy)));
  }

  covers(enemy) {
    return CombatSystem.circlesOverlap({ x: this.center.x, y: this.center.y, radius: this.settings.radius }, enemy);
  }

  progress() {}

  land(clock, world) {
    for (const enemy of this.targets) {
      const { outcome } = CombatSystem.resolveHit(this.player, enemy, { attackType: 'ultimate', clock, world, multiplier: this.settings.multiplier });
      if (outcome === 'hit' && enemy.alive) this.affect(enemy, clock);
    }
    this.empower(clock);
    this.player.guard(clock, CONFIG.ultimate.guardAfter);
  }

  affect() {}

  empower() {}

  update() {}

  reset() {}

  absorb(amount) {
    return amount;
  }

  moveMultiplier() {
    return 1;
  }

  beastBoost() {
    return null;
  }

  status() {
    return null;
  }

  saveBuff() {
    return null;
  }

  restoreBuff() {}

  render() {}
}
