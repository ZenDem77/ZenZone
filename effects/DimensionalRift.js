import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';
import { Easing } from '../cinematics/Easing.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { GlowDisc } from './GlowDisc.js';
import { LightningBolt } from './LightningBolt.js';

const TAU = Math.PI * 2;

export class DimensionalRift {
  constructor(x, y, timing, bodyRadius) {
    this.x = x;
    this.y = y;
    this.timing = timing;
    this.settings = CONFIG.dimensionalRift;
    this.time = 0;
    const random = new SeededRandom(this.settings.seed);
    this.edges = this.createEdges(random.fork(1));
    this.fractures = this.createFractures(random.fork(2));
    this.fragments = this.createFragments(random.fork(3));
    this.stars = this.createStars(random.fork(4));
    this.bolts = this.createBolts(random.fork(5), bodyRadius);
    this.streaks = this.createStreaks(random.fork(6));
  }

  ramp(start, duration) {
    return Easing.clamp01((this.time - start) / duration);
  }

  get length() {
    const { crackStart, crackDuration, closeStart, closeDuration } = this.timing;
    return Easing.out(this.ramp(crackStart, crackDuration)) * (1 - Easing.in(this.ramp(closeStart + closeDuration / 2, closeDuration / 2)));
  }

  get width() {
    const { tearStart, tearDuration, closeStart, closeDuration } = this.timing;
    const { hairline, overshoot } = this.settings;
    const open = Easing.outBack(this.ramp(tearStart, tearDuration), overshoot) * (1 - Easing.in(this.ramp(closeStart, closeDuration / 2)));
    return hairline + (1 - hairline) * open;
  }

  createEdges(random) {
    const { points, halfHeight, halfWidth, bend, ragged } = this.settings;
    return Array.from({ length: points }, (_, index) => {
      const share = index / (points - 1);
      const profile = Math.sin(share * Math.PI) ** 0.8;
      return {
        y: (share * 2 - 1) * halfHeight,
        middle: random.range(-bend, bend) * (index % 2 ? 1 : -1),
        left: halfWidth * profile * random.range(ragged, 1),
        right: halfWidth * profile * random.range(ragged, 1),
        phase: random.range(0, TAU),
      };
    });
  }

  createFractures(random) {
    const { count, min, max, jag } = this.settings.fractures;
    return Array.from({ length: count }, (_, index) => {
      const side = index % 2 ? 1 : -1;
      const edge = this.edges[1 + (Math.floor(index / 2) % (this.edges.length - 2))];
      const angle = random.range(-0.9, 0.9);
      const reach = random.range(min, max);
      const start = { x: 0, y: 0 };
      const end = { x: Math.cos(angle) * reach * side, y: Math.sin(angle) * reach };
      return { side, edge, points: LightningBolt.path(start, end, random, jag, 2) };
    });
  }

  createFragments(random) {
    const { count, near, far, min, max } = this.settings.fragments;
    return Array.from({ length: count }, () => ({
      angle: random.range(0, TAU),
      reach: random.range(near, far),
      from: random.range(-0.7, 0.7),
      turn: random.range(-4, 4),
      corners: Array.from({ length: 3 }, (_, corner) => ({ angle: (corner / 3) * TAU + random.range(-0.5, 0.5), size: random.range(min, max) })),
    }));
  }

  createStars(random) {
    const { count, min, max } = this.settings.stars;
    return Array.from({ length: count }, () => ({
      angle: random.range(0, TAU), depth: random.next(), reach: random.range(0.3, 1.2), size: random.range(min, max),
    }));
  }

  createStreaks(random) {
    const { lines, min, max } = this.settings.impact;
    return Array.from({ length: lines }, (_, index) => ({ angle: ((index + random.range(0.1, 0.9)) / lines) * TAU, reach: random.range(min, max) }));
  }

  createBolts(random, bodyRadius) {
    const { bolt, arc, sky, crawl } = this.settings;
    return this.timing.strikes.map(({ at, kind }, index) => {
      const own = random.fork(index);
      const center = { x: this.x, y: this.y };
      if (kind === 'sky') return { at, bolt: new LightningBolt({ x: this.x + own.range(-sky.lean, sky.lean), y: this.y - sky.height }, center, own, { ...bolt, ...sky.bolt }) };
      if (kind === 'crawl') {
        const angle = own.range(0, TAU);
        const point = (turn) => ({ x: this.x + Math.cos(turn) * bodyRadius, y: this.y + Math.sin(turn) * bodyRadius });
        return { at, bolt: new LightningBolt(point(angle), point(angle + crawl.sweep), own, { ...bolt, ...crawl.bolt }) };
      }
      const side = index % 2 ? 1 : -1;
      const edge = this.edges[own.int(2, this.edges.length - 3)];
      const from = { x: this.x + edge.middle + side * edge.right * 0.8, y: this.y + edge.y };
      const angle = own.range(-arc.spread, arc.spread);
      const reach = own.range(arc.min, arc.max);
      return { at, bolt: new LightningBolt(from, { x: from.x + side * Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach }, own, bolt) };
    });
  }

  events(state) {
    const { tearStart, closeStart, closeDuration, tearShake, closeShake, strikeShake, strikes } = this.timing;
    const strike = (kind) => {
      if (kind === 'arc') state.sound('riftZap');
      if (kind !== 'sky') return;
      state.camera.shake(strikeShake);
      state.sound('riftStrike');
    };
    return [
      ...strikes.map(({ at, kind }) => ({ at, action: () => strike(kind) })),
      { at: tearStart, action: () => { state.camera.shake(tearShake); state.sound('riftTear'); } },
      { at: closeStart, action: () => state.sound('riftClose') },
      { at: closeStart + closeDuration, action: () => state.camera.shake(closeShake) },
    ];
  }

  flash() {
    const { opacity, duration } = this.settings.flash;
    return Comfort.flash(Math.max(0, ...this.timing.strikes
      .filter(({ kind, at }) => kind === 'sky' && this.time >= at)
      .map(({ at }) => opacity * (1 - (this.time - at) / duration))));
  }

  trace(ctx) {
    const { length, width } = this;
    const { shimmer } = this.settings;
    const point = (edge, side) => {
      const live = Math.sin(this.time * shimmer.rate + edge.phase + side) * shimmer.distance;
      const reach = side < 0 ? edge.left : edge.right;
      ctx.lineTo((edge.middle + side * reach * width + live) * Math.min(1, length * 1.4), edge.y * length);
    };
    ctx.beginPath();
    this.edges.forEach((edge) => point(edge, -1));
    [...this.edges].reverse().forEach((edge) => point(edge, 1));
    ctx.closePath();
  }

  clip(ctx) {
    ctx.translate(this.x, this.y);
    this.trace(ctx);
    ctx.translate(-this.x, -this.y);
    ctx.clip();
  }

  render(ctx) {
    if (this.length > 0) {
      const { halo, color } = this.settings;
      GlowDisc.render(ctx, this.x, this.y, halo.radius * this.length, color, halo.opacity * Math.min(1, this.width + 0.25));
      ctx.save();
      ctx.translate(this.x, this.y);
      this.renderFractures(ctx);
      ctx.save();
      this.trace(ctx);
      ctx.clip();
      this.renderVoid(ctx);
      ctx.restore();
      this.renderEdge(ctx);
      ctx.restore();
    }
    this.renderScar(ctx);
    this.renderFragments(ctx);
  }

  renderScar(ctx) {
    const { scar } = this.settings;
    const { closeStart, closeDuration } = this.timing;
    const progress = this.ramp(closeStart + closeDuration, scar.duration);
    if (progress <= 0 || progress >= 1) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha *= 1 - progress;
    ctx.strokeStyle = scar.color;
    ctx.lineWidth = scar.width * (1 - progress);
    ctx.beginPath();
    this.edges.forEach((edge) => ctx.lineTo(edge.middle, edge.y * (1 - Easing.out(progress))));
    ctx.stroke();
    ctx.restore();
  }

  renderVoid(ctx) {
    const { halfHeight, voidColors, stars, swirl } = this.settings;
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, halfHeight);
    voidColors.forEach((color, index) => gradient.addColorStop(index / (voidColors.length - 1), color));
    ctx.fillStyle = gradient;
    ctx.fillRect(-halfHeight, -halfHeight, halfHeight * 2, halfHeight * 2);
    ctx.save();
    ctx.strokeStyle = swirl.color;
    ctx.lineWidth = swirl.width;
    for (let index = 0; index < swirl.count; index++) {
      const progress = (this.time * swirl.rate + index / swirl.count) % 1;
      ctx.globalAlpha = Math.sin(progress * Math.PI) * swirl.opacity;
      ctx.beginPath();
      ctx.ellipse(0, 0, halfHeight * progress * 0.7, halfHeight * progress, Math.sin(this.time + index) * 0.3, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = stars.color;
    this.stars.forEach((star) => {
      const depth = (star.depth + this.time * stars.rate) % 1;
      const reach = halfHeight * star.reach * depth;
      ctx.globalAlpha = Math.sin(depth * Math.PI);
      ctx.beginPath();
      ctx.arc(Math.cos(star.angle) * reach, Math.sin(star.angle) * reach, star.size * (0.4 + depth), 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  renderEdge(ctx) {
    ctx.save();
    ctx.lineJoin = 'miter';
    for (const line of this.settings.edge) {
      ctx.strokeStyle = line.color;
      ctx.lineWidth = line.width;
      ctx.shadowColor = this.settings.color;
      ctx.shadowBlur = line.blur;
      this.trace(ctx);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderFractures(ctx) {
    const { color, width, opacity } = this.settings.fractures;
    const { length } = this;
    const open = Math.min(1, this.width);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha *= opacity * open;
    this.fractures.forEach(({ side, edge, points }) => {
      const x = edge.middle + side * (side < 0 ? edge.left : edge.right) * this.width;
      ctx.beginPath();
      points.forEach((point) => ctx.lineTo(x + point.x * open, edge.y * length + point.y * open));
      ctx.stroke();
    });
    ctx.restore();
  }

  renderFragments(ctx) {
    const { duration, fill, edge } = this.settings.fragments;
    const age = this.time - this.timing.tearStart;
    if (age < 0 || age >= duration) return;
    const progress = age / duration;
    const flown = Easing.out(progress);
    ctx.save();
    ctx.globalAlpha *= 1 - progress;
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    this.fragments.forEach((fragment) => {
      ctx.save();
      ctx.translate(this.x + Math.cos(fragment.angle) * fragment.reach * flown, this.y + fragment.from * this.settings.halfHeight + Math.sin(fragment.angle) * fragment.reach * flown);
      ctx.rotate(fragment.turn * flown);
      ctx.beginPath();
      fragment.corners.forEach(({ angle, size }) => ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  renderImpact(ctx, age) {
    const { lead, gather, duration, streak, width, flare, opacity, color, glow } = this.settings.impact;
    if (age < -lead || age >= duration) return;
    const progress = age < 0 ? 1 + age / lead : age / duration;
    const light = age < 0 ? progress * 0.5 : (1 - progress) ** 2;
    GlowDisc.render(ctx, this.x, this.y, age < 0 ? gather * (1 - progress * 0.6) : flare, glow, Comfort.flash(opacity) * light);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.globalAlpha *= age < 0 ? progress : 1 - progress * progress;
    ctx.lineWidth = width * (age < 0 ? progress * 0.5 : 1 - progress);
    this.streaks.forEach(({ angle, reach }) => {
      const head = age < 0 ? gather * (1 - Easing.in(progress)) : reach * Easing.out(progress);
      const tail = age < 0 ? head + gather * streak * (1 - progress) : head * (1 - streak * (1 - progress));
      ctx.beginPath();
      ctx.moveTo(this.x + Math.cos(angle) * tail, this.y + Math.sin(angle) * tail);
      ctx.lineTo(this.x + Math.cos(angle) * head, this.y + Math.sin(angle) * head);
      ctx.stroke();
    });
    ctx.restore();
  }

  renderBolts(ctx) {
    this.timing.strikes.filter(({ kind }) => kind === 'sky').forEach(({ at }) => this.renderImpact(ctx, this.time - at));
    this.bolts.forEach(({ at, bolt }) => bolt.render(ctx, this.time - at));
  }
}
