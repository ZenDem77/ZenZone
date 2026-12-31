import { CONFIG } from '../data/config.js';
import { Easing } from '../cinematics/Easing.js';
import { PictureShelf } from '../render/PictureShelf.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { GlowDisc } from './GlowDisc.js';
import { SummonCircle } from './SummonCircle.js';

const TAU = Math.PI * 2;

export class PlayerSoulDeath {
  constructor(player, clock, world, settings = CONFIG.deathEffects.player) {
    this.settings = settings;
    this.x = player.x;
    this.y = player.y;
    this.radius = player.radius;
    this.color = player.accent;
    this.age = 0;
    const random = new SeededRandom(settings.seed);
    this.half = Math.ceil(settings.snapshotRadius);
    this.shelf = new PictureShelf(1);
    this.paint = () => this.capture(player, clock);
    this.cracks = this.buildCracks(random.fork(1));
    this.shards = this.buildShards(random.fork(2));
    this.sparks = this.buildSparks(random.fork(3));
    this.cues = [
      { at: settings.crack.duration, action: () => world.sound('soulBreak') },
      { at: settings.ascend.at, action: () => world.sound('soulAscend') },
    ];
  }

  get finished() {
    return this.age >= this.settings.duration;
  }

  get snapshot() {
    return this.shelf.take('player', this.paint);
  }

  ramp(start, duration) {
    return Easing.clamp01((this.age - start) / duration);
  }

  capture(player, clock) {
    const canvas = document.createElement('canvas');
    canvas.width = this.half * 2;
    canvas.height = this.half * 2;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.translate(this.half - player.x, this.half - player.y);
    player.renderSilhouette(ctx, clock);
    return canvas;
  }

  buildCracks(random) {
    const { count, segments, jitter } = this.settings.crack;
    return Array.from({ length: count }, (_, index) => {
      const base = (index / count) * Math.PI * 2 + random.range(-jitter, jitter);
      const points = [{ x: 0, y: 0 }];
      for (let step = 1; step <= segments; step++) {
        const angle = base + random.range(-jitter, jitter);
        const distance = (this.radius * step) / segments;
        points.push({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });
      }
      return points;
    });
  }

  buildShards(random) {
    const { shards } = this.settings;
    const size = this.half * 2;
    const pixels = this.snapshot.getContext('2d').getImageData(0, 0, size, size).data;
    const center = Math.floor(shards.grain / 2);
    const pieces = [];
    for (let y = 0; y < size; y += shards.grain) {
      for (let x = 0; x < size; x += shards.grain) {
        const index = (Math.min(size - 1, y + center) * size + Math.min(size - 1, x + center)) * 4;
        if (pixels[index + 3] / 255 < shards.minAlpha) continue;
        pieces.push({
          x: x + center - this.half,
          y: y + center - this.half,
          color: `rgb(${pixels[index]}, ${pixels[index + 1]}, ${pixels[index + 2]})`,
        });
      }
    }
    const top = Math.min(...pieces.map((piece) => piece.y));
    const span = Math.max(...pieces.map((piece) => piece.y)) - top || 1;
    return pieces.map((piece) => ({
      ...piece,
      delay: ((piece.y - top) / span) * shards.release + random.next() * shards.releaseJitter,
      life: shards.life * (1 + random.range(-shards.lifeJitter, shards.lifeJitter)),
      size: shards.size * (1 + random.range(-shards.sizeJitter, shards.sizeJitter)),
      rise: shards.rise * random.range(0.6, 1.3),
      drift: random.range(-shards.drift, shards.drift),
      phase: random.range(0, TAU),
      turn: random.range(-shards.spin, shards.spin),
    }));
  }

  buildSparks(random) {
    const { count, spread, rise, min, max } = this.settings.sparks;
    return Array.from({ length: count }, () => ({
      x: random.range(-spread, spread),
      y: random.range(-rise, rise * 0.2),
      delay: random.next(),
      size: random.range(min, max),
      phase: random.range(0, TAU),
    }));
  }

  update(realDt) {
    this.age += realDt;
    while (this.cues.length && this.age >= this.cues[0].at) this.cues.shift().action();
  }

  render(ctx) {
    const { crack, circle, ascend } = this.settings;
    this.renderDim(ctx);
    const leaving = 1 - this.ramp(ascend.at + ascend.duration, circle.fadeOut);
    SummonCircle.render(ctx, this.x, this.y, circle, {
      progress: Easing.inOut(this.ramp(circle.start, circle.draw)), spin: this.age * circle.spin, color: this.color, opacity: circle.opacity * leaving,
    });
    this.renderBeam(ctx);
    if (this.age < crack.duration) this.renderCracked(ctx, this.age / crack.duration);
    else this.renderShards(ctx, this.age - crack.duration);
    this.renderSoul(ctx);
    this.renderSparks(ctx);
  }

  renderDim(ctx) {
    const { color, opacity, fadeIn, fadeOut, reach } = this.settings.dim;
    const amount = this.ramp(0, fadeIn) * (1 - this.ramp(this.settings.duration - fadeOut, fadeOut));
    if (amount <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity * amount;
    ctx.fillStyle = color;
    ctx.fillRect(this.x - reach, this.y - reach, reach * 2, reach * 2);
    ctx.restore();
  }

  renderCracked(ctx, progress) {
    const { crack } = this.settings;
    const x = this.x + Math.sin(this.age * 90) * crack.shake * progress;
    ctx.drawImage(this.snapshot, x - this.half, this.y - this.half);
    GlowDisc.render(ctx, x, this.y, this.radius * crack.glowReach, crack.color, progress * progress * crack.glow);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, this.y, this.radius, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = crack.color;
    ctx.shadowColor = crack.color;
    ctx.shadowBlur = crack.blur * progress;
    ctx.lineWidth = crack.width * (0.6 + progress);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.cracks.forEach((points) => this.traceCrack(ctx, points, x, progress));
    ctx.restore();
  }

  traceCrack(ctx, points, x, progress) {
    const reach = progress * (points.length - 1);
    ctx.beginPath();
    ctx.moveTo(x + points[0].x, this.y + points[0].y);
    for (let index = 1; index < points.length; index++) {
      const amount = Math.min(1, reach - (index - 1));
      if (amount <= 0) break;
      const from = points[index - 1];
      const to = points[index];
      ctx.lineTo(x + from.x + (to.x - from.x) * amount, this.y + from.y + (to.y - from.y) * amount);
    }
    ctx.stroke();
  }

  renderShards(ctx, time) {
    const { shards } = this.settings;
    ctx.save();
    this.shards.forEach((shard) => {
      const elapsed = time - shard.delay;
      if (elapsed >= shard.life) return;
      if (elapsed <= 0) {
        const block = shards.grain + 1;
        ctx.fillStyle = shard.color;
        ctx.fillRect(this.x + shard.x - block / 2, this.y + shard.y - block / 2, block, block);
        return;
      }
      const progress = elapsed / shard.life;
      const sway = Math.sin(elapsed * shards.sway.rate + shard.phase) * shards.sway.distance * progress;
      const x = this.x + shard.x * (1 - progress * shards.gather) + shard.drift * progress + sway;
      const y = this.y + shard.y - shard.rise * progress * progress;
      const size = shard.size * (1 - progress * (1 - shards.endSize));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(shard.turn * progress);
      ctx.globalAlpha = Math.min(1, (1 - progress) * 1.6);
      ctx.fillStyle = shard.color;
      PlayerSoulDeath.traceShard(ctx, size);
      const lit = Math.min(1, progress / shards.lightAt);
      if (lit > 0) {
        ctx.globalAlpha *= lit;
        ctx.fillStyle = shard.phase > Math.PI ? this.color : this.settings.light;
        PlayerSoulDeath.traceShard(ctx, size);
      }
      ctx.restore();
    });
    ctx.restore();
  }

  static traceShard(ctx, size) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.6, size * 0.5);
    ctx.lineTo(size * 0.1, -size * 0.75);
    ctx.lineTo(size * 0.7, size * 0.4);
    ctx.closePath();
    ctx.fill();
  }

  renderSoul(ctx) {
    const { soul, ascend, light } = this.settings;
    const grown = Easing.outBack(this.ramp(soul.start, soul.grow), soul.overshoot);
    const flown = Easing.in(this.ramp(ascend.at, ascend.duration));
    if (this.age < soul.start || flown >= 1) return;
    const beat = 1 + soul.beat.amount * Math.max(0, Math.sin((this.age - soul.start) * soul.beat.rate));
    const y = this.y - soul.lift * Easing.inOut(this.ramp(soul.start, ascend.at - soul.start)) - ascend.height * flown;
    const x = this.x + Math.sin((this.age - soul.start) * soul.sway.rate) * soul.sway.distance * (1 - flown);
    GlowDisc.render(ctx, x, y, soul.glow * grown * beat, this.color, soul.opacity);
    ctx.save();
    ctx.fillStyle = light;
    ctx.beginPath();
    const size = soul.size * grown * beat;
    const tail = soul.tail * (1 + flown * soul.stretch) * grown;
    ctx.arc(x, y, size, Math.PI, TAU);
    ctx.quadraticCurveTo(x + size * 0.8, y + tail * 0.4, x + Math.sin(this.age * 9) * size * 0.5, y + tail);
    ctx.quadraticCurveTo(x - size * 0.8, y + tail * 0.4, x - size, y);
    ctx.fill();
    ctx.restore();
  }

  renderBeam(ctx) {
    const { ascend, light } = this.settings;
    const opening = Easing.out(this.ramp(ascend.at - ascend.lead, ascend.lead));
    const closing = 1 - Easing.in(this.ramp(ascend.at + ascend.duration * 0.6, ascend.fade));
    const width = ascend.width * opening * closing;
    if (width <= 0) return;
    ctx.save();
    for (const [color, share, opacity] of [[this.color, 1, 0.35], [this.color, 0.6, 0.4], [light, 0.26, 0.8]]) {
      const gradient = ctx.createLinearGradient(0, this.y, 0, this.y - ascend.height);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, `${color}00`);
      ctx.globalAlpha = opacity * opening;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(this.x, this.y, width * share, width * share * ascend.foot, 0, 0, Math.PI);
      ctx.lineTo(this.x - width * share, this.y - ascend.height);
      ctx.lineTo(this.x + width * share, this.y - ascend.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  renderSparks(ctx) {
    const { sparks, ascend, light } = this.settings;
    const age = this.age - ascend.at;
    if (age <= 0) return;
    ctx.save();
    this.sparks.forEach((spark) => {
      const progress = Easing.clamp01((age - spark.delay * sparks.stagger) / sparks.life);
      if (progress <= 0 || progress >= 1) return;
      ctx.globalAlpha = Math.sin(progress * Math.PI);
      ctx.fillStyle = spark.phase > Math.PI ? this.color : light;
      const x = this.x + spark.x + Math.sin(age * 3 + spark.phase) * sparks.sway;
      const y = this.y + spark.y + sparks.fall * progress;
      ctx.beginPath();
      ctx.moveTo(x, y - spark.size);
      ctx.lineTo(x + spark.size * 0.45, y);
      ctx.lineTo(x, y + spark.size);
      ctx.lineTo(x - spark.size * 0.45, y);
      ctx.fill();
    });
    ctx.restore();
  }
}
