import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { BossEntrance } from '../world/BossEntrance.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { Minimap } from '../ui/Minimap.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { GuideTarget } from '../guide/GuideTarget.js';

export class MapState extends CombatState {
  constructor(game) {
    super(game, CONFIG.map);
    this.entrance = new BossEntrance(CONFIG.map.bossEntrance);
    this.spawner = new SpawnSystem(this.map, this.entrance);
    this.minimap = new Minimap(CONFIG.canvas.width);
    this.worldReady = false;
    this.autosaves = true;
    this.showsGuide = true;
    this.observesGuide = true;
  }

  enter(params) {
    const { settings } = this.game.run;
    this.spawner.setDifficulty(settings, this.game.run.difficulty);
    if (params.resume) {
      this.player = params.player;
      const exit = this.entrance.exitPoint;
      this.player.x = exit.x;
      this.player.y = exit.y;
      this.player.resetMotion();
    } else {
      const { x, y } = this.map.center;
      const classDef = getClass(params.classId);
      this.player = new classDef.entity(classDef, x, y);
      if (params.saveData) SaveSystem.applyToPlayer(params.saveData, this.player);
      if (params.saveData?.updateNotice) {
        this.notice.show(CONFIG.save.updateNotice.text);
        SaveSystem.acknowledgeNotice(this.game.run.slot);
      }
      if (params.atEntrance && !params.snapshot) {
        this.player.x = this.entrance.exitPoint.x;
        this.player.y = this.entrance.exitPoint.y;
      }
    }
    this.game.run.player = this.player;
    this.player.levelCap = settings.levelCap;
    this.player.difficulty = this.game.run.difficulty;
    const { snapshot } = params;
    if (snapshot) this.restoreWorld(snapshot.map);
    else if (!params.resume || params.rescale || !this.worldReady) this.spawnWorld();
    if (snapshot?.area === 'map') SnapshotSystem.restorePlayer(this.player, snapshot.player, this.game.clock);
    this.resetCombat();
    this.autosaveTimer = 0;
    if (snapshot?.area === 'bossRoom') this.game.changeState('BossRoom', { player: this.player, snapshot });
  }

  spawnWorld() {
    this.enemies = this.spawner.spawnInitial(this.player);
    this.drops.clear();
    this.worldReady = true;
  }

  restoreWorld(saved) {
    this.enemies = this.spawner.restore(this.player, saved);
    this.drops.clear();
    saved.drops.map(SnapshotSystem.restoreDrop).filter(Boolean).forEach((drop) => this.drops.add(drop));
    this.worldReady = true;
  }

  snapshotWorld() {
    return {
      enemies: this.enemies.filter((enemy) => enemy.alive).map(SnapshotSystem.captureEnemy),
      pending: this.spawner.snapshotPending(),
      drops: this.drops.drops.filter((drop) => drop.alive).map(SnapshotSystem.captureDrop),
    };
  }

  snapshot(player = this.player, atEntrance = false) {
    const position = atEntrance ? this.entrance.exitPoint : player;
    return { area: 'map', player: SnapshotSystem.capturePlayer(player, this.game.clock, position), map: this.snapshotWorld() };
  }

  onEnemyDefeated(enemy) {
    this.spawner.queueRespawn(enemy);
    super.onEnemyDefeated(enemy);
  }

  updateArea(dt) {
    this.spawner.update(dt, this.player, this.enemies);
    if (!this.entrance.touches(this.player)) return;
    this.player.resetMotion();
    if (this.game.run.bossDefeated) this.game.changeState('End', { result: 'win', player: this.player });
    else this.game.changeState('BossRoom', { player: this.player });
  }

  renderHud(ctx) {
    this.minimap.render(ctx, {
      player: this.player,
      enemies: this.enemies,
      map: this.map,
      entrance: this.entrance,
      camera: this.camera,
    });
  }

  guideTarget(name, context) {
    if (name === 'entrance') return this.worldTarget(this.entrance, this.entrance.radius);
    if (name !== 'minimapEntrance') return super.guideTarget(name, context);
    const marker = this.minimap.entrancePoint(this.player, this.entrance);
    if (marker) return GuideTarget.circle(marker.x, marker.y, CONFIG.minimap.entranceSize);
    return GuideTarget.circle(this.minimap.centerX, this.minimap.centerY, this.minimap.radius);
  }

  renderArea(ctx, clock) {
    this.entrance.render(ctx, clock);
  }
}
