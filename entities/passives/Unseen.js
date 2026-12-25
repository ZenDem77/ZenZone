import { EnemyActivity } from '../../ai/EnemyActivity.js';
import { ClassPassive } from './ClassPassive.js';

const CALM = ['idle', 'returning'];

export class Unseen extends ClassPassive {
  hides(enemy) {
    return !enemy.provoked && !enemy.hunts && !enemy.fearless;
  }

  settle(enemy) {
    if (!this.hides(enemy)) return;
    enemy.state = 'idle';
    enemy.activity = new EnemyActivity('guard', enemy.angle);
  }

  provoke(target, world, calm) {
    const { reach } = this.settings;
    if (calm && this.hides(target)) this.player.scroll?.onFirstStrike();
    target.provoked = true;
    for (const enemy of world.enemies) {
      if (enemy.provoked || !enemy.alive || Math.hypot(enemy.x - target.x, enemy.y - target.y) > reach) continue;
      enemy.provoked = true;
      if (CALM.includes(enemy.state)) enemy.startAlert(this.player, world);
    }
  }
}
