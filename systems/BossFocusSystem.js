import { CONFIG } from '../data/config.js';

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export class BossFocusSystem {
  constructor() {
    this.reset();
  }

  get settings() {
    return CONFIG.boss.goldFocus;
  }

  get active() {
    return this.phase !== 'idle';
  }

  reset() {
    this.phase = 'idle';
    this.windupHitAt = null;
    this.style = null;
    this.projectile = null;
    this.timeScale = 1;
    this.slowAge = null;
    this.slowFrom = 1;
    this.zoom = { value: 0, tween: null };
    this.vignette = { value: 0, tween: null };
    this.zoomOutPending = false;
    this.target = { zoom: 1, x: 0, y: 0 };
  }

  update(world, clock) {
    const { boss, player } = world;
    if (!boss) return;
    if (this.phase === 'windup') this.followWindup(world, boss);
    if (this.phase === 'projectile') this.followProjectile(player);
    this.checkStart(world, boss, player, clock);
    if (this.active) this.aim(boss, player, world);
  }

  checkStart(world, boss, player, clock) {
    const startsGold = boss.alive && boss.state === 'windup' && boss.attackType === 'gold' && boss.attackStyle !== 'skill';
    if (!startsGold || boss.hitAt === this.windupHitAt || clock < boss.dormantUntil - CONFIG.loop.timeEpsilon) return;
    this.windupHitAt = boss.hitAt;
    if (this.inDanger(boss, player)) this.start(world, boss);
  }

  inDanger(boss, player) {
    const { danger } = this.settings;
    const dx = player.x - boss.x;
    const dy = player.y - boss.y;
    const along = dx * Math.cos(boss.angle) + dy * Math.sin(boss.angle);
    const across = Math.abs(-dx * Math.sin(boss.angle) + dy * Math.cos(boss.angle));
    if (boss.attackStyle === 'projectile') return along > 0 && across - player.radius <= danger.projectilePathWidth / 2;
    const { radius, arcDegrees } = boss.behavior.goldSlash;
    const halfArc = (arcDegrees * Math.PI) / 360;
    const facing = Math.abs(Math.atan2(across, along));
    return Math.hypot(dx, dy) - player.radius <= radius && facing <= halfArc;
  }

  start(world, boss) {
    const { zoomIn, vignette } = this.settings;
    this.phase = 'windup';
    this.style = boss.attackStyle;
    this.projectile = null;
    this.slowFrom = this.timeScale;
    this.slowAge = 0;
    this.zoomOutPending = false;
    this.zoom.tween = { from: this.zoom.value, to: 1, duration: zoomIn, ease: easeOutCubic, age: 0 };
    this.vignette.tween = { from: this.vignette.value, to: 1, duration: vignette.fadeIn, ease: easeOutCubic, age: 0 };
    world.sound('bossFocus');
  }

  followWindup(world, boss) {
    const stillWindingUp = boss.alive && boss.state === 'windup' && boss.hitAt === this.windupHitAt;
    if (stillWindingUp) return;
    const reachedHit = boss.alive && boss.time >= this.windupHitAt - CONFIG.loop.timeEpsilon;
    if (!reachedHit) {
      this.finish(true);
      return;
    }
    if (this.style === 'projectile') {
      const projectile = [...world.projectiles].reverse().find((entry) => entry.owner === boss && entry.attackType === 'gold' && entry.alive);
      if (projectile) {
        this.projectile = projectile;
        this.phase = 'projectile';
        return;
      }
    }
    this.finish(false);
  }

  followProjectile(player) {
    if (this.projectile.alive && this.projectile.goldHitIn(player) !== Infinity) return;
    this.finish(false);
  }

  finish(cancelled) {
    this.phase = 'idle';
    this.projectile = null;
    this.timeScale = 1;
    this.slowAge = null;
    this.vignette.tween = { from: this.vignette.value, to: 0, duration: this.settings.vignette.fadeOut, ease: easeOutCubic, age: 0 };
    if (cancelled) this.startZoomOut();
    else this.zoomOutPending = true;
  }

  startZoomOut() {
    this.zoomOutPending = false;
    this.zoom.tween = { from: this.zoom.value, to: 0, duration: this.settings.zoomOut, ease: easeInOut, age: 0 };
  }

  aim(boss, player, world) {
    const { zenGoldZoomMax, zenGoldZoomPadding, centerShift } = this.settings;
    const { width, height } = CONFIG.canvas;
    const dx = Math.abs(boss.x - player.x);
    const dy = Math.abs(boss.y - player.y);
    const padding = zenGoldZoomPadding * 2;
    const { restZoom } = world.camera;
    const zoom = Math.max(1, Math.min(zenGoldZoomMax, width / (dx + padding), height / (dy + padding)) / restZoom);
    const home = { x: world.camera.x + width / 2, y: world.camera.y + height / 2 };
    const middle = { x: (boss.x + player.x) / 2, y: (boss.y + player.y) / 2 };
    this.target = { zoom, x: (middle.x - home.x) * centerShift, y: (middle.y - home.y) * centerShift };
  }

  advance(tweened, realDt) {
    const { tween } = tweened;
    if (!tween) return;
    tween.age += realDt;
    const progress = clamp01(tween.age / tween.duration);
    tweened.value = tween.from + (tween.to - tween.from) * tween.ease(progress);
    if (progress >= 1) tweened.tween = null;
  }

  updateRealtime(realDt, time, camera, area) {
    const { zenGoldSlowScale, slowRampIn, zenGoldFocusTotalZoomCap } = this.settings;
    if (this.slowAge !== null) {
      this.slowAge += realDt;
      this.timeScale = this.slowFrom + (zenGoldSlowScale - this.slowFrom) * easeOutCubic(clamp01(this.slowAge / slowRampIn));
    }
    if (this.zoomOutPending && time.phases[0]?.type !== 'stop') this.startZoomOut();
    this.advance(this.zoom, realDt);
    this.advance(this.vignette, realDt);
    this.applyCamera(camera, area, zenGoldFocusTotalZoomCap);
  }

  applyCamera(camera, area, cap) {
    const amount = this.zoom.value;
    if (amount <= 0) {
      camera.setFocus(1, 0, 0, cap);
      return;
    }
    const zoom = 1 + (this.target.zoom - 1) * amount;
    const { width, height } = CONFIG.canvas;
    const halfWidth = width / (2 * zoom * camera.restZoom);
    const halfHeight = height / (2 * zoom * camera.restZoom);
    const centerX = camera.x + width / 2 + this.target.x * amount;
    const centerY = camera.y + height / 2 + this.target.y * amount;
    const clampedX = Math.min(Math.max(centerX, halfWidth), area.width - halfWidth);
    const clampedY = Math.min(Math.max(centerY, halfHeight), area.height - halfHeight);
    camera.setFocus(zoom, clampedX - (camera.x + width / 2), clampedY - (camera.y + height / 2), cap);
  }

  renderScreen(ctx) {
    const { vignette } = this.settings;
    const amount = this.vignette.value;
    if (amount <= 0) return;
    const { width, height } = CONFIG.canvas;
    const outer = Math.hypot(width, height) / 2;
    const gradient = ctx.createRadialGradient(width / 2, height / 2, outer * vignette.inner, width / 2, height / 2, outer);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, vignette.color);
    ctx.save();
    ctx.globalAlpha = vignette.opacity * amount;
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
