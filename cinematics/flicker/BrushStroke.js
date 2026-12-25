import { Easing } from '../Easing.js';

const TAU = Math.PI * 2;
const STEPS = 26;

export class BrushStroke {
  constructor({ x, y, way, half, bow, at }, settings, random) {
    const { width, bristles, streaks, dry, stars, drops, drop, throw: thrown } = settings;
    Object.assign(this, { x, y, way, half, bow, at, settings });
    this.width = width * random.range(0.86, 1.16);
    this.bristles = Array.from({ length: bristles }, (_, index) => {
      const across = ((index + random.range(0.15, 0.85)) / bristles) * 2 - 1;
      return { across, thick: random.range(0.5, 1.5) / bristles, from: random.range(0, 0.07) + Math.abs(across) * 0.05, to: 1 - random.next() ** 2 * 0.3, gaps: Array.from({ length: random.next() < 0.6 ? 2 : 1 }, () => ({ at: random.range(dry, 0.98), size: random.range(0.02, 0.1) })) };
    });
    this.streaks = Array.from({ length: streaks }, () => ({ across: random.range(-0.72, 0.72), from: random.range(0.08, 0.4), long: random.range(0.12, 0.42), thick: random.range(0.018, 0.05) }));
    this.beat = random.range(0, TAU);
    this.body = dry + random.range(-0.05, 0.05);
    this.stars = Array.from({ length: stars }, () => ({ t: random.range(0.08, 0.86), across: random.range(-0.6, 0.6), size: random.range(0.6, 1.7) }));
    this.drops = Array.from({ length: drops }, () => ({ t: random.range(0.35, 1.02), side: random.range(-1, 1), away: random.range(...thrown), size: random.range(...drop) * random.next() ** 0.8, long: random.range(1.2, 3.6) }));
  }

  get ends() {
    return [-1, 1].map((side) => ({ x: this.x + Math.cos(this.way) * this.half * side, y: this.y + Math.sin(this.way) * this.half * side }));
  }

  spot(t, across = 0) {
    const along = (t * 2 - 1) * this.half;
    const aside = Math.sin(Math.PI * t) * this.half * this.bow + across * this.press(t) * this.width * 0.5;
    return { x: this.x + Math.cos(this.way) * along - Math.sin(this.way) * aside, y: this.y + Math.sin(this.way) * along + Math.cos(this.way) * aside };
  }

  press(t) {
    const rough = 1 + 0.07 * Math.sin(t * 34 + this.beat) + 0.045 * Math.sin(t * 87 + this.beat * 3);
    const swell = Easing.clamp01(t / 0.3) ** 0.72 * (1 - 0.7 * Easing.clamp01((t - 0.3) / 0.7) ** 1.2);
    return (0.02 + 0.98 * swell) * rough;
  }

  ribbon(ctx, from, to, low, high) {
    if (to - from < 0.004) return;
    const steps = Math.max(2, Math.ceil(STEPS * (to - from)));
    for (let step = 0; step <= steps; step++) {
      const { x, y } = this.spot(from + ((to - from) * step) / steps, low);
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let step = steps; step >= 0; step--) {
      const { x, y } = this.spot(from + ((to - from) * step) / steps, high);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  head(time) {
    return Easing.out(Easing.clamp01((time - this.at) / this.settings.draw));
  }

  render(ctx, time, colors) {
    const head = this.head(time);
    if (head <= 0) return;
    const base = ctx.globalAlpha;
    ctx.save();
    ctx.globalAlpha = base * 0.2;
    ctx.fillStyle = colors.rim;
    ctx.beginPath();
    this.ribbon(ctx, 0, head, -1.7, 1.7);
    ctx.fill();
    ctx.globalAlpha = base;
    this.paint(ctx, head, colors.rim, 0.1);
    this.paint(ctx, head, colors.stroke, 0);
    ctx.fillStyle = colors.rim;
    ctx.beginPath();
    this.streaks.forEach(({ across, from, long, thick }) => this.ribbon(ctx, from, Math.min(head, from + long), across - thick, across + thick));
    ctx.fill();
    this.renderDrops(ctx, head, Easing.clamp01((time - this.at) / (this.settings.draw * 2.6)), colors);
    ctx.fillStyle = colors.star;
    this.stars.forEach(({ t, across, size }) => {
      if (t > head) return;
      const { x, y } = this.spot(t, across);
      ctx.globalAlpha = base * (0.55 + 0.45 * Math.sin(time * 21 + t * 60));
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  paint(ctx, head, color, grow) {
    ctx.fillStyle = color;
    ctx.beginPath();
    this.ribbon(ctx, 0, Math.min(head, this.body), -0.86 - grow, 0.86 + grow);
    this.bristles.forEach(({ across, thick, from, to, gaps }) => {
      let start = from;
      [...gaps].sort((a, b) => a.at - b.at).concat({ at: to, size: 0 }).forEach(({ at, size }) => {
        this.ribbon(ctx, start, Math.min(head, at, to), across - thick - grow, across + thick + grow);
        start = Math.max(start, at + size);
      });
    });
    ctx.fill();
  }

  renderDrops(ctx, head, flown, { stroke }) {
    ctx.fillStyle = stroke;
    ctx.beginPath();
    this.drops.forEach(({ t, side, away, size, long }) => {
      if (t > head) return;
      const from = this.spot(Math.min(1, t), side);
      const gone = away * Easing.out(flown);
      const turn = this.way + side * 0.5;
      const x = from.x + Math.cos(turn) * gone;
      const y = from.y + Math.sin(turn) * gone;
      const stretch = size * (1 + (long - 1) * (1 - flown * 0.6));
      ctx.moveTo(x + Math.cos(turn) * stretch, y + Math.sin(turn) * stretch);
      ctx.ellipse(x, y, stretch, size * 0.62, turn, 0, TAU);
    });
    ctx.fill();
  }
}
