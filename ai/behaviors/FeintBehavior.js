import { CONFIG } from '../../data/config.js';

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
    const feint = !force && !this.lastWasFeint && chance > 0 && Math.random() < chance;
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
    if (Math.random() >= this.settings.followChance) {
      enemy.planAttack();
      return;
    }
    const { attackStyle: style, attackType: type } = enemy;
    brain.resetPlan();
    brain.queued = { style, type, at: enemy.time + this.settings.followDelay, force: true };
  }
}
