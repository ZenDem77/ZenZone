import { DAGGER_BODY } from '../../data/dagger/figure.js';
import { ChainLine } from './ChainLine.js';

const STEP = 1 / 120;
const MAX_STEPS = 6;
const ROUNDS = 4;

export class HandChain {
  constructor(colors) {
    this.colors = colors;
    this.points = null;
  }

  still(dx = 0, dy = 0) {
    const copy = Object.assign(Object.create(HandChain.prototype), this);
    copy.points = this.points?.map((point) => ({ ...point, x: point.x + dx, y: point.y + dy })) ?? null;
    return copy;
  }

  reset() {
    this.points = null;
  }

  rest(from, bulge, to) {
    const { nodes } = DAGGER_BODY.chain;
    const curve = ChainLine.curve(from, bulge, to);
    return Array.from({ length: nodes + 1 }, (_, index) => curve(index / nodes));
  }

  update(dt, from, bulge, to) {
    const { tear } = DAGGER_BODY.chain;
    const goal = this.rest(from, bulge, to);
    if (!this.points || Math.hypot(from.x - this.points[0].x, from.y - this.points[0].y) > tear) {
      this.points = goal.map(({ x, y }) => ({ x, y, px: x, py: y }));
      return;
    }
    if (dt <= 0) return;
    const steps = Math.min(MAX_STEPS, Math.max(1, Math.round(dt / STEP)));
    const h = Math.min(dt, MAX_STEPS * STEP) / steps;
    const start = [{ ...this.points[0] }, { ...this.points.at(-1) }];
    for (let step = 1; step <= steps; step++) {
      const share = step / steps;
      const ends = [from, to].map((end, index) => ({ x: start[index].x + (end.x - start[index].x) * share, y: start[index].y + (end.y - start[index].y) * share }));
      this.simulate(h, goal, ends);
    }
  }

  simulate(h, goal, [first, last]) {
    const { stiff, drag, length, nodes, room } = DAGGER_BODY.chain;
    const { points } = this;
    const keep = Math.exp(-drag * h);
    for (let index = 1; index < nodes; index++) {
      const point = points[index];
      const vx = (point.x - point.px) * keep;
      const vy = (point.y - point.py) * keep;
      point.px = point.x;
      point.py = point.y;
      point.x += vx + (goal[index].x - point.x) * stiff * h * h;
      point.y += vy + (goal[index].y - point.y) * stiff * h * h;
    }
    Object.assign(points[0], first);
    Object.assign(points[nodes], last);
    const gap = Math.max(length, Math.hypot(last.x - first.x, last.y - first.y) * room) / nodes;
    for (let round = 0; round < ROUNDS; round++) this.hold(gap);
  }

  hold(gap) {
    const { points } = this;
    const last = points.length - 1;
    for (let index = 0; index < last; index++) {
      const a = points[index];
      const b = points[index + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= gap) continue;
      const off = (distance - gap) / distance;
      const pull = index === 0 ? 0 : index + 1 === last ? 1 : 0.5;
      a.x += dx * off * pull;
      a.y += dy * off * pull;
      b.x -= dx * off * (1 - pull);
      b.y -= dy * off * (1 - pull);
    }
  }

  pointAt(share) {
    const { points } = this;
    const at = Math.min(1, Math.max(0, share)) * (points.length - 1);
    const index = Math.min(points.length - 2, Math.floor(at));
    const t = at - index;
    const [a, b] = [points[index], points[index + 1]];
    const before = points[index - 1] ?? a;
    const after = points[index + 2] ?? b;
    const mix = (key) => 0.5 * (2 * a[key] + (b[key] - before[key]) * t + (2 * before[key] - 5 * a[key] + 4 * b[key] - after[key]) * t * t + (3 * a[key] - before[key] - 3 * b[key] + after[key]) * t ** 3);
    return { x: mix('x'), y: mix('y') };
  }

  get reach() {
    return this.points.slice(1).reduce((sum, { x, y }, index) => sum + Math.hypot(x - this.points[index].x, y - this.points[index].y), 0);
  }

  render(ctx, { flash = null } = {}) {
    if (!this.points) return;
    const { spacing, size } = DAGGER_BODY.chain;
    const colors = flash ? { ...this.colors, color: flash } : this.colors;
    ChainLine.along(ctx, (share) => this.pointAt(share), Math.max(6, Math.round(this.reach / spacing)), size, colors);
  }
}
