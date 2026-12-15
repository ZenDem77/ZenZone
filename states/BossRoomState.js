import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { Boss } from '../entities/Boss.js';
import { ProgressBar } from '../ui/ProgressBar.js';

export class BossRoomState extends CombatState {
  constructor(game) {
    super(game, CONFIG.bossRoom);
    this.room = CONFIG.bossRoom;
    this.bossBar = new ProgressBar(CONFIG.canvas.width / 2, 28, 560, 20, CONFIG.theme.bossBar);
    this.boss = null;
    this.locked = true;
    this.victoryAt = null;
  }

  enter(params) {
    this.player = params.player;
    this.player.x = this.room.playerSpawn.x;
    this.player.y = this.room.playerSpawn.y;
    this.boss = new Boss(this.room.bossSpawn.x, this.room.bossSpawn.y, this.game.run.settings.enemyScale);
    this.enemies = [this.boss];
    this.locked = true;
    this.victoryAt = null;
    this.resetCombat();
    this.player.showFeedback('Locked in!', CONFIG.theme.text, this.game.clock);
    this.sound('bossLock');
  }

  onEnemyDefeated(enemy) {
    super.onEnemyDefeated(enemy);
    if (enemy !== this.boss) return;
    this.game.saveRun();
    this.sound('victory');
    this.locked = false;
    this.projectiles = [];
    this.victoryAt = this.game.clock + this.room.victoryDelay;
    this.player.showFeedback(`${CONFIG.boss.name} defeated!`, CONFIG.theme.doorOpen, this.game.clock);
  }

  doorRect() {
    const { width, height, doorWidth, doorThickness } = this.room;
    return { x: (width - doorWidth) / 2, y: height - doorThickness, width: doorWidth, height: doorThickness };
  }

  updateArea(dt, clock) {
    if (this.victoryAt === null || clock < this.victoryAt - CONFIG.loop.timeEpsilon) return;
    this.game.changeState('End', { result: 'win', player: this.player });
  }

  renderArea(ctx) {
    const { theme } = CONFIG;
    const door = this.doorRect();
    ctx.fillStyle = this.locked ? theme.doorLocked : theme.doorOpen;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    ctx.fillRect(door.x, door.y, door.width, door.height);
    ctx.strokeRect(door.x, door.y, door.width, door.height);
    ctx.fillStyle = theme.text;
    ctx.font = `bold 14px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(this.locked ? 'LOCKED' : 'OPEN', door.x + door.width / 2, door.y - 6);
  }

  renderOverlay(ctx) {
    if (!this.boss.alive) return;
    const label = `${CONFIG.boss.name} · Lv ${this.boss.level} · ${Math.ceil(this.boss.hp)} / ${this.boss.maxHp}`;
    this.bossBar.render(ctx, this.boss.hp / this.boss.maxHp, label);
  }
}
