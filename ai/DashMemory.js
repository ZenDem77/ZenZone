import { APEX_AI } from '../data/zen.js';

export class DashMemory {
  constructor(enemy) {
    this.enemy = enemy;
    this.lean = 0;
    this.lastDashAt = null;
    this.readAt = -Infinity;
  }

  get known() {
    return Math.abs(this.lean) >= APEX_AI.dash.known ? Math.sign(this.lean) : 0;
  }

  watch(player, dt, dodging) {
    const { forget, learn } = APEX_AI.dash;
    this.lean *= Math.exp(-forget * dt);
    this.lastDashAt ??= player.lastDashAt;
    if (player.lastDashAt === this.lastDashAt) return;
    this.lastDashAt = player.lastDashAt;
    if (!dodging) return;
    const side = this.sideOf(player);
    if (side !== 0 && side === this.known) this.readAt = this.enemy.time;
    this.lean += (side - this.lean) * learn;
  }

  sideOf(player) {
    const { enemy } = this;
    const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    const { x, y } = player.dashDirection;
    const across = y * Math.cos(angle) - x * Math.sin(angle);
    return Math.abs(across) < APEX_AI.dash.sideways ? 0 : Math.sign(across);
  }
}
