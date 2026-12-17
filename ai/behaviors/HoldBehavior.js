import { CONFIG } from '../../data/config.js';

export class HoldBehavior {
  constructor(brain) {
    this.brain = brain;
    this.name = 'hold';
    this.until = 0;
  }

  enter({ until }) {
    this.until = until;
  }

  update() {
    this.brain.mode = this.name;
    return this.brain.enemy.time >= this.until - CONFIG.loop.timeEpsilon;
  }
}
