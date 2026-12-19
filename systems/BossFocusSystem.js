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

  reset() {
    this.following = false;
    this.zoom = { value: 0, tween: null };
    this.vignette = { value: 0, tween: null };
    this.zoomOutPending = false;
    this.target = { zoom: 1, x: 0, y: 0 };
  }

  handle(type, data) {
    if (type !== 'bossFocus') return;
    if (data.state === 'start') this.start();
    else this.finish(data.cancelled);
  }

  start() {
    const { zoomIn, vignette } = this.settings;
    this.following = true;
    this.zoomOutPending = false;
    this.zoom.tween = { from: this.zoom.value, to: 1, duration: zoomIn, ease: easeOutCubic, age: 0 };
    this.vignette.tween = { from: this.vignette.value, to: 1, duration: vignette.fadeIn, ease: easeOutCubic, age: 0 };
  }

  finish(cancelled) {
    this.following = false;
    this.vignette.tween = { from: this.vignette.value, to: 0, duration: this.settings.vignette.fadeOut, ease: easeOutCubic, age: 0 };
    if (cancelled) this.startZoomOut();
    else this.zoomOutPending = true;
  }

  startZoomOut() {
    this.zoomOutPending = false;
    this.zoom.tween = { from: this.zoom.value, to: 0, duration: this.settings.zoomOut, ease: easeInOut, age: 0 };
  }

  aim(boss, player, camera) {
    const { zenGoldZoomMax, zenGoldZoomPadding, centerShift } = this.settings;
    const { width, height } = CONFIG.canvas;
    const dx = Math.abs(boss.x - player.x);
    const dy = Math.abs(boss.y - player.y);
    const padding = zenGoldZoomPadding * 2;
    const zoom = Math.max(1, Math.min(zenGoldZoomMax, width / (dx + padding), height / (dy + padding)));
    const home = { x: camera.x + width / 2, y: camera.y + height / 2 };
    const middle = { x: (boss.x + player.x) / 2, y: (boss.y + player.y) / 2 };
    this.target = { zoom, x: (middle.x - home.x) * centerShift, y: (middle.y - home.y) * centerShift };
  }

  follow(boss, player, camera) {
    if (this.following && boss && player) this.aim(boss, player, camera);
  }

  advance(tweened, realDt) {
    const { tween } = tweened;
    if (!tween) return;
    tween.age += realDt;
    const progress = clamp01(tween.age / tween.duration);
    tweened.value = tween.from + (tween.to - tween.from) * tween.ease(progress);
    if (progress >= 1) tweened.tween = null;
  }

  updateRealtime(realDt, timeStopped, camera, area) {
    if (this.zoomOutPending && !timeStopped) this.startZoomOut();
    this.advance(this.zoom, realDt);
    this.advance(this.vignette, realDt);
    this.applyCamera(camera, area, this.settings.zenGoldFocusTotalZoomCap);
  }

  applyCamera(camera, area, cap) {
    const amount = this.zoom.value;
    if (amount <= 0) {
      camera.setFocus(1, 0, 0, cap);
      return;
    }
    const zoom = 1 + (this.target.zoom - 1) * amount;
    const { width, height } = CONFIG.canvas;
    const halfWidth = width / (2 * zoom);
    const halfHeight = height / (2 * zoom);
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
