import { CONFIG } from '../data/config.js';
import { CueRing } from '../ui/CueRing.js';

export class LegendExplosion {
  constructor(enemy) {
    this.enemy = enemy;
    this.x = enemy.x;
    this.y = enemy.y;
    this.blastRadius = enemy.radius + this.settings.blastPadding;
    this.elapsed = 0;
    this.exploded = false;
    this.shardAge = 0;
    this.shards = [];
  }

  get settings() {
    return CONFIG.deathEffects.explosion;
  }

  get lateStart() {
    return this.settings.fuseDuration - CONFIG.combat.flashDuration;
  }

  get ready() {
    return !this.exploded && this.elapsed >= this.settings.fuseDuration - CONFIG.loop.timeEpsilon;
  }

  get alive() {
    return !this.exploded || this.shardAge < this.settings.shards.duration;
  }

  updateGame(dt) {
    if (!this.exploded) this.elapsed += dt;
  }

  update(realDt) {
    if (this.exploded) this.shardAge += realDt;
  }

  explode() {
    const { shards } = this.settings;
    this.exploded = true;
    const random = (min, max) => min + Math.random() * (max - min);
    this.shards = Array.from({ length: shards.count }, (_, index) => ({
      angle: (index / shards.count) * Math.PI * 2 + random(-0.2, 0.2),
      distance: random(shards.minDistance, shards.maxDistance),
      spin: random(-shards.spin, shards.spin),
    }));
  }

  phase() {
    const { early, late, fuseDuration } = this.settings;
    const isLate = this.elapsed >= this.lateStart;
    const settings = isLate ? late : early;
    const start = isLate ? this.lateStart : 0;
    const end = isLate ? fuseDuration : this.lateStart;
    const progress = Math.min(1, Math.max(0, (this.elapsed - start) / (end - start)));
    return { late: isLate, settings, progress };
  }

  render(ctx) {
    if (this.exploded) {
      this.renderShards(ctx);
      return;
    }
    const { color, flashColor, shakeFrequency, early } = this.settings;
    const { late, settings, progress } = this.phase();
    const blastOpacity = late
      ? early.blastOpacity + (settings.blastOpacity - early.blastOpacity) * progress
      : settings.blastOpacity * progress;
    ctx.save();
    ctx.globalAlpha = blastOpacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.blastRadius, 0, Math.PI * 2);
    ctx.fill();
    if (late) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = settings.outlineWidth;
      ctx.stroke();
    }
    ctx.restore();

    const amplitude = settings.shakeFrom + (settings.shakeTo - settings.shakeFrom) * progress;
    const wave = this.elapsed * shakeFrequency * Math.PI * 2;
    const offsetX = Math.sin(wave) * amplitude;
    const offsetY = Math.cos(wave * 1.3) * amplitude;
    const flashOn = Math.floor(this.elapsed * settings.flashHz * 2) % 2 === 1;
    const pulse = 0.5 - 0.5 * Math.cos(this.elapsed * settings.flashHz * Math.PI * 2);
    const startPeak = late ? early.scalePeak : 1;
    const scale = 1 + (startPeak - 1 + (settings.scalePeak - startPeak) * progress) * pulse;
    this.renderBody(ctx, this.x + offsetX, this.y + offsetY, scale, flashOn ? flashColor : color);
    if (late) CueRing.render(ctx, this.x, this.y, this.enemy.radius, CONFIG.theme.telegraph.red, this.settings.fuseDuration - this.elapsed);
  }

  renderBody(ctx, x, y, scale, fill) {
    const { sides } = this.enemy.tier;
    const radius = this.enemy.radius * scale;
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = this.enemy.angle + (i * Math.PI * 2) / sides;
      const vx = x + Math.cos(angle) * radius;
      const vy = y + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  renderShards(ctx) {
    const { shards, color } = this.settings;
    const progress = Math.min(1, this.shardAge / shards.duration);
    const travel = 1 - (1 - progress) ** 3;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 1.5;
    this.shards.forEach((shard) => {
      const x = this.x + Math.cos(shard.angle) * shard.distance * travel;
      const y = this.y + Math.sin(shard.angle) * shard.distance * travel;
      const rotation = shard.angle + shard.spin * this.shardAge;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const corner = rotation + (i * Math.PI * 2) / 3;
        const length = i === 0 ? shards.size : shards.size * 0.6;
        const px = x + Math.cos(corner) * length;
        const py = y + Math.sin(corner) * length;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }
}
