import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

export class ClassSkill {
  constructor(settings, player) {
    this.settings = settings;
    this.player = player;
    this.readyAt = -Infinity;
    this.pending = null;
  }

  isReady(clock) {
    return clock >= this.readyAt - CONFIG.loop.timeEpsilon;
  }

  get cooldown() {
    return this.settings.cooldown * (this.player.blessings?.cooldownScale() ?? 1);
  }

  cooldownRemaining(clock) {
    return Math.max(0, this.readyAt - clock);
  }

  cooldownProgress(clock) {
    return 1 - Math.min(1, this.cooldownRemaining(clock) / this.cooldown);
  }

  use(clock, world, moveDirection) {
    if (this.pending || !this.isReady(clock) || this.player.isHeavyDashing()) return false;
    this.readyAt = clock + this.cooldown;
    this.pending = { at: clock, moveDirection };
    world.startSkillCast(this);
    return true;
  }

  tick(dt, clock, world) {
    if (this.pending && clock > this.pending.at) {
      const { moveDirection } = this.pending;
      this.activate(clock, world, moveDirection);
      this.complete();
    }
    this.update(dt, clock, world);
  }

  complete() {
    if (!this.pending) return;
    this.pending = null;
    this.player.counters.skills++;
  }

  cancelCast() {
    this.pending = null;
  }

  strike(enemy, multiplier, clock, world) {
    return CombatSystem.resolveHit(this.player, enemy, { attackType: 'skill', clock, world, multiplier }).outcome === 'hit';
  }

  enemiesWithin(world, point, radius) {
    return world.enemies.filter((enemy) => enemy.alive && Math.hypot(enemy.x - point.x, enemy.y - point.y) < radius + enemy.radius);
  }

  activate() {}

  update() {}

  reset() {}

  onSlip() {}

  onDraw() {}

  onLightning() {}

  absorb(amount) {
    return amount;
  }

  moveMultiplier() {
    return 1;
  }

  status() {
    return null;
  }

  extraUses() {
    return null;
  }

  saveBuff() {
    return null;
  }

  restoreBuff() {}

  arrowPierce() {
    return null;
  }

  freesCharge() {
    return false;
  }

  renderGround() {}

  render() {}
}
