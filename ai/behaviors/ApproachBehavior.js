import { CONFIG } from '../../data/config.js';

export class ApproachBehavior {
  constructor(brain) {
    this.brain = brain;
    this.name = 'approach';
    this.until = 0;
    this.endsAt = 0;
  }

  enter({ until, maxTime }) {
    this.until = until;
    this.endsAt = this.brain.enemy.time + maxTime;
  }

  update(dt, seen, distance, world) {
    if (distance <= this.until || this.brain.enemy.time >= this.endsAt - CONFIG.loop.timeEpsilon) return true;
    this.step(dt, seen, this.brain.enemy.radius, world);
    return false;
  }

  step(dt, seen, stopDistance, world) {
    const { brain } = this;
    brain.mode = this.name;
    brain.travelTo(seen, brain.chaseSpeed(world), dt, world, { stopDistance });
  }
}
