import { CONFIG } from '../data/config.js';
import { CombatWorld } from './CombatWorld.js';
import { BossEntrance } from './BossEntrance.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

export class MapWorld extends CombatWorld {
  constructor(time, seed) {
    super(CONFIG.map, time, seed);
    this.entrance = new BossEntrance(CONFIG.map.bossEntrance);
    this.spawner = new SpawnSystem(this.map, this.entrance);
    this.ready = false;
  }

  setDifficulty(settings, difficulty) {
    this.spawner.setDifficulty(settings, difficulty);
  }

  spawn() {
    this.useRandom();
    this.enemies = this.spawner.spawnInitial(this.player);
    this.drops.clear();
    this.ready = true;
  }

  restore(saved) {
    this.useRandom();
    this.enemies = this.spawner.restore(this.player, saved);
    this.drops.clear();
    saved.drops.map(SnapshotSystem.restoreDrop).filter(Boolean).forEach((drop) => this.drops.add(drop));
    this.ready = true;
  }

  snapshot() {
    return {
      enemies: this.enemies.filter((enemy) => enemy.alive).map(SnapshotSystem.captureEnemy),
      pending: this.spawner.snapshotPending(),
      drops: this.drops.drops.filter((drop) => drop.alive).map(SnapshotSystem.captureDrop),
    };
  }

  onEnemyDefeated(enemy, clock) {
    this.spawner.queueRespawn(enemy);
    super.onEnemyDefeated(enemy, clock);
  }

  updateArea(dt) {
    this.spawner.update(dt, this.player, this.enemies);
    return this.entrance.touches(this.player);
  }
}
