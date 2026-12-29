import { ENEMY_TIERS, ENEMY_SPAWNS } from '../data/enemies.js';
import { CAMP_RULES } from '../data/camps.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { SETTLEMENT_RULES } from '../data/settlements.js';
import { WandererSystem } from './WandererSystem.js';
import { Enemy } from '../entities/Enemy.js';
import { StatSystem } from './StatSystem.js';
import { SnapshotSystem } from './SnapshotSystem.js';

export class SpawnSystem {
  constructor(map, entrance = null, population = 1, roamingLegends = 1) {
    this.map = map;
    this.population = population;
    this.roamingLegends = roamingLegends;
    this.entrance = entrance;
    this.pending = [];
    this.settings = { enemyScale: 1, expMultiplier: 1, levelCap: 1 };
    this.difficulty = 1;
    this.levelCap = 1;
    this.playerLevel = 1;
  }

  setDifficulty(settings, difficulty) {
    this.settings = settings;
    this.difficulty = difficulty;
    this.levelCap = settings.levelCap;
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

  spawnInitial(player, camps = null) {
    this.pending = [];
    this.playerLevel = player.level;
    const residents = camps?.spawnAll(this) ?? [];
    const enemies = [...this.corners().map((corner) => this.createEnemy('legend', corner)), ...residents];
    for (const [tierId, count] of Object.entries(ENEMY_SPAWNS.counts)) {
      const housed = residents.filter((enemy) => enemy.tierId === tierId).length;
      for (let i = housed; i < count * this.population; i++) {
        const position = this.findOpenPosition(ENEMY_TIERS[tierId], player, ENEMY_SPAWNS.playerSafeRadius);
        if (position) enemies.push(this.createEnemy(tierId, position));
      }
    }
    for (let i = 0; i < this.roamingLegends; i++) {
      const position = this.roamingPosition(player, ENEMY_SPAWNS.playerSafeRadius, enemies);
      if (position) enemies.push(this.createRoamingLegend(position));
      else this.pending.push({ tierId: 'legend', roaming: true, remaining: 0 });
    }
    if (camps) WandererSystem.assign(enemies, this.map);
    return enemies;
  }

  restore(player, saved) {
    this.playerLevel = player.level;
    this.pending = saved.pending.filter(SnapshotSystem.isPendingData).filter((entry) => Object.hasOwn(ENEMY_TIERS, entry.tierId)).map(SnapshotSystem.capturePending);
    const enemies = saved.enemies
      .filter((data) => Object.hasOwn(ENEMY_TIERS, data?.tierId) && SnapshotSystem.isEnemyData(data))
      .map((data) => {
        const level = Math.min(data.level, this.levelCap, this.highestLevel(data.roaming === true ? 'roaming' : data.tierId));
        return SnapshotSystem.restoreEnemy(this.createEnemy(data.tierId, data, level, data.eased === true), data);
      });
    const roaming = [...enemies, ...this.pending].filter((entry) => entry.roaming).length;
    for (let i = roaming; i < this.roamingLegends; i++) this.pending.push({ tierId: 'legend', roaming: true, remaining: 0 });
    return enemies;
  }

  snapshotPending() {
    return this.pending.filter((entry) => !entry.done).map(SnapshotSystem.capturePending);
  }

  roamingPosition(player, minPlayerDistance, enemies) {
    const legends = enemies.filter((enemy) => enemy.alive && enemy.tierId === 'legend');
    const avoid = { points: [...legends, ...this.corners()], distance: ENEMY_SPAWNS.roamingLegend.minLegendDistance };
    return this.findOpenPosition(ENEMY_TIERS.legend, player, minPlayerDistance, avoid);
  }

  createRoamingLegend(position) {
    const level = Math.max(1, Math.min(this.levelCap - ENEMY_SPAWNS.roamingLegend.levelsBelowCap, this.highestLevel('roaming')));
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
    this.playerLevel = player.level;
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
    const position = this.freshPosition(entry, player, enemies);
    const lake = enemies.find(({ lair }) => lair)?.lair.lake;
    return position && lake?.contains(position, KIYO_LAKE.clear) ? null : position;
  }

  freshPosition(entry, player, enemies) {
    const minDistance = ENEMY_SPAWNS.respawnMinPlayerDistance;
    if (entry.roaming) return this.roamingPosition(player, minDistance, enemies);
    if (!entry.fixedPosition) return this.findOpenPosition(ENEMY_TIERS[entry.tierId], player, minDistance);
    const { x, y } = entry.fixedPosition;
    return Math.hypot(player.x - x, player.y - y) >= minDistance ? entry.fixedPosition : null;
  }

  get easing() {
    const { easing } = this.settings;
    return easing && this.playerLevel < easing.below ? easing : null;
  }

  createEnemy(tierId, position, fixedLevel = null, eased = this.easing !== null) {
    const tier = ENEMY_TIERS[tierId];
    const level = fixedLevel ?? this.randomLevel(tierId, tier);
    const stats = StatSystem.enemyTier(tierId, tier, level, this.difficulty);
    const scale = eased ? this.settings.easing?.statScale[tierId] : null;
    [this.settings.overworld?.statScale[tierId], scale].filter(Boolean).forEach(({ hp, damage }) => {
      Object.assign(stats, { hp: Math.round(stats.hp * hp), damage: stats.damage * damage });
    });
    const enemy = new Enemy(tierId, stats, level, position.x, position.y);
    enemy.eased = Boolean(scale);
    enemy.exp = this.expFor(tier, level);
    return enemy;
  }

  levelRange(tierId, tier) {
    const range = this.settings.levelRanges?.[tierId];
    if (range) return range;
    return tier.levelRange.map((level) => Math.round(level * this.settings.enemyScale));
  }

  highestLevel(kind) {
    const { levelLeads, levelCeilings } = this.settings;
    return Math.min(levelCeilings?.[kind] ?? Infinity, this.playerLevel + (levelLeads?.[kind] ?? Infinity));
  }

  randomLevel(tierId, tier) {
    const [rangeMin, rangeMax] = this.levelRange(tierId, tier);
    const floorOffset = this.settings.levelFloors?.[tierId];
    const floor = floorOffset === undefined ? rangeMin : this.playerLevel + floorOffset;
    const minLevel = Math.min(Math.max(1, rangeMin, floor), this.levelCap, this.settings.levelCeilings?.[tierId] ?? Infinity);
    const top = Math.min(rangeMax, this.highestLevel(tierId));
    const maxLevel = Math.min(Math.max(top, minLevel), this.levelCap);
    return minLevel + Math.floor(Math.random() * (maxLevel - minLevel + 1));
  }

  expFor(tier, level) {
    return StatSystem.killExp(tier, level, this.settings) * (this.settings.overworld?.expShare ?? 1);
  }

  isReserved(point, settlementMargin = SETTLEMENT_RULES.spawnMargin) {
    const { landscape } = this.map;
    if (!landscape) return false;
    if (landscape.settlements.some((settlement) => settlement.contains(point, settlementMargin))) return true;
    if (landscape.moonglass?.contains(point, ENEMY_SPAWNS.placementPadding)) return true;
    const near = (radius) => (spot) => Math.hypot(spot.x - point.x, spot.y - point.y) < radius;
    return landscape.camps.some(near(CAMP_RULES.spawnClearRadius)) || landscape.waypoints.some(near(ENEMY_SPAWNS.waypointExclusion));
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
      const inPlace = this.isReserved({ x, y }, avoid?.settlementMargin);
      const inPond = this.map.ponds.some((pond) => pond.contains({ x, y }, pond.shoreWidth + radius));
      if (!nearPlayer && !nearCorner && !nearEntrance && !nearAvoided && !inPlace && !inPond && !this.map.blocksCircle({ x, y, radius }) && !avoid?.hidden?.({ x, y })) return { x, y };
    }
    return null;
  }
}
