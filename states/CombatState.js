import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { GameMap } from '../world/GameMap.js';
import { Camera } from '../world/Camera.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { StatPanel } from '../ui/StatPanel.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { EffectsSystem } from '../systems/EffectsSystem.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { GoldImpactEffect } from '../effects/GoldImpactEffect.js';
import { DamageNumberSystem } from '../effects/DamageNumberSystem.js';
import { ReachIndicator } from '../ui/ReachIndicator.js';
import { VignetteEffect } from '../effects/VignetteEffect.js';
import { DeathEffectSystem } from '../systems/DeathEffectSystem.js';
import { WaterSystem } from '../systems/WaterSystem.js';
import { ExpGainText } from '../effects/ExpGainText.js';
import { SkillCluster } from '../ui/SkillCluster.js';
import { Button } from '../ui/Button.js';
import { TutorialHub } from '../tutorial/TutorialHub.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { PathfindingSystem } from '../systems/PathfindingSystem.js';

export class CombatState extends State {
  constructor(game, areaConfig) {
    super(game);
    this.map = new GameMap(areaConfig);
    this.water = new WaterSystem(this.map, areaConfig);
    this.map.ponds = this.water.ponds;
    this.pathfinding = new PathfindingSystem(this.map);
    this.camera = new Camera(CONFIG.canvas.width, CONFIG.canvas.height);
    const { width, height } = CONFIG.canvas;
    this.healthBar = new ProgressBar(width / 2, height - 72, 360, 22, CONFIG.theme.healthBar);
    this.expBar = new ProgressBar(width / 2, height - 38, 420, 18, CONFIG.theme.expBar);
    this.skillCluster = new SkillCluster(width, height);
    this.statPanel = new StatPanel(CONFIG.skillCluster.statPanelLeft, height - 20);
    this.pointerOverUi = false;
    this.tracksPlaytime = true;
    this.showsStatPanel = true;
    this.showsHelpButton = true;
    const help = CONFIG.tutorial.helpButton;
    this.helpButton = new Button({ x: width - help.margin - help.size, y: help.margin, width: help.size, height: help.size, label: '?', fontSize: 18 });
    this.hub = new TutorialHub(game.tutorialProgress);
    this.hubSource = null;
    this.paused = false;
    this.pauseMenu = new PauseMenu();
    this.effects = new EffectsSystem();
    this.damageNumbers = new DamageNumberSystem(this.camera);
    this.deathEffects = new DeathEffectSystem();
    this.reachIndicator = new ReachIndicator();
    this.showsReachIndicator = true;
    this.player = null;
    this.enemies = [];
    this.projectiles = [];
    this.expTexts = [];
    this.slow = { startedAt: -Infinity, until: -Infinity, factor: 1, focus: null };
  }

  resetCombat() {
    this.expTexts = [];
    this.paused = false;
    this.projectiles = [];
    this.slow = { startedAt: -Infinity, until: -Infinity, factor: 1, focus: null };
    this.effects.clear();
    this.deathEffects.clear();
    this.water.clear();
    this.damageNumbers.clear();
    this.reachIndicator.reset();
    this.camera.reset();
    this.camera.follow(this.player, this.map, CONFIG.mapVisuals.cameraEdgeMargin);
  }

  update(dt) {
    const { input, clock } = this.game;
    if (input.wasPressed('Escape')) {
      this.pause();
      return;
    }
    this.effects.updateGame(dt);
    if (this.showsHelpButton && this.helpButton.isClicked(input)) {
      this.openHub('help');
      return;
    }
    this.handleStatInput(input);
    const aimPoint = this.camera.screenToWorld(input.mouse);
    this.water.update(dt, [this.player, ...this.enemies]);
    this.skillCluster.notePresses(input, this.player);
    this.player.update(dt, clock, input, aimPoint, this);
    this.reachIndicator.update(dt, this.player, clock);
    this.enemies.forEach((enemy) => enemy.update(dt, clock, this));
    this.projectiles.forEach((projectile) => projectile.update(dt, clock, this));
    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);
    this.separateEnemies();
    this.separatePlayer(clock);
    this.deathEffects.updateGame(dt, this);
    this.removeDeadEnemies();
    this.camera.follow(this.player, this.map, CONFIG.mapVisuals.cameraEdgeMargin);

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

  openHub(source) {
    this.paused = true;
    this.hubSource = source;
    this.hub.open({ classId: this.game.run.classId, allowClassChange: false, closeLabel: TUTORIAL_UI.resume });
  }

  reopenHub() {
    this.openHub(this.hubSource ?? 'help');
  }

  updateHub() {
    const { input } = this.game;
    this.hub.update(this.game.step, input.mouse);
    this.game.setPointer(this.hub.isHovering(input.mouse));
    const action = this.hub.handleInput(input);
    if (action?.type === 'start') this.game.startLessonFromRun({ lessonId: action.lessonId, classId: this.game.run.classId });
    if (action?.type !== 'close') return;
    if (this.hubSource === 'pause') this.pauseMenu.open();
    else this.paused = false;
    this.hubSource = null;
  }

  updatePaused() {
    const { input } = this.game;
    if (this.hubSource) {
      this.updateHub();
      return;
    }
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
    if (action === 'tutorial') this.openHub('pause');
    if (action === 'save') this.game.exitRun(true);
    if (action === 'discard') this.game.exitRun(false);
  }

  removeDeadEnemies() {
    this.enemies.filter((enemy) => !enemy.alive).forEach((enemy) => this.onEnemyDefeated(enemy));
    this.enemies = this.enemies.filter((enemy) => enemy.alive);
  }

  onEnemyDefeated(enemy) {
    this.sound('enemyDeath');
    this.deathEffects.spawn(enemy);
    if (!enemy.killedByExplosion || CONFIG.deathEffects.explosionKillsGiveExp) this.rewardKill(enemy);
  }

  sound(name) {
    this.game.audio.play(name);
  }

  startStunLoop(duration) {
    if (!CONFIG.audio.stunLoopEnabled) return;
    this.game.audio.startLoop('stunLoop', duration + CONFIG.audio.stun.loop.safetyExtra);
  }

  stopStunLoop() {
    this.game.audio.stopLoop('stunLoop');
  }

  handleStatInput(input) {
    if (!this.showsStatPanel) {
      this.pointerOverUi = false;
      return;
    }
    this.pointerOverUi = this.statPanel.contains(input.mouse) || (this.showsHelpButton && this.helpButton.contains(input.mouse));
    const hoveredStat = this.allocateStats(input);
    if (this.pointerOverUi && input.wasPressed('Mouse0')) input.suppressHeld();
    this.game.setPointer(hoveredStat !== null && StatSystem.canAllocate(this.player, hoveredStat));
  }

  allocateStats(input) {
    CONFIG.stats.forEach((stat, index) => {
      if (input.wasPressed(`Digit${index + 1}`)) StatSystem.allocate(this.player, stat.key);
    });
    const hoveredStat = this.statPanel.statAt(input.mouse);
    if (hoveredStat && input.wasPressed('Mouse0')) StatSystem.allocate(this.player, hoveredStat);
    return hoveredStat;
  }

  updateRealtime(realDt) {
    if (this.tracksPlaytime) this.game.run?.addPlaytime(realDt);
    this.map.update(realDt);
    this.water.updateEffects(realDt);
    this.expTexts.forEach((text) => text.update(realDt));
    this.expTexts = this.expTexts.filter((text) => text.alive);
    this.effects.update(realDt);
    this.deathEffects.update(realDt);
    this.damageNumbers.update(realDt);
    this.camera.updateFeel(realDt);
    this.healthBar.update(realDt);
    this.skillCluster.update(realDt, this.player, this.game.clock);
    this.player?.updateRealtime(realDt, this.game.clock, this);
  }

  playHeavyImpact(settings) {
    if (settings.hitStop && settings.stackHitStop) this.game.time.extendStop(settings.hitStop);
    else if (settings.hitStop) this.game.time.play([{ type: 'stop', duration: settings.hitStop }]);
    if (settings.shake) this.camera.shake(settings.shake);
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

  playGoldImpact(player, direction, amount) {
    if (player !== this.player) return;
    const impact = CONFIG.feel.goldImpact;
    const gold = CONFIG.theme.telegraph.gold;
    this.game.time.play([
      { type: 'stop', duration: impact.hitStop },
      { type: 'slow', duration: impact.slowMo.duration, factor: impact.slowMo.factor },
    ]);
    const effect = this.effects.add(new GoldImpactEffect(player.x, player.y, player.radius, gold));
    this.effects.ring(player.x, player.y, gold, impact.shockwave);
    this.effects.addScreen(new VignetteEffect(gold, impact.vignette));
    this.camera.shake(impact.shake);
    this.camera.kick(direction, impact.kick);
    this.camera.zoomPunch(impact.zoom);
    this.healthBar.impact((player.hp + amount) / player.maxHp, impact.hpBar);
    player.applyKnockback(direction, this.game.clock, effect);
  }

  playWallSlam(player, direction) {
    const { wallSlam, wallSlamDamage } = CONFIG.combat;
    const { clock } = this.game;
    this.game.time.interrupt({ type: 'stop', duration: wallSlam.hitStop });
    this.camera.shake(wallSlam.shake);
    const contactX = player.x + direction.x * player.radius;
    const contactY = player.y + direction.y * player.radius;
    this.effects.fanSparks(contactX, contactY, Math.atan2(-direction.y, -direction.x), CONFIG.theme.telegraph.gold, wallSlam.sparks);
    this.sound('hit');
    if (wallSlamDamage > 0) DamageSystem.deal(null, player, { attackType: 'wallSlam', clock, flat: wallSlamDamage, world: this });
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

  focusScale() {
    return 1;
  }

  timeScale(clock) {
    return clock < this.slow.until - CONFIG.loop.timeEpsilon ? this.slow.factor : 1;
  }

  startTimeSlow(clock, duration, factor, focus = null) {
    const active = clock < this.slow.until - CONFIG.loop.timeEpsilon;
    this.slow = { startedAt: active ? this.slow.startedAt : clock, until: clock + duration, factor, focus };
  }

  goldHitIn(player) {
    const threats = [...this.enemies, ...this.projectiles].map((source) => source.goldHitIn?.(player) ?? Infinity);
    return Math.min(Infinity, ...threats);
  }

  dimAmount(clock) {
    const { brightness, fadeIn, fadeOut } = CONFIG.feel.evadeDim;
    const { startedAt, until, focus } = this.slow;
    if (!focus) return 0;
    const elapsed = clock - startedAt;
    const remaining = until - clock;
    if (remaining <= 0) return 0;
    return (1 - brightness) * Math.max(0, Math.min(1, elapsed / fadeIn, remaining / fadeOut));
  }

  renderDim(ctx, amount) {
    const { color, margin } = CONFIG.feel.evadeDim;
    const view = this.camera.visibleBounds();
    ctx.save();
    ctx.globalAlpha = amount;
    ctx.fillStyle = color;
    ctx.fillRect(view.left - margin, view.top - margin, view.right - view.left + margin * 2, view.bottom - view.top + margin * 2);
    ctx.restore();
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
    if (!player.alive || player.isDashing(clock) || player.isHeavyDashing()) return;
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
    const granted = LevelSystem.isMaxLevel(this.player) ? 0 : Math.round(enemy.exp);
    const levelsGained = LevelSystem.addExp(this.player, enemy.exp);
    if (granted > 0) this.showExpGain(granted);
    if (levelsGained > 0) {
      this.player.showFeedback(`Level ${this.player.level}!`, CONFIG.theme.expBar, this.game.clock, CONFIG.expGainText.levelUpDelay);
      this.saveProgress();
      this.sound('levelUp');
    }
  }

  saveProgress() {
    this.game.saveRun();
  }

  showExpGain(amount) {
    const latest = this.expTexts[this.expTexts.length - 1];
    if (latest?.player === this.player && latest.canMerge()) latest.add(amount);
    else this.expTexts.push(new ExpGainText(this.player, amount));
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
    this.map.render(ctx, this.camera, [this.player, ...this.enemies]);
    this.renderArea(ctx, clock);
    this.water.render(ctx);
    this.deathEffects.renderGround(ctx);
    if (this.showsReachIndicator) this.reachIndicator.render(ctx, this.player, this, clock);
    this.player.renderHeavyPreview(ctx, clock, this);
    const dim = this.dimAmount(clock);
    const focus = dim > 0 ? this.slow.focus : null;
    const playerArrows = this.projectiles.filter((projectile) => projectile.hits === 'enemies');
    this.enemies.filter((enemy) => enemy !== focus).forEach((enemy) => enemy.render(ctx, clock));
    this.deathEffects.renderBodies(ctx);
    this.projectiles.filter((projectile) => projectile.hits !== 'enemies').forEach((projectile) => projectile.render(ctx));
    this.effects.renderWorld(ctx);
    if (dim > 0) this.renderDim(ctx, dim);
    if (focus && this.enemies.includes(focus)) focus.render(ctx, clock);
    playerArrows.forEach((projectile) => projectile.render(ctx));
    this.effects.renderGame(ctx);
    this.player.render(ctx, clock);
    this.expTexts.forEach((text) => text.render(ctx));
    this.effects.renderOver(ctx);
    this.damageNumbers.render(ctx);
    ctx.restore();
    this.renderScreenTint(ctx);
    this.renderHudLayer(ctx, clock);
    this.effects.renderScreen(ctx);
    if (this.paused) this.renderPaused(ctx);
  }

  renderHudLayer(ctx, clock) {
    this.skillCluster.render(ctx, this.player, clock);
    this.healthBar.render(ctx, this.player.hp / this.player.maxHp, `HP ${Math.ceil(this.player.hp)} / ${Math.round(this.player.maxHp)}`);
    this.expBar.render(ctx, this.expFraction(), this.expLabel());
    if (this.showsStatPanel) this.statPanel.render(ctx, this.player, this.game.input.mouse);
    if (this.showsHelpButton) this.helpButton.render(ctx, this.game.input.mouse);
    this.renderRunInfo(ctx);
    this.renderHud(ctx);
    this.renderOverlay(ctx, clock);
  }

  renderRunInfo(ctx) {
    const { theme } = CONFIG;
    ctx.fillStyle = theme.text;
    ctx.font = `bold 15px ${theme.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(`${this.game.run.difficultyName} · ${this.game.run.formattedPlaytime}`, CONFIG.canvas.width - 16, 60);
  }

  renderPaused(ctx) {
    if (this.hubSource) {
      this.hub.render(ctx, this.game.input.mouse);
      return;
    }
    this.pauseMenu.render(ctx, this.game.run, this.game.audio, this.game.input.mouse);
  }

  renderScreenTint() {}

  renderHud() {}

  renderArea() {}

  renderOverlay() {}
}
