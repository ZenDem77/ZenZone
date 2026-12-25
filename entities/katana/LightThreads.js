import { LIGHT_THREADS } from '../../data/katana/slashes.js';

const STEP = 1 / 120;

export class LightThreads {
  constructor() {
    this.chains = [];
    this.last = null;
  }

  reset() {
    this.chains = [];
    this.last = null;
  }

  static rest(index, order, count, angle, time) {
    const { fan, gap, wave } = LIGHT_THREADS;
    const turn = angle + (order - (count - 1) / 2) * fan * (count > 1 ? 1 : 0);
    const sway = Math.sin(time * wave.rate + order * 1.7 - index * 0.8) * index * wave.size;
    return { x: Math.cos(turn) * gap * index - Math.sin(turn) * sway, y: Math.sin(turn) * gap * index + Math.cos(turn) * sway };
  }

  grow(count, anchor, angle, time) {
    const { points } = LIGHT_THREADS;
    this.chains.length = Math.min(this.chains.length, count);
    while (this.chains.length < count) {
      const order = this.chains.length;
      this.chains.push(Array.from({ length: points }, (_, index) => {
        const { x, y } = LightThreads.rest(index * 0.2, order, count, angle, time);
        return { x: anchor.x + x, y: anchor.y + y, px: anchor.x + x, py: anchor.y + y };
      }));
    }
  }

  update(dt, count, anchor, angle, time) {
    const { tear } = LIGHT_THREADS;
    if (this.last && Math.hypot(anchor.x - this.last.x, anchor.y - this.last.y) > tear) this.chains = [];
    this.grow(count, anchor, angle, time);
    this.last = { ...anchor };
    if (dt <= 0 || count === 0) return;
    const steps = Math.max(1, Math.min(6, Math.round(dt / STEP)));
    for (let step = 0; step < steps; step++) this.chains.forEach((chain, order) => this.simulate(chain, order, anchor, angle, time, Math.min(dt / steps, STEP * 2)));
  }

  simulate(chain, order, anchor, angle, time, h) {
    const { drag, stiff, gap } = LIGHT_THREADS;
    const keep = Math.exp(-drag * h);
    for (let index = 1; index < chain.length; index++) {
      const point = chain[index];
      const rest = LightThreads.rest(index, order, this.chains.length, angle, time);
      const vx = (point.x - point.px) * keep;
      const vy = (point.y - point.py) * keep;
      point.px = point.x;
      point.py = point.y;
      point.x += vx + (anchor.x + rest.x - point.x) * stiff * h * h;
      point.y += vy + (anchor.y + rest.y - point.y) * stiff * h * h;
    }
    Object.assign(chain[0], { x: anchor.x, y: anchor.y });
    for (let index = 1; index < chain.length; index++) {
      const a = chain[index - 1];
      const b = chain[index];
      const distance = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const off = Math.max(0, distance - gap) / distance;
      b.x -= (b.x - a.x) * off;
      b.y -= (b.y - a.y) * off;
    }
  }

  static trace(ctx, points) {
    ctx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length - 1; index++) ctx.quadraticCurveTo(points[index].x, points[index].y, (points[index].x + points[index + 1].x) / 2, (points[index].y + points[index + 1].y) / 2);
    ctx.lineTo(points.at(-1).x, points.at(-1).y);
  }

  static stroke(ctx, chains, opacity = 1) {
    const { layers } = LIGHT_THREADS;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const { color, width, opacity: share } of layers) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = share * opacity;
      ctx.beginPath();
      chains.forEach((chain) => LightThreads.trace(ctx, chain));
      ctx.stroke();
    }
    ctx.restore();
  }

  render(ctx) {
    if (this.chains.length === 0) return;
    LightThreads.stroke(ctx, this.chains);
    const { tip } = LIGHT_THREADS;
    ctx.save();
    ctx.fillStyle = tip.color;
    ctx.beginPath();
    this.chains.forEach((chain) => {
      const { x, y } = chain.at(-1);
      ctx.moveTo(x + tip.radius, y);
      ctx.arc(x, y, tip.radius, 0, Math.PI * 2);
    });
    ctx.fill();
    ctx.restore();
  }
}
