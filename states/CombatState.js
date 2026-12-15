import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { GameMap } from '../world/GameMap.js';
import { Camera } from '../world/Camera.js';
import { DashIndicator } from '../ui/DashIndicator.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { StatPanel } from '../ui/StatPanel.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { SkillIndicator } from '../ui/SkillIndicator.js';
import { EffectsSystem } from '../systems/EffectsSystem.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { SaveSystem } from '../systems/SaveSystem.js';

export class CombatState extends State {
  constructor(game, areaConfig) {
    super(game);
    this.map = new GameMap(areaConfig);
    this.camera = new Camera(CONFIG.canvas.width, CONFIG.canvas.height);
    const { width, height } = CONFIG.canvas;
    this.dashIndicator = new DashIndicator(width - 190, height - 40);
    this.skillIndicator = new SkillIndicator(width - 190, height - 84);
    this.healthBar = new ProgressBar(width / 2, height - 72, 360, 22, CONFIG.theme.healthBar);
    this.expBar = new ProgressBar(width / 2, height - 38, 420, 18, CONFIG.theme.expBar);
    this.statPanel = new StatPanel(20, height - 20);
    this.pointerOverUi = false;
    this.paused = false;
    this.pauseMenu = new PauseMenu();
    this.effects = new EffectsSystem();
    this.player = null;
    this.enemies = [];
    this.projectiles = [];
    this.slow = { until: -Infinity, factor: 1 };
  }

  resetCombat() {
    this.paused = false;
    this.projectiles = [];
    this.slow = { until: -Infinity, factor: 1 };
    this.effects.clear();
    this.camera.reset();
    this.camera.follow(this.player, this.map);
  }

  update(dt) {
    const { input, clock } = this.game;
    if (input.wasPressed('Escape')) {
      this.pause();
      return;
    }
    this.handleStatInput(input);
    const aimPoint = this.camera.screenToWorld(input.mouse);
    this.player.update(dt, clock, input, aimPoint, this);
    this.enemies.forEach((enemy) => enemy.update(dt, clock, this));
    this.projectiles.forEach((projectile) => projectile.update(dt, clock, this));
    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);
    this.separateEnemies();
    this.separatePlayer(clock);
    this.removeDeadEnemies();
    this.camera.follow(this.player, this.map);

    if (!this.player.alive) {
      this.onPlayerDefeated();
      return;
    }
    this.updateArea(dt, clock);
  }

  updateArea() {}

  onPlayerDefeated() {
    this.sound('defeat');
    this.game.recordDeath();
    this.game.changeState('End', { result: 'loss' });
  }

  pause() {
    this.paused = true;
    this.pauseMenu.open();
  }

  updatePaused() {
    const { input } = this.game;
    if (input.wasPressed('Escape')) {
      this.paused = false;
      return;
    }
    if (this.pauseMenu.volumeControl.handleInput(input, this.game.audio)) {
      SaveSystem.saveSettings(this.game.audio.settings);
    }
    const action = this.pauseMenu.handleInput(input);
    this.game.setPointer(this.pauseMenu.isHovering(input.mouse));
    if (action === 'resume') this.paused = false;
    if (action === 'save') this.game.exitRun(true);
    if (action === 'discard') this.game.exitRun(false);
  }

  removeDeadEnemies() {
    this.enemies.filter((enemy) => !enemy.alive).forEach((enemy) => this.onEnemyDefeated(enemy));
    this.enemies = this.enemies.filter((enemy) => enemy.alive);
  }

  onEnemyDefeated(enemy) {
    this.sound('enemyDeath');
    this.rewardKill(enemy);
  }

  sound(name) {
    this.game.audio.play(name);
  }

  handleStatInput(input) {
    this.pointerOverUi = this.statPanel.contains(input.mouse);
    CONFIG.stats.forEach((stat, index) => {
      if (input.wasPressed(`Digit${index + 1}`)) StatSystem.allocate(this.player, stat.key);
    });
    const hoveredStat = this.statPanel.statAt(input.mouse);
    if (hoveredStat && input.wasPressed('Mouse0')) StatSystem.allocate(this.player, hoveredStat);
    this.game.setPointer(hoveredStat !== null && StatSystem.canAllocate(this.player, hoveredStat));
  }

  updateRealtime(realDt) {
    this.game.run.addPlaytime(realDt);
    this.effects.update(realDt);
    this.camera.updateFeel(realDt);
  }

  playDefenseFeedback(player, withSlowMo) {
    const { hitStop, parrySlowMo } = CONFIG.feel;
    const phases = [{ type: 'stop', duration: hitStop.defend }];
    if (withSlowMo) phases.push({ type: 'slow', duration: parrySlowMo.duration, factor: parrySlowMo.factor });
    this.game.time.play(phases);
    this.effects.burst(player.x, player.y, CONFIG.theme.telegraph.gold);
    this.camera.zoomPunch(CONFIG.feel.zoom.defend);
    this.camera.shake();
  }

  playDashFeedback(player, attackType) {
    if (attackType === 'normal') {
      this.effects.afterimages(player);
      return;
    }
    const color = CONFIG.theme.telegraph[attackType];
    this.game.time.play([{ type: 'stop', duration: CONFIG.feel.hitStop.dash }]);
    this.effects.rimAfterimages(player, color);
    this.effects.dodgeBurst(player.dashOrigin.x, player.dashOrigin.y, color);
    this.camera.zoomPunch(CONFIG.feel.zoom.dodge);
  }

  timeScale(clock) {
    return clock < this.slow.until - CONFIG.loop.timeEpsilon ? this.slow.factor : 1;
  }

  startTimeSlow(clock, duration, factor) {
    this.slow = { until: clock + duration, factor };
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
    const { player } = this;
    if (!player.alive || player.isDashing(clock)) return;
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

  rewardKill(enemy) {
    const levelsGained = LevelSystem.addExp(this.player, enemy.exp);
    if (levelsGained > 0) {
      this.player.showFeedback(`Level ${this.player.level}!`, CONFIG.theme.expBar, this.game.clock);
      this.game.saveRun();
      this.sound('levelUp');
    }
  }

  expLabel() {
    const { player } = this;
    if (LevelSystem.isMaxLevel(player)) return `Lv ${player.level} ${player.classDef.name} · MAX`;
    return `Lv ${player.level} ${player.classDef.name} · ${player.exp} / ${LevelSystem.expToNext(player.level)} EXP`;
  }

  expFraction() {
    const { player } = this;
    if (LevelSystem.isMaxLevel(player)) return 1;
    return player.exp / LevelSystem.expToNext(player.level);
  }

  render(ctx) {
    const { clock } = this.game;
    ctx.save();
    this.camera.apply(ctx);
    this.map.render(ctx, this.camera);
    this.renderArea(ctx, clock);
    this.enemies.forEach((enemy) => enemy.render(ctx, clock));
    this.projectiles.forEach((projectile) => projectile.render(ctx));
    this.effects.renderWorld(ctx);
    this.player.render(ctx, clock);
    ctx.restore();
    if (this.timeScale(clock) < 1) {
      ctx.fillStyle = CONFIG.theme.slowOverlay;
      ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    }
    this.skillIndicator.render(ctx, this.player, clock);
    this.dashIndicator.render(ctx, this.player, clock);
    this.healthBar.render(ctx, this.player.hp / this.player.maxHp, `HP ${Math.ceil(this.player.hp)} / ${Math.round(this.player.maxHp)}`);
    this.expBar.render(ctx, this.expFraction(), this.expLabel());
    this.statPanel.render(ctx, this.player, this.game.input.mouse);
    this.renderRunInfo(ctx);
    this.renderHud(ctx);
    this.renderOverlay(ctx, clock);
    this.effects.renderScreen(ctx);
    if (this.paused) this.renderPaused(ctx);
  }

  renderRunInfo(ctx) {
    const { theme } = CONFIG;
    ctx.fillStyle = theme.text;
    ctx.font = `bold 15px ${theme.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(`Difficulty ${this.game.run.difficulty} · ${this.game.run.formattedPlaytime}`, CONFIG.canvas.width - 16, 60);
  }

  renderPaused(ctx) {
    this.pauseMenu.render(ctx, this.game.run, this.game.audio, this.game.input.mouse);
  }

  renderHud() {}

  renderArea() {}

  renderOverlay() {}
}
