import { RectIndex } from './RectIndex.js';

export class River {
  constructor({ points, width }, settings, shoreWidth) {
    this.settings = settings;
    this.shoreWidth = shoreWidth;
    this.flows = true;
    this.x = Infinity;
    this.y = Infinity;
    this.extent = 0;
    this.crossings = [];
    this.samples = this.sample(points, width / 2);
    this.length = this.samples[this.samples.length - 1].s;
    this.index = new RectIndex(this.segments(), settings.indexCell, settings.indexPad);
  }

  sample(points, half) {
    const { step, wobble } = this.settings;
    const samples = [];
    const at = (index) => points[Math.min(points.length - 1, Math.max(0, index))];
    for (let i = 0; i < points.length - 1; i++) {
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const count = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let n = 0; n < count + (i === points.length - 2 ? 1 : 0); n++) {
        const t = n / count;
        const blend = (axis) => 0.5 * (2 * p1[axis] + (p2[axis] - p0[axis]) * t + (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t + (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t ** 3);
        samples.push({ x: blend(0), y: blend(1) });
      }
    }
    let s = 0;
    samples.forEach((sample, index) => {
      const before = samples[Math.max(0, index - 1)];
      const after = samples[Math.min(samples.length - 1, index + 1)];
      s += Math.hypot(sample.x - before.x, sample.y - before.y);
      const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
      sample.dx = (after.x - before.x) / length;
      sample.dy = (after.y - before.y) / length;
      sample.s = s;
    });
    samples.forEach((sample) => {
      sample.half = half * (1 + wobble.amount * (Math.sin(sample.s / wobble.length) + Math.sin(sample.s / (wobble.length * 0.37)) * 0.5));
    });
    return samples;
  }

  segments() {
    return this.samples.slice(1).map((to, index) => {
      const from = this.samples[index];
      const half = Math.max(from.half, to.half);
      const x = Math.min(from.x, to.x) - half;
      const y = Math.min(from.y, to.y) - half;
      return { from, to, x, y, width: Math.max(from.x, to.x) + half - x, height: Math.max(from.y, to.y) + half - y };
    });
  }

  bankDistance(point) {
    let best = Infinity;
    for (const { from, to } of this.index.near(point)) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const t = Math.min(1, Math.max(0, ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
      const distance = Math.hypot(point.x - from.x - dx * t, point.y - from.y - dy * t);
      best = Math.min(best, distance - from.half - (to.half - from.half) * t);
    }
    return best;
  }

  contains(point, margin = 0) {
    if (this.bankDistance(point) >= margin) return false;
    return margin > 0 || !this.crossingAt(point);
  }

  crossingAt(point) {
    return this.crossings.find((crossing) => {
      const dx = point.x - crossing.x;
      const dy = point.y - crossing.y;
      const along = dx * Math.cos(crossing.angle) + dy * Math.sin(crossing.angle);
      const across = dy * Math.cos(crossing.angle) - dx * Math.sin(crossing.angle);
      return Math.abs(along) <= crossing.width / 2 && Math.abs(across) <= crossing.length / 2;
    }) ?? null;
  }

  addCrossing({ type, x, y }) {
    const { crossing } = this.settings;
    const at = this.nearest({ x, y });
    this.crossings.push({ type, x: at.x, y: at.y, angle: Math.atan2(at.dy, at.dx), length: (at.half + crossing.overhang) * 2, width: crossing.width });
  }

  nearest(point) {
    let best = this.samples[0];
    let bestDistance = Infinity;
    for (const sample of this.samples) {
      const distance = Math.hypot(sample.x - point.x, sample.y - point.y);
      if (distance >= bestDistance) continue;
      best = sample;
      bestDistance = distance;
    }
    return best;
  }

  at(distance) {
    const index = Math.min(this.samples.length - 1, Math.max(1, Math.ceil((distance / this.length) * (this.samples.length - 1))));
    return this.samples[index];
  }

  trace(ctx, offset) {
    ctx.beginPath();
    const bank = (sample, side, index) => {
      const reach = Math.max(0, sample.half + offset);
      const x = sample.x - sample.dy * reach * side;
      const y = sample.y + sample.dx * reach * side;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    };
    this.samples.forEach((sample, index) => bank(sample, 1, index));
    for (let index = this.samples.length - 1; index >= 0; index--) bank(this.samples[index], -1, 1);
    ctx.closePath();
  }
}
