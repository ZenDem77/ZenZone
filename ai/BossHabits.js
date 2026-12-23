import { BOSS_AI } from '../data/dungeonBosses.js';

export class BossHabits {
  constructor(enemy) {
    this.enemy = enemy;
    this.levels = { early: 0, far: 0, greedy: 0 };
    this.lastDashAt = null;
    this.busy = false;
  }

  note(habit) {
    this.levels[habit] += (1 - this.levels[habit]) * BOSS_AI.habits.learn;
  }

  watch(player, dt) {
    const { enemy, levels } = this;
    const { forget, farDistance, farRate, earlyLead } = BOSS_AI.habits;
    levels.early *= Math.exp(-forget * dt);
    levels.greedy *= Math.exp(-forget * dt);
    const far = Math.hypot(player.x - enemy.x, player.y - enemy.y) > farDistance ? 1 : 0;
    levels.far += (far - levels.far) * (1 - Math.exp(-farRate * dt));
    const busy = player.heavy.charging || player.healSkill.glow > 0;
    if (busy && !this.busy) this.note('greedy');
    this.busy = busy;
    this.lastDashAt ??= player.lastDashAt;
    if (player.lastDashAt === this.lastDashAt) return;
    this.lastDashAt = player.lastDashAt;
    const winding = enemy.state === 'windup' && ['red', 'gold'].includes(enemy.attackType);
    if (winding && enemy.cueRemaining() > earlyLead) this.note('early');
  }

  knows(habit) {
    return this.levels[habit] >= BOSS_AI.habits.known;
  }

  active() {
    return Object.keys(this.levels).filter((habit) => this.knows(habit));
  }
}
