import { AI_LOD } from '../data/enemies.js';

export class AiLodSystem {
  constructor() {
    this.tick = 0;
    this.waited = new WeakMap();
  }

  static isActive(enemy, player) {
    return enemy.state !== 'idle' || Math.hypot(enemy.x - player.x, enemy.y - player.y) <= AI_LOD.activeRange;
  }

  static pace(enemy, player) {
    if (enemy.state !== 'idle') return 1;
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (distance <= AI_LOD.fullRange) return 1;
    return distance <= AI_LOD.activeRange ? AI_LOD.restEvery : AI_LOD.farEvery;
  }

  static active(enemies, player) {
    return enemies.filter((enemy) => AiLodSystem.isActive(enemy, player));
  }

  update(dt, clock, world) {
    const { waited } = this;
    this.tick++;
    for (const [index, enemy] of world.enemies.entries()) {
      const every = AiLodSystem.pace(enemy, world.player);
      const step = every === 1 ? dt : (waited.get(enemy) ?? 0) + dt;
      const due = (this.tick + index) % every === 0;
      waited.set(enemy, due ? 0 : step);
      if (due) enemy.update(step, clock, world);
    }
  }
}
