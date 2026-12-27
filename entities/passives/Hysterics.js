import { CONFIG } from '../../data/config.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { WoundSystem } from '../../systems/WoundSystem.js';
import { ClassPassive } from './ClassPassive.js';

const SOURCE = 'hysterics';

export class Hysterics extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.stacks = 0;
    this.until = -Infinity;
  }

  reset() {
    this.keep(0, -Infinity);
  }

  detach() {
    StatSystem.removeSource(this.player, SOURCE);
  }

  get bonus() {
    return this.settings.share * this.stacks;
  }

  keep(stacks, until) {
    this.stacks = stacks;
    this.until = until;
    StatSystem.removeSource(this.player, SOURCE);
    if (stacks > 0) StatSystem.addModifier(this.player, { source: SOURCE, stat: 'attackSpeed', type: 'percent', value: 1 / (1 + this.bonus) - 1 });
  }

  damageDealt(target = null) {
    const wound = WoundSystem.isOpen(target) ? 1 + this.player.woundBonus : 1;
    return wound * (this.player.ultimate?.rage() ?? 1);
  }

  onFinish(clock) {
    this.keep(Math.min(this.settings.most, this.stacks + 1), clock + this.settings.lasts);
  }

  onDrop() {
    this.reset();
  }

  update(clock) {
    if (this.stacks > 0 && clock >= this.until - CONFIG.loop.timeEpsilon) this.reset();
  }

  saveBuff(clock) {
    return { left: Math.max(0, this.until - clock), stacks: this.stacks };
  }

  restoreBuff({ left, stacks }, clock) {
    const { most, lasts } = this.settings;
    if (!(left > 0) || !Number.isInteger(stacks) || stacks < 1) return;
    this.keep(Math.min(most, stacks), clock + Math.min(left, lasts));
  }

  status(clock) {
    return this.stacks > 0 ? StatusSystem.timed('hysterics', this.until, this.settings.lasts, clock, { hastePct: StatusSystem.percent(this.bonus) }) : null;
  }
}
