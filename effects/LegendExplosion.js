import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';
import { CueRing } from '../ui/CueRing.js';

export class LegendExplosion {
  constructor(enemy) {
    this.enemy = enemy;
    this.x = enemy.x;
    this.y = enemy.y;
    this.blastRadius = enemy.radius + this.settings.blastPadding;
    this.elapsed = 0;
    this.exploded = false;
    this.burstAge = 0;
    this.chunks = [];
    this.streaks = [];
    this.spikes = [];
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
    const { frames, frameDuration } = this.settings.burst;
    return !this.exploded || this.burstAge < frames.length * frameDuration;
  }

  updateGame(dt) {
    if (!this.exploded) this.elapsed += dt;
  }

  update(realDt) {
    if (this.exploded) this.burstAge += realDt;
  }

  explode() {
    const { chunkCount, streakCount, spikeCount, chunkSides, chunkJitter, toneJitter } = this.settings.burst;
    this.exploded = true;
    const random = (min, max) => min + Math.random() * (max - min);
    const spread = (count, index) => (index / count) * Math.PI * 2 + random(-0.25, 0.25);
    this.chunks = Array.from({ length: chunkCount }, (_, index) => ({
      angle: spread(chunkCount, index),
      reach: random(0.75, 1.15),
      size: random(0.6, 1.4),
      tone: random(-toneJitter, toneJitter),
      rank: Math.random(),
      rotation: random(0, Math.PI * 2),
      corners: Array.from({ length: chunkSides }, () => random(1 - chunkJitter, 1 + chunkJitter)),
    }));
    this.streaks = Array.from({ length: streakCount }, (_, index) => ({
      angle: spread(streakCount, index),
      reach: random(0.8, 1.1),
      rank: Math.random(),
    }));
    this.spikes = Array.from({ length: spikeCount }, (_, index) => ({
      angle: spread(spikeCount, index),
      reach: random(0.7, 1.1),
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
      this.renderBurst(ctx);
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
    const flashOn = !Comfort.reduceFlashes && Math.floor(this.elapsed * settings.flashHz * 2) % 2 === 1;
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

  renderBurst(ctx) {
    const { frames, frameDuration } = this.settings.burst;
    const frame = frames[Math.min(frames.length - 1, Math.floor(this.burstAge / frameDuration))];
    const size = this.blastRadius;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (frame.flash) this.renderFlash(ctx, frame.flash * size);
    if (frame.streaks) this.renderStreaks(ctx, frame.streaks, size);
    if (frame.star) this.renderStar(ctx, frame.star, size);
    if (frame.chunks) this.renderChunks(ctx, frame.chunks, size);
    if (frame.highlights) this.renderHighlights(ctx, frame.highlights * size);
    ctx.restore();
  }

  renderFlash(ctx, radius) {
    const { tones, highlight, outlineWidth } = this.settings.burst;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = tones[0].fill;
    ctx.fill();
    ctx.strokeStyle = tones[0].outline;
    ctx.lineWidth = outlineWidth;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(radius * 0.15, -radius * 0.1, radius * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = highlight;
    ctx.fill();
  }

  renderStar(ctx, star, size) {
    const { star: colors, outlineWidth } = this.settings.burst;
    ctx.beginPath();
    this.spikes.forEach((spike, index) => {
      const next = this.spikes[(index + 1) % this.spikes.length];
      const gap = (next.angle - spike.angle + Math.PI * 2) % (Math.PI * 2);
      const tip = star.outer * spike.reach * size;
      const valley = star.inner * size;
      const valleyAngle = spike.angle + gap / 2;
      if (index === 0) ctx.moveTo(Math.cos(spike.angle) * tip, Math.sin(spike.angle) * tip);
      else ctx.lineTo(Math.cos(spike.angle) * tip, Math.sin(spike.angle) * tip);
      ctx.lineTo(Math.cos(valleyAngle) * valley, Math.sin(valleyAngle) * valley);
    });
    ctx.closePath();
    ctx.fillStyle = colors.fill;
    ctx.fill();
    ctx.strokeStyle = colors.outline;
    ctx.lineWidth = outlineWidth;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, star.inner * size * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = colors.core;
    ctx.fill();
  }

  renderStreaks(ctx, streaks, size) {
    const { tones } = this.settings.burst;
    const tone = tones[1];
    this.streaks.filter((streak) => streak.rank < streaks.keep).forEach((streak) => {
      const cos = Math.cos(streak.angle);
      const sin = Math.sin(streak.angle);
      const from = streaks.from * streak.reach * size;
      const to = streaks.to * streak.reach * size;
      ctx.beginPath();
      ctx.moveTo(cos * from, sin * from);
      ctx.lineTo(cos * to, sin * to);
      ctx.strokeStyle = tone.fill;
      ctx.lineWidth = streaks.width * size;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cos * to, sin * to, streaks.droplet * size, 0, Math.PI * 2);
      ctx.fillStyle = tone.fill;
      ctx.fill();
    });
  }

  renderChunks(ctx, chunks, size) {
    const { tones, outlineWidth } = this.settings.burst;
    this.chunks.filter((chunk) => chunk.rank < chunks.keep).forEach((chunk) => {
      const toneIndex = Math.max(0, Math.min(tones.length - 1, Math.round(chunks.tone + chunk.tone)));
      const tone = tones[toneIndex];
      const distance = chunks.distance * chunk.reach * size;
      const radius = chunks.size * chunk.size * size;
      const x = Math.cos(chunk.angle) * distance;
      const y = Math.sin(chunk.angle) * distance;
      const points = chunk.corners.map((corner, index) => {
        const angle = chunk.rotation + (index / chunk.corners.length) * Math.PI * 2;
        return { x: x + Math.cos(angle) * radius * corner, y: y + Math.sin(angle) * radius * corner };
      });
      LegendExplosion.traceBlob(ctx, points);
      ctx.fillStyle = tone.fill;
      ctx.fill();
      ctx.strokeStyle = tone.outline;
      ctx.lineWidth = outlineWidth;
      ctx.stroke();
    });
  }

  static traceBlob(ctx, points) {
    const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const start = middle(points[points.length - 1], points[0]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    points.forEach((point, index) => {
      const end = middle(point, points[(index + 1) % points.length]);
      ctx.quadraticCurveTo(point.x, point.y, end.x, end.y);
    });
    ctx.closePath();
  }

  renderHighlights(ctx, radius) {
    const { highlight } = this.settings.burst;
    ctx.fillStyle = highlight;
    this.chunks.slice(0, 3).forEach((chunk, index) => {
      const distance = radius * (0.6 + index * 0.5);
      ctx.beginPath();
      ctx.arc(Math.cos(chunk.angle) * distance, Math.sin(chunk.angle) * distance, radius * (1 - index * 0.2), 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
