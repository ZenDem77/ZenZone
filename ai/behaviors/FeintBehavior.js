import { CONFIG } from '../../data/config.js';
import { Random } from '../../systems/Random.js';

export class FeintBehavior {
  constructor(brain) {
    this.brain = brain;
    this.name = 'feint';
    this.lastWasFeint = false;
  }

  get settings() {
    return this.brain.settings.feint;
  }

  roll(force) {
    const chance = this.brain.profile.feintChance ?? 0;
    const feint = !force && !this.lastWasFeint && chance > 0 && Random.next() < chance;
    this.lastWasFeint = feint;
    return feint;
  }

  cancelTime(enemy, windup) {
    const neutral = enemy.attackType === 'normal' ? windup : windup - CONFIG.combat.flashDuration;
    return enemy.time + neutral * this.settings.cancelAt;
  }

  recovery() {
    return this.settings.recovery;
  }

  onCancelled() {
    const { brain } = this;
    const { enemy } = brain;
    if (Random.next() >= this.settings.followChance) {
      enemy.planAttack();
      return;
    }
    const { attackStyle: style, attackType: type } = enemy;
    brain.resetPlan();
    brain.queued = { style, type, at: enemy.time + this.settings.followDelay, force: true };
  }
}
