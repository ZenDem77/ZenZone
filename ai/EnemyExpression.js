import { CONFIG } from '../data/config.js';
import { COMBAT_FACES } from '../data/expressions.js';

export class EnemyExpression {
  constructor(enemy) {
    this.enemy = enemy;
    this.id = this.resting;
    this.changedAt = -Infinity;
    this.state = enemy.state;
    this.stateAt = -Infinity;
    this.reaction = null;
  }

  get settings() {
    return CONFIG.enemyView.face;
  }

  get resting() {
    return this.enemy.fearless ? COMBAT_FACES.bossIdle : COMBAT_FACES.idle;
  }

  get age() {
    return this.enemy.time - this.changedAt;
  }

  react(id, duration) {
    this.reaction = { id, until: this.enemy.time + duration };
  }

  update(player) {
    const { enemy } = this;
    if (enemy.state !== this.state) {
      this.state = enemy.state;
      this.stateAt = enemy.time;
    }
    if (this.reaction && enemy.time >= this.reaction.until) this.reaction = null;
    const next = this.choose(player);
    if (next === this.id) return;
    const drifting = enemy.state === 'chasing' && !this.reaction && this.settledAt === this.stateAt;
    if (drifting && this.age < this.settings.minHold) return;
    this.id = next;
    this.changedAt = enemy.time;
    this.settledAt = this.stateAt;
  }

  snap(player) {
    this.update(player);
    this.changedAt = -Infinity;
  }

  choose(player) {
    const { enemy, reaction, settings } = this;
    if (enemy.state === 'staggered') return COMBAT_FACES.staggered;
    if (enemy.state === 'windup') return COMBAT_FACES.windup[enemy.attackType];
    if (reaction) return reaction.id;
    if (enemy.state === 'busy' && enemy.move?.face) return enemy.move.face;
    if (enemy.brain?.heavyDodge.active) return COMBAT_FACES.dodge;
    if (enemy.state === 'alerted') return COMBAT_FACES.alerted;
    if (enemy.state === 'recovery') return enemy.time - this.stateAt < settings.strikeTime ? COMBAT_FACES.strike : COMBAT_FACES.recovery;
    if (!player.alive) return COMBAT_FACES.victory;
    if (enemy.state === 'returning') return COMBAT_FACES.returning;
    if (enemy.state === 'idle') return this.resting;
    if (!enemy.fearless && enemy.hp <= enemy.maxHp * settings.lowHp) return COMBAT_FACES.lowHp;
    return COMBAT_FACES.chasing[enemy.brain?.mode] ?? COMBAT_FACES.chase;
  }

  intensity() {
    const { enemy } = this;
    if (enemy.state !== 'windup') return 1;
    return Math.min(1, Math.max(0, (enemy.time - enemy.windupStartedAt) / (enemy.hitAt - enemy.windupStartedAt)));
  }
}
