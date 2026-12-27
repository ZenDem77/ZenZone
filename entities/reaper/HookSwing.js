const DEGREES = Math.PI / 180;

export class HookSwing {
  constructor(player, enemy, { duration, turn, gap }, clock, side) {
    Object.assign(this, { player, enemy, duration, startedAt: clock });
    this.turn = turn * DEGREES * side;
    this.from = Math.atan2(enemy.y - player.y, enemy.x - player.x);
    this.near = Math.max(player.radius + enemy.radius + gap, Math.min(Math.hypot(enemy.x - player.x, enemy.y - player.y), player.radius + enemy.radius + gap * 5));
    this.finished = false;
  }

  update(clock, world) {
    const share = Math.min(1, (clock - this.startedAt) / this.duration);
    const angle = this.from + this.turn * (1 - (1 - share) ** 2);
    const spot = { x: this.player.x + Math.cos(angle) * this.near, y: this.player.y + Math.sin(angle) * this.near };
    if (!this.enemy.alive || world.map.blocksEntity({ ...spot, radius: this.enemy.radius })) {
      this.finished = true;
      return;
    }
    Object.assign(this.enemy, spot);
    this.enemy.faceToward(this.player);
    if (share >= 1) this.finished = true;
  }
}
