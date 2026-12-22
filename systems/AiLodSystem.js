import { AI_LOD } from '../data/enemies.js';

export class AiLodSystem {
  constructor() {
    this.farTime = 0;
  }

  static isActive(enemy, player) {
    return enemy.state !== 'idle' || Math.hypot(enemy.x - player.x, enemy.y - player.y) <= AI_LOD.activeRange;
  }

  static active(enemies, player) {
    return enemies.filter((enemy) => AiLodSystem.isActive(enemy, player));
  }

  update(dt, clock, world) {
    this.farTime += dt;
    const farStep = this.farTime >= AI_LOD.farInterval ? this.farTime : 0;
    if (farStep > 0) this.farTime = 0;
    for (const enemy of world.enemies) {
      if (AiLodSystem.isActive(enemy, world.player)) enemy.update(dt, clock, world);
      else if (farStep > 0) enemy.update(farStep, clock, world);
    }
  }
}
