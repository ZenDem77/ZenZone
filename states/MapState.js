import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { BossEntrance } from '../world/BossEntrance.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { Minimap } from '../ui/Minimap.js';

export class MapState extends CombatState {
  constructor(game) {
    super(game, CONFIG.map);
    this.entrance = new BossEntrance(CONFIG.map.bossEntrance);
    this.spawner = new SpawnSystem(this.map, this.entrance);
    this.minimap = new Minimap(CONFIG.canvas.width);
  }

  enter(params) {
    const { settings } = this.game.run;
    this.spawner.setDifficulty(settings.enemyScale, this.game.run.difficulty, settings.levelCap);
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
      if (params.atEntrance) {
        this.player.x = this.entrance.exitPoint.x;
        this.player.y = this.entrance.exitPoint.y;
      }
    }
    this.game.run.player = this.player;
    this.player.levelCap = settings.levelCap;
    this.player.difficulty = this.game.run.difficulty;
    if (!params.resume || params.rescale) {
      this.enemies = this.spawner.spawnInitial(this.player);
      this.drops.clear();
    }
    this.resetCombat();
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

  renderArea(ctx, clock) {
    this.entrance.render(ctx, clock);
  }
}
