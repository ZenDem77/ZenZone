import { CONFIG } from '../data/config.js';
import { CombatWorld } from './CombatWorld.js';
import { Boss } from '../entities/Boss.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { BossFocus } from '../systems/BossFocus.js';

export class BossRoomWorld extends CombatWorld {
  constructor(time, seed) {
    super(CONFIG.bossRoom, time, seed);
    this.room = CONFIG.bossRoom;
    this.boss = null;
    this.locked = true;
    this.victoryAt = null;
    this.blocksLeveling = true;
    this.focus = new BossFocus();
  }

  enter(player, { scale, difficulty, snapshot = null, clock }) {
    this.useRandom();
    this.player = player;
    player.resetMotion();
    player.x = this.room.playerSpawn.x;
    player.y = this.room.playerSpawn.y;
    if (snapshot) SnapshotSystem.restorePlayer(player, snapshot.player, clock);
    this.boss = new Boss(this.room.bossSpawn.x, this.room.bossSpawn.y, scale, difficulty);
    if (snapshot) SnapshotSystem.restoreBoss(this.boss, snapshot.boss);
    this.enemies = [this.boss];
    this.locked = true;
    this.victoryAt = null;
    this.focus.reset();
  }

  startBattle(clock) {
    this.boss.dormantUntil = clock + CONFIG.boss.bossStartGraceTime;
    this.boss.hitFlashUntil = clock + CONFIG.boss.startFlashDuration;
  }

  onEnemyDefeated(enemy, clock) {
    super.onEnemyDefeated(enemy, clock);
    if (enemy !== this.boss) return;
    this.events.emit('bossDefeated', { boss: enemy });
    this.locked = false;
    this.projectiles = [];
    this.victoryAt = clock + this.room.victoryDelay;
    this.player.showFeedback(`${CONFIG.boss.name} defeated!`, CONFIG.theme.doorOpen, clock);
  }

  updateArea(dt, clock) {
    return this.victoryAt !== null && clock >= this.victoryAt - CONFIG.loop.timeEpsilon;
  }
}
