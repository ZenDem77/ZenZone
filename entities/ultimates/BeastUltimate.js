import { CONFIG } from '../../data/config.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { Ultimate } from './Ultimate.js';

export class BeastUltimate extends Ultimate {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.until = -Infinity;
  }

  empower(clock) {
    this.until = clock + this.settings.duration;
    this.player.beasts.note(clock);
  }

  beastBoost(clock) {
    return clock < this.until - CONFIG.loop.timeEpsilon ? this.settings.boost : null;
  }

  saveBuff(clock) {
    return { left: Math.max(0, this.until - clock) };
  }

  restoreBuff({ left }, clock) {
    if (left > 0) this.until = clock + Math.min(left, this.settings.duration);
  }

  status(clock) {
    const { duration, status, boost } = this.settings;
    return StatusSystem.timed(status, this.until, duration, clock, {
      hastePct: StatusSystem.percent((boost.haste ?? 1) - 1),
      damagePct: StatusSystem.percent((boost.damage ?? 1) - 1),
      reachPct: StatusSystem.percent((boost.reach ?? 1) - 1),
      clawMultiplier: boost.claws?.multiplier ?? 0,
    });
  }
}
