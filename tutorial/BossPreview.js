import { CONFIG } from '../data/config.js';
import { Boss } from '../entities/Boss.js';
import { BossEntrance } from '../world/BossEntrance.js';
import { BossIntro } from '../cinematics/BossIntro.js';

export class BossPreview {
  constructor(state) {
    this.state = state;
    this.intro = new BossIntro(this);
    this.reset(null);
  }

  get views() {
    return this.state.views;
  }

  get camera() {
    return this.state.camera;
  }

  get effects() {
    return this.state.effects;
  }

  get room() {
    return CONFIG.tutorial.arena;
  }

  get playing() {
    return this.intro.playing;
  }

  reset(layout) {
    this.entrance = layout?.entrance ? new BossEntrance({ ...layout.entrance, exitOffset: 0 }) : null;
    this.boss = null;
    this.inside = false;
    this.introDone = false;
  }

  enterRoom(player) {
    const spawn = CONFIG.tutorial.bossPreview.playerSpawn;
    this.entrance = null;
    this.inside = true;
    player.x = spawn.x;
    player.y = spawn.y;
    player.resetMotion();
  }

  createBoss() {
    const { x, y } = CONFIG.tutorial.bossPreview.bossSpawn;
    this.boss = new Boss(x, y);
    this.boss.dormantUntil = Infinity;
    return this.boss;
  }

  showBoss() {
    if (!this.boss) this.createBoss();
    this.introDone = true;
  }

  startIntro() {
    this.introDone = false;
    this.state.sound('bossLock');
    this.intro.start(this.createBoss());
  }

  startBattle() {
    this.introDone = true;
  }

  skip() {
    this.intro.skip();
  }

  update(realDt) {
    this.intro.update(realDt);
  }

  renderArea(ctx, clock) {
    if (this.entrance) this.views.render(ctx, this.entrance, clock);
    if (!this.inside) return;
    this.renderDoor(ctx);
    if (this.boss && !this.intro.playing) this.views.render(ctx, this.boss, clock);
  }

  renderDoor(ctx) {
    const { theme } = CONFIG;
    const { doorWidth, doorThickness } = CONFIG.bossRoom;
    const { width, height } = this.room;
    const locked = this.boss !== null;
    const doorSize = locked ? doorWidth * this.intro.sealProgress() : doorWidth;
    const x = (width - doorSize) / 2;
    const y = height - doorThickness;
    ctx.save();
    ctx.fillStyle = locked ? theme.doorLocked : theme.doorOpen;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    ctx.fillRect(x, y, doorSize, doorThickness);
    ctx.strokeRect(x, y, doorSize, doorThickness);
    ctx.fillStyle = theme.text;
    ctx.font = `bold 14px ${theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(locked ? 'LOCKED' : 'OPEN', (width + doorWidth) / 2 + CONFIG.tutorial.bossPreview.labelGap, height);
    ctx.restore();
  }

  renderWorld(ctx, clock) {
    this.intro.renderWorld(ctx, clock);
  }

  renderScreen(ctx) {
    this.intro.renderScreen(ctx);
  }
}
