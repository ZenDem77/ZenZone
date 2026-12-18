import { ENEMY_TIERS, ENEMY_SPAWNS } from '../data/enemies.js';
import { Enemy } from '../entities/Enemy.js';
import { StatSystem } from './StatSystem.js';

export class SpawnSystem {
  constructor(map, entrance = null) {
    this.map = map;
    this.entrance = entrance;
    this.pending = [];
    this.enemyScale = 1;
    this.difficulty = 1;
    this.levelCap = 1;
  }

  setDifficulty(scale, difficulty, levelCap) {
    this.enemyScale = scale;
    this.difficulty = difficulty;
    this.levelCap = levelCap;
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
    for (let i = 0; i < ENEMY_SPAWNS.roamingLegend.count; i++) {
      const position = this.roamingPosition(player, ENEMY_SPAWNS.playerSafeRadius, enemies);
      if (position) enemies.push(this.createRoamingLegend(position));
      else this.pending.push({ tierId: 'legend', roaming: true, remaining: 0 });
    }
    return enemies;
  }

  roamingPosition(player, minPlayerDistance, enemies) {
    const legends = enemies.filter((enemy) => enemy.alive && enemy.tierId === 'legend');
    const avoid = { points: [...legends, ...this.corners()], distance: ENEMY_SPAWNS.roamingLegend.minLegendDistance };
    return this.findOpenPosition(ENEMY_TIERS.legend, player, minPlayerDistance, avoid);
  }

  createRoamingLegend(position) {
    const level = Math.max(1, this.levelCap - ENEMY_SPAWNS.roamingLegend.levelsBelowCap);
    const enemy = this.createEnemy('legend', position, level);
    enemy.roaming = true;
    return enemy;
  }

  queueRespawn(enemy) {
    if (enemy.roaming) {
      this.pending.push({ tierId: enemy.tierId, roaming: true, remaining: ENEMY_SPAWNS.roamingLegend.respawnDelay });
      return;
    }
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
      const position = this.respawnPosition(entry, player, enemies);
      if (!position) continue;
      enemies.push(entry.roaming ? this.createRoamingLegend(position) : this.createEnemy(entry.tierId, position));
      entry.done = true;
    }
    this.pending = this.pending.filter((entry) => !entry.done);
  }

  respawnPosition(entry, player, enemies) {
    const minDistance = ENEMY_SPAWNS.respawnMinPlayerDistance;
    if (entry.roaming) return this.roamingPosition(player, minDistance, enemies);
    if (!entry.fixedPosition) return this.findOpenPosition(ENEMY_TIERS[entry.tierId], player, minDistance);
    const { x, y } = entry.fixedPosition;
    return Math.hypot(player.x - x, player.y - y) >= minDistance ? entry.fixedPosition : null;
  }

  createEnemy(tierId, position, fixedLevel = null) {
    const tier = ENEMY_TIERS[tierId];
    const level = fixedLevel ?? this.randomLevel(tier);
    const enemy = new Enemy(tierId, StatSystem.enemyTier(tierId, tier, level, this.difficulty), level, position.x, position.y);
    enemy.exp = this.expFor(tier, level);
    return enemy;
  }

  randomLevel(tier) {
    const minLevel = Math.max(1, Math.round(tier.levelRange[0] * this.enemyScale));
    const maxLevel = Math.round(tier.levelRange[1] * this.enemyScale);
    return minLevel + Math.floor(Math.random() * (maxLevel - minLevel + 1));
  }

  expFor(tier, level) {
    return tier.exp * (1 + tier.expPerLevel * (level - 1));
  }

  findOpenPosition(tier, player, minPlayerDistance, avoid = null) {
    const radius = tier.radius + ENEMY_SPAWNS.placementPadding;
    const corners = this.corners();
    for (let attempt = 0; attempt < ENEMY_SPAWNS.maxPlacementAttempts; attempt++) {
      const x = radius + Math.random() * (this.map.width - radius * 2);
      const y = radius + Math.random() * (this.map.height - radius * 2);
      const nearPlayer = Math.hypot(player.x - x, player.y - y) < minPlayerDistance;
      const nearCorner = corners.some((corner) => Math.hypot(corner.x - x, corner.y - y) < ENEMY_SPAWNS.cornerExclusion);
      const nearEntrance = this.entrance !== null
        && Math.hypot(this.entrance.x - x, this.entrance.y - y) < ENEMY_SPAWNS.bossEntranceExclusion;
      const nearAvoided = avoid !== null && avoid.points.some((point) => Math.hypot(point.x - x, point.y - y) < avoid.distance);
      const inPond = this.map.ponds.some((pond) => pond.contains({ x, y }, pond.shoreWidth + radius));
      if (!nearPlayer && !nearCorner && !nearEntrance && !nearAvoided && !inPond && !this.map.blocksCircle({ x, y, radius })) return { x, y };
    }
    return null;
  }
}
