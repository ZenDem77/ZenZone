import { CONFIG } from '../data/config.js';
import { GameMap } from './GameMap.js';
import { WaterSystem } from '../systems/WaterSystem.js';
import { PathfindingSystem } from '../systems/PathfindingSystem.js';
import { DropSystem } from '../systems/DropSystem.js';
import { ExplosionSystem } from '../systems/ExplosionSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { HitStopSystem } from '../systems/HitStopSystem.js';
import { SimEvents } from '../systems/SimEvents.js';
import { SeededRandom } from '../systems/SeededRandom.js';
import { Random } from '../systems/Random.js';

export class CombatWorld {
  constructor(areaConfig, time, seed) {
    this.random = new SeededRandom(seed);
    this.useRandom();
    this.events = new SimEvents();
    this.map = new GameMap(areaConfig);
    this.water = new WaterSystem(this.map, areaConfig);
    this.map.ponds = this.water.ponds;
    this.pathfinding = new PathfindingSystem(this.map);
    this.drops = new DropSystem();
    this.explosions = new ExplosionSystem();
    this.hitStops = new HitStopSystem(time);
    this.events.listen((type, data) => this.hitStops.handle(type, data));
    this.player = null;
    this.enemies = [];
    this.projectiles = [];
    this.focusSpeed = 1;
    this.slow = CombatWorld.noSlow();
    this.defendRewind = null;
    this.heavyIsGold = false;
  }

  useRandom() {
    Random.use(this.random);
  }

  static noSlow() {
    return { startedAt: -Infinity, until: -Infinity, factor: 1, focus: null };
  }

  reset() {
    this.projectiles = [];
    this.slow = CombatWorld.noSlow();
    this.explosions.clear();
    this.water.clear();
  }

  step(dt, clock, frame) {
    this.useRandom();
    this.defendRewind?.observe(this.player, frame, clock);
    this.water.update(dt, [...this.activePlayers(), ...this.enemies], this.events);
    this.player.update(dt, clock, frame, this);
    this.enemies.forEach((enemy) => enemy.update(dt, clock, this));
    this.projectiles.forEach((projectile) => projectile.update(dt, clock, this));
    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);
    this.defendRewind?.update(clock, this);
    this.separateEnemies();
    this.separatePlayer(clock);
    this.explosions.update(dt, this, clock);
    this.removeDeadEnemies(clock);
    this.drops.update(dt, this.player, this);
  }

  activePlayers() {
    return [this.player];
  }

  targetOf() {
    return this.player;
  }

  targetsFor() {
    return [this.player];
  }

  isPlayer(entity) {
    return entity === this.player;
  }

  foesOf() {
    return this.enemies;
  }

  heavyCommit() {
    return 0;
  }

  removeDeadEnemies(clock) {
    this.enemies.filter((enemy) => !enemy.alive).forEach((enemy) => this.onEnemyDefeated(enemy, clock));
    this.enemies = this.enemies.filter((enemy) => enemy.alive);
  }

  onEnemyDefeated(enemy) {
    this.events.emit('enemyDefeated', { enemy });
    this.explosions.spawn(enemy);
    const explodes = CONFIG.deathEffects.tiers[enemy.tierId] === 'explosion';
    const rewarded = !enemy.killedByExplosion || CONFIG.deathEffects.explosionKillsGiveExp;
    if (rewarded && !explodes) this.rewardKill(enemy);
  }

  onEnemyExploded(enemy) {
    if (!enemy.killedByExplosion || CONFIG.deathEffects.explosionKillsGiveExp) this.rewardKill(enemy);
  }

  rewardKill(enemy) {
    this.drops.spawnFor(enemy, this.player.difficulty);
  }

  applyGoldImpact(player, direction, amount, clock) {
    if (!this.isPlayer(player)) return;
    this.events.emit('goldImpact', { player, direction, amount });
    player.applyKnockback(direction, clock);
  }

  applyWallSlam(player, direction, clock) {
    const { wallSlamDamage } = CONFIG.combat;
    this.events.emit('wallSlam', { player, direction });
    if (wallSlamDamage > 0) DamageSystem.deal(null, player, { attackType: 'wallSlam', clock, flat: wallSlamDamage, world: this });
  }

  focusScale() {
    return this.focusSpeed;
  }

  timeScale(clock) {
    return clock < this.slow.until - CONFIG.loop.timeEpsilon ? this.slow.factor : 1;
  }

  startTimeSlow(clock, duration, factor, focus = null) {
    const active = clock < this.slow.until - CONFIG.loop.timeEpsilon;
    this.slow = { startedAt: active ? this.slow.startedAt : clock, until: clock + duration, factor, focus };
  }

  goldHitIn(player) {
    const threats = [...this.enemies, ...this.projectiles].map((source) => source.goldHitIn?.(player) ?? Infinity);
    return Math.min(Infinity, this.defendRewind?.hitIn(player) ?? Infinity, ...threats);
  }

  defendRewindOf(player) {
    return this.defendRewind?.rewind(player) ?? 0;
  }

  perceivedGoldHit(player) {
    return this.goldHitIn(player) + (this.defendRewind?.rewind(player) ?? 0);
  }

  separateEnemies() {
    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        const a = this.enemies[i];
        const b = this.enemies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const overlap = a.radius + b.radius - distance;
        if (overlap <= 0 || distance === 0) continue;
        const pushX = (dx / distance) * (overlap / 2);
        const pushY = (dy / distance) * (overlap / 2);
        a.x -= pushX;
        a.y -= pushY;
        b.x += pushX;
        b.y += pushY;
        this.map.resolveCircle(a);
        this.map.resolveCircle(b);
      }
    }
  }

  separatePlayer(clock) {
    this.separate(this.player, clock);
  }

  separate(player, clock) {
    if (!player.alive || player.isDashing(clock) || player.isHeavyDashing()) return;
    for (const enemy of this.enemies) {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      const minDistance = player.radius + enemy.radius;
      if (distance >= minDistance) continue;
      const nx = distance === 0 ? 1 : dx / distance;
      const ny = distance === 0 ? 0 : dy / distance;
      player.x += nx * (minDistance - distance);
      player.y += ny * (minDistance - distance);
      this.map.resolveCircle(player);
      const remaining = minDistance - Math.hypot(player.x - enemy.x, player.y - enemy.y);
      if (remaining <= 0) continue;
      enemy.x -= nx * remaining;
      enemy.y -= ny * remaining;
      this.map.resolveCircle(enemy);
    }
  }
}
