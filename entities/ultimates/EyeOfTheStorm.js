import { CONFIG } from '../../data/config.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { Ultimate } from './Ultimate.js';

export class EyeOfTheStorm extends Ultimate {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.fastUntil = -Infinity;
  }

  progress(share, world) {
    const { keepDistance, pullStep } = this.settings;
    for (const enemy of this.targets) {
      if (enemy.controlShare < 1) continue;
      enemy.pulledFrom ??= { x: enemy.x, y: enemy.y };
      const dx = this.center.x - enemy.pulledFrom.x;
      const dy = this.center.y - enemy.pulledFrom.y;
      const distance = Math.hypot(dx, dy);
      const wanted = Math.max(0, distance - keepDistance) * share;
      const moved = Math.hypot(enemy.x - enemy.pulledFrom.x, enemy.y - enemy.pulledFrom.y);
      for (let reach = moved + pullStep; reach <= wanted; reach += pullStep) {
        const point = { x: enemy.pulledFrom.x + (dx / distance) * reach, y: enemy.pulledFrom.y + (dy / distance) * reach };
        if (world.map.blocksEntity({ ...point, radius: enemy.radius })) break;
        Object.assign(enemy, point);
      }
    }
  }

  land(clock, world) {
    this.targets.forEach((enemy) => { delete enemy.pulledFrom; });
    super.land(clock, world);
  }

  empower(clock) {
    this.fastUntil = clock + this.settings.duration;
  }

  saveBuff(clock) {
    return { left: Math.max(0, this.fastUntil - clock) };
  }

  restoreBuff({ left }, clock) {
    if (left > 0) this.fastUntil = clock + Math.min(left, this.settings.duration);
  }

  status(clock) {
    const { duration, speedBonus } = this.settings;
    return StatusSystem.timed('eyeOfTheStorm', this.fastUntil, duration, clock, { speedBonusPct: StatusSystem.percent(speedBonus) });
  }

  moveMultiplier(clock) {
    return clock < this.fastUntil - CONFIG.loop.timeEpsilon ? 1 + this.settings.speedBonus : 1;
  }
}
