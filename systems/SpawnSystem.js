import { ENEMY_TIERS, ENEMY_SPAWNS } from '../data/enemies.js';
import { Enemy } from '../entities/Enemy.js';

export class SpawnSystem {
  constructor(map) {
    this.map = map;
    this.pending = [];
    this.enemyScale = 1;
  }

  setEnemyScale(scale) {
    this.enemyScale = scale;
  }

  corners() {
    const inset = ENEMY_SPAWNS.legendCornerInset;
    const { width, height } = this.map;
    return [
      { x: inset, y: inset },
      { x: width - inset, y: inset },
      { x: inset, y: height - inset },
      { x: width - inset, y: height - inset },
    ];
  }

  spawnInitial(player) {
    this.pending = [];
    const enemies = this.corners().map((corner) => this.createEnemy('legend', corner));
    for (const [tierId, count] of Object.entries(ENEMY_SPAWNS.counts)) {
      for (let i = 0; i < count; i++) {
        const position = this.findOpenPosition(ENEMY_TIERS[tierId], player, ENEMY_SPAWNS.playerSafeRadius);
        if (position) enemies.push(this.createEnemy(tierId, position));
      }
    }
    return enemies;
  }

  queueRespawn(enemy) {
    this.pending.push({
      tierId: enemy.tierId,
      fixedPosition: enemy.tierId === 'legend' ? enemy.home : null,
      remaining: ENEMY_SPAWNS.respawnDelay,
    });
  }

  update(dt, player, enemies) {
    for (const entry of this.pending) {
      entry.remaining -= dt;
      if (entry.remaining > 0) continue;
      const position = this.respawnPosition(entry, player);
      if (!position) continue;
      enemies.push(this.createEnemy(entry.tierId, position));
      entry.done = true;
    }
    this.pending = this.pending.filter((entry) => !entry.done);
  }

  respawnPosition(entry, player) {
    const minDistance = ENEMY_SPAWNS.respawnMinPlayerDistance;
    if (!entry.fixedPosition) return this.findOpenPosition(ENEMY_TIERS[entry.tierId], player, minDistance);
    const { x, y } = entry.fixedPosition;
    return Math.hypot(player.x - x, player.y - y) >= minDistance ? entry.fixedPosition : null;
  }

  createEnemy(tierId, position) {
    const tier = ENEMY_TIERS[tierId];
    const minLevel = Math.max(1, Math.round(tier.levelRange[0] * this.enemyScale));
    const maxLevel = Math.round(tier.levelRange[1] * this.enemyScale);
    const level = minLevel + Math.floor(Math.random() * (maxLevel - minLevel + 1));
    const enemy = new Enemy(tierId, tier, level, position.x, position.y);
    enemy.exp = Math.round(tier.exp * this.enemyScale);
    return enemy;
  }

  findOpenPosition(tier, player, minPlayerDistance) {
    const radius = tier.radius + ENEMY_SPAWNS.placementPadding;
    const corners = this.corners();
    for (let attempt = 0; attempt < ENEMY_SPAWNS.maxPlacementAttempts; attempt++) {
      const x = radius + Math.random() * (this.map.width - radius * 2);
      const y = radius + Math.random() * (this.map.height - radius * 2);
      const nearPlayer = Math.hypot(player.x - x, player.y - y) < minPlayerDistance;
      const nearCorner = corners.some((corner) => Math.hypot(corner.x - x, corner.y - y) < ENEMY_SPAWNS.cornerExclusion);
      if (!nearPlayer && !nearCorner && !this.map.blocksCircle({ x, y, radius })) return { x, y };
    }
    return null;
  }
}
