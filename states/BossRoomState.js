import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { BossRoomWorld } from '../world/BossRoomWorld.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { BossIntro } from '../cinematics/BossIntro.js';
import { BossFocusSystem } from '../systems/BossFocusSystem.js';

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
  }

  createWorld() {
    return new BossRoomWorld(this.game.time, CombatState.newSeed());
  }

  get boss() {
    return this.world.boss;
  }

  get locked() {
    return this.world.locked;
  }

  enter(params) {
    this.useSession(params);
    this.applyRemote();
    this.barFillStart = Infinity;
    this.focus.reset();
    this.resetCombat();
    this.sound('bossLock');
    this.intro.start(this.boss);
    if (this.session.snapshot.intro === null) this.intro.finish(true);
  }

  applyRemoteWorld(world, lists) {
    this.world.boss = lists.boss;
    this.world.locked = world.locked;
    this.world.victoryAt = world.victoryAt;
  }

  timeStopped() {
    return (this.session?.snapshot?.timeScale ?? 1) <= 0;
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
    this.focus.follow(this.boss, this.player, this.camera);
    this.focus.updateRealtime(realDt, this.timeStopped(), this.camera, this.room);
    super.updateRealtime(realDt);
  }

  startBattle() {
    this.session?.introDone();
    this.barFillStart = this.game.clock;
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
    this.mapView.render(ctx, this.camera, [this.player, ...this.allies()]);
    this.renderArea(ctx, clock);
    this.renderAllies(ctx, clock);
    this.views.render(ctx, this.player, clock);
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

  canOpenCharacterScreen() {
    return !this.intro.playing && !this.intro.fadingIn;
  }

  onWorldEvent(type, data) {
    this.focus.handle(type, data);
    if (type === 'bossDefeated') this.sound('victory');
  }

  doorRect() {
    const { width, height, doorWidth, doorThickness } = this.room;
    return { x: (width - doorWidth) / 2, y: height - doorThickness, width: doorWidth, height: doorThickness };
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

  bossLabel() {
    return CONFIG.bossRoom.bossHpBar.label;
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
    ctx.fillText(this.bossLabel(), CONFIG.canvas.width / 2, bar.y - bar.labelGap);
  }
}
