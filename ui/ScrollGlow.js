import { MOON } from '../data/katana/moon.js';
import { SCROLL_COLORS, SCROLL_GLOW } from '../data/katana/scroll.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { MoonShape } from '../render/MoonShape.js';

const TAU = Math.PI * 2;

export class ScrollGlow {
  constructor() {
    this.time = 0;
    this.shown = 0;
    this.openedAt = -Infinity;
    this.markedAt = -Infinity;
  }

  open() {
    this.openedAt = this.time;
  }

  mark() {
    this.markedAt = this.time;
  }

  update(realDt, unread) {
    this.time += realDt;
    this.shown += ((unread ? 1 : 0) - this.shown) * (1 - Math.exp(-5 * realDt));
  }

  render(ctx, { x, y, width, height }) {
    const { halo, ring, mark } = SCROLL_GLOW;
    const center = { x: x + width / 2, y: y + height / 2 };
    if (this.shown > 0.01) {
      const wave = 0.5 + 0.5 * Math.sin(this.time * halo.rate * TAU);
      GlowDisc.render(ctx, center.x, center.y, halo.radius * (0.9 + 0.1 * wave), SCROLL_COLORS.glow, halo.opacity * this.shown * (0.5 + 0.5 * wave));
      this.renderDot(ctx, { x: x + SCROLL_GLOW.dot.inset, y: y + SCROLL_GLOW.dot.inset });
    }
    const opened = (this.time - this.openedAt) / ring.duration;
    if (opened >= 0 && opened < 1) this.renderRing(ctx, center, width / 2, opened);
    const marked = (this.time - this.markedAt) / mark.duration;
    if (marked >= 0 && marked < 1) this.renderMark(ctx, { x: center.x, y: y + height }, marked);
  }

  renderDot(ctx, { x, y }) {
    ctx.save();
    ctx.globalAlpha *= this.shown;
    ctx.translate(x, y);
    MoonShape.render(ctx, SCROLL_GLOW.dot.radius, 0.3, { colors: MOON.colors, tilt: -0.5, line: 1.1, back: 1 });
    ctx.restore();
  }

  renderRing(ctx, { x, y }, radius, share) {
    const { grow, line } = SCROLL_GLOW.ring;
    ctx.save();
    ctx.globalAlpha *= (1 - share) ** 1.4;
    ctx.strokeStyle = MOON.colors.light;
    ctx.lineWidth = line * (1 - share) + 0.4;
    ctx.beginPath();
    ctx.arc(x, y, radius + 3 + grow * (1 - (1 - share) ** 3), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  renderMark(ctx, { x, y }, share) {
    const { size, lift, lit, tilt } = SCROLL_GLOW.mark;
    const settle = 1 - (1 - Math.min(1, share * 3)) ** 3;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, share * 8, (1 - share) * 2.5);
    ctx.translate(x, y + 6 + lift * settle * 0.7);
    MoonShape.render(ctx, size * (0.6 + 0.4 * settle), lit, { colors: MOON.colors, tilt, line: 1.3, back: 0.9 });
    ctx.restore();
  }
}
