import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { TargetLock } from '../../systems/TargetLock.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { Ultimate } from './Ultimate.js';

const EPSILON = CONFIG.loop.timeEpsilon;

export class AgonyDivine extends Ultimate {
  constructor(settings, player) {
    super(settings, player);
    this.until = -Infinity;
    this.sceneReadyAt = -Infinity;
    this.uses = 0;
  }

  resume(previous) {
    super.resume(previous);
    const { until = -Infinity, sceneReadyAt = -Infinity, uses = 0 } = previous;
    Object.assign(this, { until, sceneReadyAt, uses });
  }

  reset() {
    this.until = -Infinity;
    this.uses = 0;
  }

  meetBoss() {
    this.uses = 0;
  }

  isActive(clock) {
    return clock < this.until - EPSILON;
  }

  aim(world) {
    super.aim(world);
    this.targets = CombatSystem.apart(world.enemies.filter((enemy) => enemy.alive && TargetLock.gap(this.player, enemy) < this.settings.reach));
  }

  use(clock, world) {
    if (this.player.drinking) return false;
    this.full = this.showsFull(clock, world);
    if (!super.use(clock, world)) return false;
    if (world.boss) this.uses++;
    else if (this.full) this.sceneReadyAt = clock + this.settings.scene.rest;
    return true;
  }

  showsFull(clock, world) {
    if (!world.boss) return clock >= this.sceneReadyAt - EPSILON;
    return this.uses % this.settings.scene.every === 0;
  }

  land(clock) {
    this.until = clock + this.settings.duration;
    this.player.guard(clock, CONFIG.ultimate.guardAfter);
    this.player.scroll?.onAgony(clock);
  }

  rage() {
    return this.player.now < this.until - EPSILON ? 1 + this.settings.damage : 1;
  }

  absorb(amount, clock) {
    return this.isActive(clock) ? amount * (1 - this.settings.reduction) : amount;
  }

  slips(type, count, clock) {
    return this.isActive(clock) ? this.settings.slips[type] ?? count : count;
  }

  shortenStun(duration, clock) {
    return this.isActive(clock) ? duration * (1 - this.settings.stunCut) : duration;
  }

  update(dt, clock, world) {
    if (clock - this.player.lastCombatAt > this.settings.scene.calm) this.sceneReadyAt = Math.min(this.sceneReadyAt, clock);
    if (!this.isActive(clock)) return;
    const mark = this.player.blood.bleed(this.player, this.settings.bleed * dt);
    if (mark !== null) this.player.tellBlood(mark, world);
  }

  left(clock) {
    return Math.max(0, this.until - clock);
  }

  saveBuff(clock) {
    return { left: this.left(clock) };
  }

  restoreBuff({ left }, clock) {
    if (left > 0) this.until = clock + Math.min(left, this.settings.duration);
  }

  saveScenes(clock) {
    return { rest: Math.max(0, this.sceneReadyAt - clock), uses: this.uses };
  }

  restoreScenes(data, clock) {
    if (data?.rest > 0) this.sceneReadyAt = clock + Math.min(data.rest, this.settings.scene.rest);
    if (Number.isInteger(data?.uses) && data.uses > 0) this.uses = data.uses;
  }

  status(clock) {
    const { duration, reduction, stunCut, damage } = this.settings;
    return StatusSystem.timed('agonyDivine', this.until, duration, clock, { reductionPct: StatusSystem.percent(reduction), stunCutPct: StatusSystem.percent(stunCut), damagePct: StatusSystem.percent(damage) });
  }
}
