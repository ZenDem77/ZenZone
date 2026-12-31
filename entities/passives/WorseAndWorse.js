import { CONFIG } from '../../data/config.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ClassPassive } from './ClassPassive.js';

export class WorseAndWorse extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.count = 0;
    this.until = -Infinity;
  }

  get bonus() {
    return this.settings.share * this.count;
  }

  get full() {
    return this.count === this.settings.most;
  }

  onFinish(clock, world) {
    const { most, lasts, sounds } = this.settings;
    const grown = this.count < most;
    this.count = Math.min(most, this.count + 1);
    this.until = clock + lasts;
    if (!grown || this.count < 2) return;
    if (this.full) world.sound(sounds.full);
    else world.sound(sounds.up, { pitch: sounds.deeper ** (this.count - 2), gain: 1 + sounds.louder * (this.count - 2) });
  }

  lose(world) {
    const { count } = this;
    this.reset();
    if (count > 1) world.sound(this.settings.sounds.lost);
    return count;
  }

  onHurt(type, world) {
    return this.settings.breaks.includes(type) ? this.lose(world) : 0;
  }

  update(clock) {
    if (this.count > 0 && clock >= this.until - CONFIG.loop.timeEpsilon) this.reset();
  }

  save(clock) {
    return { left: Math.max(0, this.until - clock), count: this.count };
  }

  load(data, clock) {
    const { most, lasts } = this.settings;
    if (!(data?.left > 0) || !Number.isInteger(data.count) || data.count < 1) return;
    this.count = Math.min(most, data.count);
    this.until = clock + Math.min(data.left, lasts);
  }

  status(clock) {
    return this.count > 0 ? StatusSystem.timed('worseAndWorse', this.until, this.settings.lasts, clock, { count: this.count, bonusPct: StatusSystem.percent(this.bonus) }) : null;
  }
}
