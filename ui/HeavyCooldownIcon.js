import { CONFIG } from '../data/config.js';

export class HeavyCooldownIcon {
  constructor(canvasHeight) {
    const { size, margin } = this.settings;
    this.x = margin + size / 2;
    this.y = canvasHeight - margin - size / 2;
    this.time = 0;
    this.wasReady = true;
    this.readyAt = -Infinity;
  }

  get settings() {
    return CONFIG.heavyAttack.cooldownIcon;
  }

  get rightEdge() {
    return this.x + this.settings.size / 2;
  }

  update(realDt, player, clock) {
    this.time += realDt;
    if (!player) return;
    const ready = player.heavy.isReady(clock);
    if (ready && !this.wasReady) this.readyAt = this.time;
    this.wasReady = ready;
  }

  popScale() {
    const { readyPop } = this.settings;
    const age = this.time - this.readyAt;
    if (age < 0 || age >= readyPop.duration) return 1;
    return 1 + (readyPop.scale - 1) * Math.sin((Math.PI * age) / readyPop.duration);
  }

  render(ctx, player, clock) {
    const settings = this.settings;
    const { color } = CONFIG.heavyAttack;
    const { theme } = CONFIG;
    const { heavy } = player;
    const radius = settings.size / 2;
    const ready = heavy.isReady(clock);
    const scale = this.popScale();
    const flashing = this.time - this.readyAt < settings.readyFlashDuration;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = settings.backgroundOpacity;
    ctx.fillStyle = settings.background;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    if (!ready) this.renderSweep(ctx, radius, heavy.cooldownProgress(clock), color);
    ctx.globalAlpha = 1;
    ctx.lineWidth = settings.ringWidth;
    ctx.strokeStyle = flashing ? CONFIG.heavyAttack.full.flashColor : ready ? color : theme.dashEmpty;
    ctx.beginPath();
    ctx.arc(0, 0, radius - settings.ringWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.textInverse;
    if (ready) {
      ctx.font = `bold ${settings.labelSize}px ${theme.font}`;
      ctx.fillText(settings.label, 0, 0);
    } else {
      ctx.font = `bold ${settings.fontSize}px ${theme.font}`;
      ctx.fillText(heavy.cooldownRemaining(clock).toFixed(1), 0, 0);
    }
    ctx.restore();
  }

  renderSweep(ctx, radius, progress, color) {
    const top = -Math.PI / 2;
    ctx.globalAlpha = this.settings.sweepOpacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, top, top + Math.PI * 2 * progress);
    ctx.closePath();
    ctx.fill();
  }
}
