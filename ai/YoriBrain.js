import { PashBrain } from './PashBrain.js';

export class YoriBrain extends PashBrain {
  constructor(enemy, profile) {
    super(enemy, profile);
    this.rareAt = enemy.kit.rare.first;
  }

  moveSpeed(world, share) {
    return this.enemy.rooted ? 0 : super.moveSpeed(world, share);
  }

  clears(moveId, world, wait) {
    const { enemy } = this;
    return (enemy.moves[moveId].blades ?? 0) <= enemy.onBack && super.clears(moveId, world, wait);
  }

  reaching(id, distance) {
    const next = super.reaching(id, distance);
    const { blades = 0, fewer } = this.enemy.moves[next];
    return fewer && blades > this.enemy.gauge.left ? this.reaching(fewer, distance) : next;
  }

  signature() {
    return this.enemy.gauge.left < this.enemy.kit.roads.least ? null : super.signature();
  }

  surge(distance, world) {
    return this.enemy.gauge.broken > 0 ? super.surge(distance, world) : null;
  }

  canUse({ rare }) {
    return !rare || this.enemy.time >= this.rareAt;
  }

  begin(combo) {
    super.begin(combo);
    if (combo.rare) this.rareAt = this.enemy.time + this.enemy.kit.rare.every;
  }
}
