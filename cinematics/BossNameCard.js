import { CONFIG } from '../data/config.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { LightningBolt } from '../effects/LightningBolt.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Comfort } from '../systems/Comfort.js';
import { Easing } from './Easing.js';

const TAU = Math.PI * 2;

export class BossNameCard {
  constructor(settings) {
    this.settings = settings;
    this.time = 0;
    const random = new SeededRandom(settings.seed);
    this.edges = this.createEdges(random.fork(1));
    this.shards = this.createShards(random.fork(2));
    this.bolts = this.createBolts(random.fork(3));
    this.crack = LightningBolt.path({ x: -settings.crack.reach, y: settings.crack.lean }, { x: settings.crack.reach, y: -settings.crack.lean }, random.fork(4), settings.crack.jag, settings.crack.splits);
    this.letters = this.layout();
  }

  ramp(start, duration) {
    return Easing.clamp01((this.time - this.settings.start - start) / duration);
  }

  createEdges(random) {
    const { points, halfWidth, halfHeight, ragged, bend } = this.settings.tear;
    return Array.from({ length: points }, (_, index) => {
      const share = index / (points - 1);
      const profile = Math.sin(share * Math.PI) ** 0.45;
      return {
        x: (share * 2 - 1) * halfWidth,
        middle: random.range(-bend, bend),
        top: halfHeight * profile * random.range(ragged, 1),
        bottom: halfHeight * profile * random.range(ragged, 1),
        phase: random.range(0, TAU),
      };
    });
  }

  createShards(random) {
    const { count, near, far, min, max } = this.settings.shards;
    return Array.from({ length: count }, () => ({
      from: random.range(-1, 1),
      angle: random.range(0, TAU),
      reach: random.range(near, far),
      turn: random.range(-5, 5),
      corners: Array.from({ length: 3 }, (_, corner) => ({ angle: (corner / 3) * TAU + random.range(-0.5, 0.5), size: random.range(min, max) })),
    }));
  }

  createBolts(random) {
    const { tear, strikes } = this.settings;
    const { bolt, crawl } = CONFIG.dimensionalRift;
    return strikes.map(({ at, from, to }, index) => ({
      at,
      bolt: new LightningBolt({ x: from * tear.halfWidth, y: 0 }, { x: to * tear.halfWidth, y: 0 }, random.fork(index), { ...bolt, ...crawl.bolt }),
    }));
  }

  layout() {
    const { title, height, spacing } = this.settings;
    const total = title.reduce((sum, letter) => sum + letter.width, 0) * height + spacing * (title.length - 1);
    let x = -total / 2;
    return title.map(({ width, points }) => {
      const placed = points.map(([px, py]) => [x + px * height, (py - 0.5) * height]);
      x += width * height + spacing;
      return placed;
    });
  }

  render(ctx, time) {
    this.time = time;
    const { start, y, tear, close } = this.settings;
    const closing = this.ramp(close.at, close.duration);
    if (time < start || closing >= 1) return;
    const shut = 1 - Easing.in(Easing.clamp01(closing * 2));
    const length = Easing.out(this.ramp(0, tear.crackTime)) * (1 - Easing.in(Easing.clamp01(closing * 2 - 1)));
    const open = tear.hairline + (1 - tear.hairline) * Easing.outBack(this.ramp(tear.openAt, tear.openTime), tear.overshoot) * shut;
    ctx.save();
    ctx.translate(CONFIG.canvas.width / 2, y);
    this.renderTear(ctx, length, open);
    ctx.save();
    ctx.scale(1, shut);
    if (shut > 0) this.renderTitle(ctx);
    ctx.restore();
    this.renderShards(ctx);
    this.bolts.forEach(({ at, bolt }) => bolt.render(ctx, time - start - at));
    this.renderSubtitle(ctx, 1 - closing);
    ctx.restore();
  }

  traceTear(ctx, length, open) {
    const { shimmer } = CONFIG.dimensionalRift;
    const live = (edge, side) => Math.sin(this.time * shimmer.rate + edge.phase + side) * shimmer.distance;
    ctx.beginPath();
    this.edges.forEach((edge) => ctx.lineTo(edge.x * length, edge.middle - edge.top * open + live(edge, 0)));
    [...this.edges].reverse().forEach((edge) => ctx.lineTo(edge.x * length, edge.middle + edge.bottom * open + live(edge, 1)));
    ctx.closePath();
  }

  renderTear(ctx, length, open) {
    const { halfWidth, edgeScale } = this.settings.tear;
    const { voidColors, edge, color } = CONFIG.dimensionalRift;
    ctx.save();
    this.traceTear(ctx, length, open);
    const gradient = ctx.createLinearGradient(-halfWidth, 0, halfWidth, 0);
    [voidColors[1], voidColors[2], voidColors[2], voidColors[1]].forEach((shade, index, all) => gradient.addColorStop(index / (all.length - 1), shade));
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineJoin = 'miter';
    for (const line of edge) {
      ctx.strokeStyle = line.color;
      ctx.lineWidth = line.width * edgeScale;
      ctx.shadowColor = color;
      ctx.shadowBlur = line.blur;
      this.traceTear(ctx, length, open);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderTitle(ctx) {
    const { slam, flare, crack, height } = this.settings;
    const landed = this.ramp(slam.at, slam.duration);
    if (landed <= 0) return;
    const scale = slam.from + (1 - slam.from) * Easing.in(landed);
    const light = landed < 1 ? 0 : 1 - this.ramp(slam.at + slam.duration, flare.duration);
    const split = Easing.out(this.ramp(crack.at, crack.duration));
    if (light > 0) GlowDisc.render(ctx, 0, 0, flare.radius, CONFIG.dimensionalRift.impact.glow, Comfort.flash(flare.opacity) * light);
    ctx.save();
    ctx.globalAlpha *= landed;
    ctx.scale(scale, scale);
    if (split <= 0) this.renderLetters(ctx);
    else {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.beginPath();
        this.crack.forEach((point) => ctx.lineTo(point.x, point.y));
        ctx.lineTo(crack.reach, side * height * 2);
        ctx.lineTo(-crack.reach, side * height * 2);
        ctx.closePath();
        ctx.clip();
        ctx.translate(-side * crack.shift * split, side * crack.gap * split);
        this.renderLetters(ctx);
        ctx.restore();
      }
      this.renderCrack(ctx, split);
    }
    ctx.restore();
  }

  renderLetters(ctx) {
    const { height, face, outline } = this.settings;
    const gradient = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
    face.forEach((color, index) => gradient.addColorStop(index / (face.length - 1), color));
    ctx.save();
    ctx.lineJoin = 'miter';
    this.letters.forEach((points) => {
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      ctx.strokeStyle = outline.color;
      ctx.lineWidth = outline.width;
      ctx.shadowColor = outline.color;
      ctx.shadowBlur = outline.blur;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = gradient;
      ctx.fill();
    });
    ctx.restore();
  }

  renderCrack(ctx, progress) {
    const { lines } = this.settings.crack;
    const shown = Math.max(2, Math.ceil(this.crack.length * progress));
    ctx.save();
    ctx.lineJoin = 'miter';
    lines.forEach(({ color, width }) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      this.crack.slice(0, shown).forEach((point) => ctx.lineTo(point.x, point.y));
      ctx.stroke();
    });
    ctx.restore();
  }

  renderShards(ctx) {
    const { slam, shards, tear } = this.settings;
    const progress = this.ramp(slam.at + slam.duration, shards.duration);
    if (progress <= 0 || progress >= 1) return;
    const { fill, edge } = CONFIG.dimensionalRift.fragments;
    const flown = Easing.out(progress);
    ctx.save();
    ctx.globalAlpha *= 1 - progress;
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    this.shards.forEach((shard) => {
      ctx.save();
      ctx.translate(shard.from * tear.halfWidth * shards.spread + Math.cos(shard.angle) * shard.reach * flown, Math.sin(shard.angle) * shard.reach * flown);
      ctx.rotate(shard.turn * flown);
      ctx.beginPath();
      shard.corners.forEach(({ angle, size }) => ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  renderSubtitle(ctx, opacity) {
    const { subtitle } = this.settings;
    const { text, at, duration, size, spacing, offset, color, glow, blur, rise, line } = subtitle;
    const progress = this.ramp(at, duration);
    if (progress <= 0) return;
    const letters = [...text.toUpperCase()];
    ctx.save();
    ctx.translate(0, offset);
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.shadowColor = glow;
    ctx.shadowBlur = blur;
    const widths = letters.map((letter) => ctx.measureText(letter).width);
    const half = (widths.reduce((sum, width) => sum + width, 0) + spacing * (letters.length - 1)) / 2;
    let x = -half;
    letters.forEach((letter, index) => {
      const middle = Math.abs(index / (letters.length - 1) - 0.5) * 2;
      const shown = Easing.clamp01(progress * 2 - middle);
      ctx.globalAlpha = opacity * shown;
      ctx.fillText(letter, x, rise * (1 - Easing.out(shown)));
      x += widths[index] + spacing;
    });
    ctx.globalAlpha = opacity;
    ctx.fillStyle = line.color;
    const reach = line.length * Easing.out(progress);
    for (const side of [-1, 1]) {
      const inner = side * (half + line.gap);
      ctx.beginPath();
      ctx.moveTo(inner, -line.width);
      ctx.lineTo(inner + side * reach, 0);
      ctx.lineTo(inner, line.width);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
