import { POISON } from '../data/kiyo/fight.js';
import { DamageSystem } from '../systems/DamageSystem.js';

export class Poison {
  constructor() {
    this.now = 0;
    this.clear();
  }

  get left() {
    return Math.max(0, this.endsAt - this.now);
  }

  clear() {
    this.doses = 0;
    this.endsAt = -Infinity;
  }

  add(clock) {
    this.now = clock;
    this.doses = Math.min(POISON.most, this.doses + 1);
    this.endsAt = clock + POISON.lasts;
  }

  share(seconds) {
    return POISON.share * this.doses * seconds;
  }

  update(player, clock) {
    if (this.doses === 0 || !player.alive) return;
    const until = Math.min(clock, this.endsAt);
    if (!player.beyondHarm && !player.isImmune?.(clock)) DamageSystem.drain(player, player.maxHp * this.share(until - this.now));
    this.now = clock;
    if (this.left <= 1e-6) this.clear();
  }

  status(clock) {
    const remaining = this.endsAt - clock;
    if (this.doses === 0 || remaining <= 1e-6) return null;
    return { id: 'poison', count: this.doses, remaining, duration: POISON.lasts, values: { drainPct: Number((POISON.share * this.doses * 100).toFixed(1)), most: POISON.most } };
  }
}
