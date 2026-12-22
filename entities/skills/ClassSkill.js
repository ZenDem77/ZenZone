import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

export class ClassSkill {
  constructor(settings, player) {
    this.settings = settings;
    this.player = player;
    this.readyAt = -Infinity;
  }

  isReady(clock) {
    return clock >= this.readyAt - CONFIG.loop.timeEpsilon;
  }

  cooldownRemaining(clock) {
    return Math.max(0, this.readyAt - clock);
  }

  cooldownProgress(clock) {
    return 1 - Math.min(1, this.cooldownRemaining(clock) / this.settings.cooldown);
  }

  use(clock, world, moveDirection) {
    if (!this.isReady(clock) || this.player.isHeavyDashing()) return false;
    this.readyAt = clock + this.settings.cooldown;
    this.activate(clock, world, moveDirection);
    return true;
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

  absorb(amount) {
    return amount;
  }

  moveMultiplier() {
    return 1;
  }

  renderGround() {}

  render() {}
}
