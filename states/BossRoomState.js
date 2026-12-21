import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { Boss } from '../entities/Boss.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { BossIntro } from '../cinematics/BossIntro.js';
import { BossFocusSystem } from '../systems/BossFocusSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

export class BossRoomState extends CombatState {
  constructor(game) {
    super(game, CONFIG.bossRoom);
    this.blocksLeveling = true;
    this.room = CONFIG.bossRoom;
    const bar = CONFIG.bossRoom.bossHpBar;
    this.bossBar = new ProgressBar(CONFIG.canvas.width / 2, bar.y, bar.width, bar.height, CONFIG.theme.bossBar);
    this.intro = new BossIntro(this);
    this.focus = new BossFocusSystem();
    this.barFillStart = Infinity;
    this.boss = null;
    this.locked = true;
    this.victoryAt = null;
    this.autosaves = true;
    this.showsGuide = true;
  }

  enter(params) {
    const { snapshot } = params;
    this.player = params.player;
    this.player.resetMotion();
    this.player.x = this.room.playerSpawn.x;
    this.player.y = this.room.playerSpawn.y;
    if (snapshot) SnapshotSystem.restorePlayer(this.player, snapshot.player, this.game.clock);
    this.boss = new Boss(this.room.bossSpawn.x, this.room.bossSpawn.y, this.game.run.settings.enemyScale, this.game.run.difficulty);
    if (snapshot) SnapshotSystem.restoreBoss(this.boss, snapshot.boss);
    this.enemies = [this.boss];
    this.locked = true;
    this.victoryAt = null;
    this.barFillStart = Infinity;
    this.focus.reset();
    this.resetCombat();
    this.autosaveTimer = 0;
    this.sound('bossLock');
    this.intro.start(this.boss);
    if (snapshot) this.intro.finish(true);
  }

  snapshot() {
    const map = this.game.states.Map;
    if (!this.boss.alive) return map.snapshot(this.player, true);
    return {
      area: 'bossRoom',
      player: SnapshotSystem.capturePlayer(this.player, this.game.clock),
      map: map.snapshotWorld(),
      boss: SnapshotSystem.captureBoss(this.boss),
    };
  }

  get gameSpeed() {
    return this.focus.timeScale;
  }

  focusScale() {
    return this.focus.timeScale;
  }

  clearTimeEffects() {
    super.clearTimeEffects();
    this.focus.reset();
  }

  get cinematic() {
    return this.intro.playing;
  }

  updateCinematic() {
    if (this.wantsCharacterScreen(this.game.input)) this.characterQueued = true;
    if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.intro.skip();
  }

  updateRealtime(realDt) {
    this.intro.update(realDt);
    this.focus.updateRealtime(realDt, this.game.time, this.camera, this.room);
    super.updateRealtime(realDt);
  }

  startBattle() {
    const { clock } = this.game;
    this.boss.dormantUntil = clock + CONFIG.boss.bossStartGraceTime;
    this.boss.hitFlashUntil = clock + CONFIG.boss.startFlashDuration;
    this.barFillStart = clock;
  }

  barFill(clock) {
    return Math.min(1, Math.max(0, (clock - this.barFillStart) / CONFIG.boss.bossStartGraceTime));
  }

  render(ctx) {
    if (!this.intro.playing) {
      super.render(ctx);
      return;
    }
    const { clock } = this.game;
    ctx.save();
    this.camera.apply(ctx);
    this.map.render(ctx, this.camera, [this.player]);
    this.renderArea(ctx, clock);
    this.player.render(ctx, clock);
    this.intro.renderWorld(ctx, clock);
    this.effects.renderWorld(ctx);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = this.intro.hudAlpha();
    this.renderHudLayer(ctx, clock);
    ctx.restore();
    this.intro.renderScreen(ctx);
  }

  renderUnderPause(ctx) {
    if (this.intro.fadingIn) this.intro.renderScreen(ctx);
  }

  canShowGuide() {
    return false;
  }

  canOpenCharacterScreen() {
    return !this.intro.playing && !this.intro.fadingIn;
  }

  onEnemyDefeated(enemy) {
    super.onEnemyDefeated(enemy);
    if (enemy !== this.boss) return;
    this.game.run.markBossDefeated();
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
    this.focus.update(this, clock);
    if (this.victoryAt === null || clock < this.victoryAt - CONFIG.loop.timeEpsilon) return;
    this.game.changeState('End', { result: 'win', player: this.player });
  }

  renderArea(ctx) {
    const { theme } = CONFIG;
    const fullDoor = this.doorRect();
    const sealed = fullDoor.width * this.intro.sealProgress();
    const door = { ...fullDoor, x: fullDoor.x + (fullDoor.width - sealed) / 2, width: sealed };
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

  renderScreenTint(ctx) {
    this.focus.renderScreen(ctx);
  }

  renderOverlay(ctx, clock) {
    if (!this.boss.alive) return;
    const bar = CONFIG.bossRoom.bossHpBar;
    const { theme } = CONFIG;
    this.bossBar.render(ctx, Math.min(this.boss.hp / this.boss.maxHp, this.barFill(clock)), '');
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${bar.labelSize}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(bar.label, CONFIG.canvas.width / 2, bar.y - bar.labelGap);
  }
}
