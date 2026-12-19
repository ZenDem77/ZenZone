import { CONFIG } from '../../data/config.js';
import { Random } from '../../systems/Random.js';

export class StrafeBehavior {
  constructor(brain) {
    this.brain = brain;
    this.name = 'strafe';
    this.endsAt = 0;
    this.side = 1;
  }

  enter({ duration }) {
    const [min, max] = duration;
    this.endsAt = this.brain.enemy.time + min + Random.next() * (max - min);
    this.side = Random.next() < 0.5 ? 1 : -1;
  }

  update(dt, seen, distance, world) {
    const { brain } = this;
    const { enemy } = brain;
    brain.mode = this.name;
    if (enemy.time >= this.endsAt - CONFIG.loop.timeEpsilon) return true;
    const toPlayer = Math.atan2(seen.y - enemy.y, seen.x - enemy.x);
    const length = brain.settings.feelers.length;
    if (!brain.rayClear(toPlayer + this.side * Math.PI / 2, length, world, true)
      && brain.rayClear(toPlayer - this.side * Math.PI / 2, length, world, true)) this.side = -this.side;
    brain.steer(toPlayer + this.side * Math.PI / 2, brain.moveSpeed(world, brain.settings.strafeSpeed), dt, world, { avoidPonds: true });
    return false;
  }
}
