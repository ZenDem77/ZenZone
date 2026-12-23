import { CONFIG } from '../data/config.js';
import { Boss } from '../entities/Boss.js';
import { BossEntrance } from '../world/BossEntrance.js';
import { WorldPortal } from '../effects/WorldPortal.js';
import { BossIntro } from '../cinematics/BossIntro.js';

export class BossPreview {
  constructor(state) {
    this.state = state;
    this.intro = new BossIntro(this);
    this.reset(null);
  }

  get camera() {
    return this.state.camera;
  }

  get effects() {
    return this.state.effects;
  }

  get player() {
    return this.state.player;
  }

  sound(name, options) {
    this.state.sound(name, options);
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
    Object.assign(this.player, CONFIG.tutorial.bossPreview.playerSpawn);
    this.player.resetMotion();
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
    this.entrance?.render(ctx, clock);
    this.entrance?.renderLabel(ctx);
    if (!this.inside) return;
    this.renderGate(ctx, clock);
    if (this.boss && !this.intro.playing) this.boss.render(ctx, clock);
  }

  renderGate(ctx, clock) {
    const { intro, room } = this;
    const spot = WorldPortal.spot(room);
    const time = intro.playing ? intro.time : clock;
    WorldPortal.render(ctx, spot, this.boss ? intro.gateOpening() : 1, time, intro.gateTheme);
    if (this.boss) WorldPortal.renderSeal(ctx, spot, time, intro.sealOpacity());
  }

  renderTraveler(ctx, clock) {
    WorldPortal.renderTraveler(ctx, this.player, this.intro.presence(), clock, this.intro.gateTheme);
  }

  renderWorld(ctx) {
    this.intro.renderWorld(ctx);
  }

  renderScreen(ctx) {
    this.intro.renderScreen(ctx);
  }
}
