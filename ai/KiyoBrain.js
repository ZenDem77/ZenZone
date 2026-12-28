import { BossBrain } from './BossBrain.js';

export class KiyoBrain extends BossBrain {
  constructor(enemy, profile) {
    super(enemy, profile);
    this.approach = { step: (dt, seen, _, world) => enemy.swimTo(seen, this.moveSpeed(world, 1) * dt) };
  }

  keepSpacing() {}

  reposition(dt, seen) {
    this.mode = 'reposition';
    this.enemy.settle(dt, seen);
  }
}
