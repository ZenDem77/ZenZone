import { SeededRandom } from '../../render/SeededRandom.js';

const STEP = 1 / 120;
const MAX_STEPS = 6;
const TEAR = 260;

export class ClothStrip {
  constructor(settings) {
    this.settings = settings;
    this.points = null;
    const random = new SeededRandom(settings.seed ?? 1);
    this.phase = random.range(0, 6);
    this.notches = Array.from({ length: 7 }, (_, index) => (index % 2 === 0 ? 0 : random.range(0.35, 1)));
  }

  still(dx = 0, dy = 0) {
    const copy = Object.assign(Object.create(ClothStrip.prototype), this);
    copy.points = this.points?.map((point) => ({ ...point, x: point.x + dx, y: point.y + dy })) ?? null;
    return copy;
  }

  get gap() {
    return this.settings.length / this.settings.segments;
  }

  reset() {
    this.points = null;
  }

  rest(anchor, angle, index, time) {
    const { gap } = this;
    const { hang = 0, sway = 1 } = this.settings;
    const bend = angle + hang * (index / this.settings.segments);
    const wave = Math.sin(time * 2.1 + this.phase - index * 0.62) * index * 0.34 * sway;
    return { x: anchor.x + Math.cos(bend) * gap * index - Math.sin(bend) * wave, y: anchor.y + Math.sin(bend) * gap * index + Math.cos(bend) * wave };
  }

  place(anchor, angle, time) {
    this.points = Array.from({ length: this.settings.segments + 1 }, (_, index) => {
      const { x, y } = this.rest(anchor, angle, index, time);
      return { x, y, px: x, py: y };
    });
    this.last = { ...anchor };
  }

  update(dt, anchor, angle, body, time, wind = { x: 0, y: 0 }) {
    if (dt <= 0 && this.points) return;
    if (!this.points || Math.hypot(anchor.x - this.last.x, anchor.y - this.last.y) > TEAR) {
      this.place(anchor, angle, time);
      return;
    }
    const steps = Math.min(MAX_STEPS, Math.max(1, Math.round(dt / STEP)));
    const h = Math.min(dt, MAX_STEPS * STEP) / steps;
    const from = this.last;
    const speed = Math.hypot(anchor.x - from.x, anchor.y - from.y) / Math.max(dt, STEP);
    for (let step = 1; step <= steps; step++) {
      const share = step / steps;
      this.simulate(h, { x: from.x + (anchor.x - from.x) * share, y: from.y + (anchor.y - from.y) * share }, angle, body, time + h * step, wind, speed);
    }
    this.last = { ...anchor };
  }

  simulate(h, anchor, angle, body, time, wind, speed) {
    const { drag = 6, stiff = 46, flutter = 1 } = this.settings;
    const keep = Math.exp(-drag * h);
    const { points } = this;
    const ripple = Math.min(1, speed / 260) * flutter * 900;
    for (let index = 1; index < points.length; index++) {
      const point = points[index];
      const share = index / (points.length - 1);
      const rest = this.rest(anchor, angle, index, time);
      const pull = stiff * (1.25 - share * 0.75);
      const beat = Math.sin(time * 21 + this.phase - index * 1.05) * ripple * share;
      const ax = (rest.x - point.x) * pull + wind.x * share - Math.sin(angle) * beat;
      const ay = (rest.y - point.y) * pull + wind.y * share + Math.cos(angle) * beat;
      const vx = (point.x - point.px) * keep;
      const vy = (point.y - point.py) * keep;
      point.px = point.x;
      point.py = point.y;
      point.x += vx + ax * h * h;
      point.y += vy + ay * h * h;
    }
    points[0].x = anchor.x;
    points[0].y = anchor.y;
    for (let round = 0; round < 3; round++) this.hold(body);
  }

  hold(body) {
    const { points, gap } = this;
    for (let index = 1; index < points.length; index++) {
      const a = points[index - 1];
      const b = points[index];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy) || 1;
      const off = (distance - gap) / distance;
      const share = index === 1 ? 1 : 0.68;
      b.x -= dx * off * share;
      b.y -= dy * off * share;
      if (index > 1) {
        a.x += dx * off * (1 - share);
        a.y += dy * off * (1 - share);
      }
      if (index < 3 || !body) continue;
      const away = Math.hypot(b.x - body.x, b.y - body.y) || 1;
      const least = body.radius * 0.86;
      if (away >= least) continue;
      b.x = body.x + ((b.x - body.x) / away) * least;
      b.y = body.y + ((b.y - body.y) / away) * least;
    }
  }

  widthAt(share) {
    const { width, belly = 0 } = this.settings;
    return width[0] + (width[1] - width[0]) * share + Math.sin(share * Math.PI) * belly;
  }

  outline() {
    const { points } = this;
    const count = points.length - 1;
    const left = [];
    const right = [];
    points.forEach((point, index) => {
      const before = points[Math.max(0, index - 1)];
      const after = points[Math.min(count, index + 1)];
      const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
      const nx = -(after.y - before.y) / length;
      const ny = (after.x - before.x) / length;
      const half = this.widthAt(index / count) / 2;
      left.push({ x: point.x + nx * half, y: point.y + ny * half });
      right.push({ x: point.x - nx * half, y: point.y - ny * half });
    });
    return { left, right };
  }

  static curve(ctx, points) {
    for (let index = 0; index < points.length - 1; index++) {
      const a = points[index];
      const b = points[index + 1];
      ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    ctx.lineTo(points.at(-1).x, points.at(-1).y);
  }

  traceEnd(ctx, from, to) {
    const { end = 'cut' } = this.settings;
    const { points } = this;
    const tip = points.at(-1);
    const before = points.at(-2);
    const length = Math.hypot(tip.x - before.x, tip.y - before.y) || 1;
    const dx = (tip.x - before.x) / length;
    const dy = (tip.y - before.y) / length;
    const size = this.widthAt(1);
    if (end === 'round') {
      ctx.quadraticCurveTo(tip.x + dx * size * 1.5, tip.y + dy * size * 1.5, to.x, to.y);
      return;
    }
    if (end === 'swallow') {
      ctx.lineTo(from.x + dx * size * 0.8, from.y + dy * size * 0.8);
      ctx.lineTo(tip.x - dx * size * 0.35, tip.y - dy * size * 0.35);
      ctx.lineTo(to.x + dx * size * 0.8, to.y + dy * size * 0.8);
      ctx.lineTo(to.x, to.y);
      return;
    }
    const deep = end === 'torn' ? 0.85 : 0.18;
    this.notches.forEach((notch, index) => {
      const share = (index + 1) / (this.notches.length + 1);
      const reach = size * deep * (0.55 - notch * 0.9);
      ctx.lineTo(from.x + (to.x - from.x) * share + dx * reach, from.y + (to.y - from.y) * share + dy * reach);
    });
    ctx.lineTo(to.x, to.y);
  }

  trace(ctx) {
    const { left, right } = this.outline();
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    ClothStrip.curve(ctx, left);
    this.traceEnd(ctx, left.at(-1), right.at(-1));
    ClothStrip.curve(ctx, right.toReversed());
    ctx.closePath();
    return { left, right };
  }

  render(ctx, { flash = null } = {}) {
    if (!this.points) return;
    const { color, shade, light, ink, line = 2.2 } = this.settings;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const { left, right } = this.trace(ctx);
    ctx.strokeStyle = ink;
    ctx.lineWidth = line * 2;
    ctx.stroke();
    ctx.fillStyle = flash ?? color;
    ctx.fill();
    if (!flash) this.renderFolds(ctx, left, right, shade, light);
    ctx.restore();
  }

  renderFolds(ctx, left, right, shade, light) {
    const between = (share) => left.map((point, index) => ({ x: point.x + (right[index].x - point.x) * share, y: point.y + (right[index].y - point.y) * share }));
    ctx.fillStyle = shade;
    ctx.beginPath();
    const fold = left.map((point, index) => {
      const share = 0.56 + 0.3 * Math.sin(index * 0.9 + this.phase);
      return { x: point.x + (right[index].x - point.x) * share, y: point.y + (right[index].y - point.y) * share };
    });
    ctx.moveTo(fold[0].x, fold[0].y);
    ClothStrip.curve(ctx, fold);
    ctx.lineTo(right.at(-1).x, right.at(-1).y);
    ClothStrip.curve(ctx, right.toReversed());
    ctx.closePath();
    ctx.fill();
    if (!light) return;
    const shine = between(0.24).slice(0, -1);
    ctx.strokeStyle = light;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(shine[0].x, shine[0].y);
    ClothStrip.curve(ctx, shine);
    ctx.stroke();
  }
}
