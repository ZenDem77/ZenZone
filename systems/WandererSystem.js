import { WANDERERS } from '../data/camps.js';
import { EnemyActivity } from '../ai/EnemyActivity.js';

export class WandererSystem {
  static assign(enemies, map) {
    const loose = enemies.filter((enemy) => !enemy.camp && !enemy.activity && enemy.tierId !== 'legend');
    while (loose.length > 0) {
      const enemy = loose.pop();
      const roll = Math.random();
      if (roll < WANDERERS.sleep) enemy.activity = new EnemyActivity('sleep', enemy.angle);
      else if (roll < WANDERERS.sleep + WANDERERS.pairs) WandererSystem.pair(enemy, loose, map);
    }
  }

  static pair(enemy, loose, map) {
    const partner = loose[loose.length - 1];
    const angle = Math.random() * Math.PI * 2;
    const gap = WANDERERS.pairGap;
    const spot = { x: enemy.x + Math.cos(angle) * gap, y: enemy.y + Math.sin(angle) * gap };
    if (!partner || map.blocksEntity({ ...spot, radius: partner.radius }) || map.ponds.some((pond) => pond.contains(spot, partner.radius))) return;
    loose.pop();
    Object.assign(partner, spot, { home: { ...spot } });
    const kind = () => (Math.random() < WANDERERS.laughShare ? 'laugh' : 'chat');
    enemy.activity = new EnemyActivity(kind(), angle);
    partner.activity = new EnemyActivity(kind(), angle + Math.PI);
  }
}
