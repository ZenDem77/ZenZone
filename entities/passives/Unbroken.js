import { CONFIG } from '../../data/config.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ThreadSnap } from '../../effects/katana/ThreadSnap.js';
import { ClassPassive } from './ClassPassive.js';

const LOSSES = { red: 'lostRed', gold: 'lostGold' };

export class Unbroken extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.stacks = 0;
    this.until = -Infinity;
  }

  get threads() {
    return this.stacks;
  }

  get bonus() {
    return this.settings.share * this.stacks;
  }

  damageDealt() {
    return 1 + this.bonus;
  }

  onDefense(clock, world) {
    const { most, lasts, pitchStep } = this.settings;
    const grown = this.stacks < most;
    this.stacks = Math.min(most, this.stacks + 1);
    this.until = clock + lasts;
    this.player.scroll?.onThreads(this.stacks, most);
    if (grown) world.sound('threadDrawn', { pitch: 2 ** (pitchStep[this.stacks - 1] / 12) });
  }

  onWound(type, clock, world) {
    const lost = Math.min(this.stacks, this.settings[LOSSES[type]] ?? 0);
    if (lost === 0) return;
    world.effects.add(new ThreadSnap(this.player.body.threads.chains.slice(-lost)));
    world.sound('threadSnap');
    this.stacks -= lost;
    if (this.stacks === 0) this.reset();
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
    this.stacks = Math.min(most, stacks);
    this.until = clock + Math.min(left, lasts);
  }

  status(clock) {
    return this.stacks > 0 ? StatusSystem.timed('unbroken', this.until, this.settings.lasts, clock, { bonusPct: StatusSystem.percent(this.bonus) }) : null;
  }
}
