import { CONFIG } from '../../data/config.js';

export class RetreatBehavior {
  constructor(brain) {
    this.brain = brain;
    this.name = 'retreat';
    this.until = 0;
    this.endsAt = 0;
  }

  enter({ until, maxTime }) {
    this.until = until;
    this.endsAt = this.brain.enemy.time + maxTime;
  }

  update(dt, seen, distance, world) {
    const { brain } = this;
    const { enemy } = brain;
    brain.mode = this.name;
    if (distance >= this.until || enemy.time >= this.endsAt - CONFIG.loop.timeEpsilon) return true;
    const away = Math.atan2(enemy.y - seen.y, enemy.x - seen.x);
    brain.steer(away, brain.moveSpeed(world, brain.settings.retreatSpeed), dt, world, { avoidPonds: true });
    return false;
  }
}
