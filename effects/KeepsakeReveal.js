import { KEEPSAKES, KEEPSAKE_VIEW } from '../data/keepsakes.js';
import { KeepsakeRenderer } from '../render/KeepsakeRenderer.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { GlowDisc } from './GlowDisc.js';

export class KeepsakeReveal {
  constructor(id, { x, y }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.age = 0;
  }

  get finished() {
    return this.age >= KEEPSAKE_VIEW.shown.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx, simple) {
    const { duration, rise, above, radius, fade, glow, nameDrop, size, small } = KEEPSAKE_VIEW.shown;
    const { name, from, colors } = KEEPSAKES[this.id];
    const shown = Math.max(0, Math.min(1, this.age / fade, (duration - this.age) / fade));
    const lift = above + rise * (1 - (1 - Math.min(1, this.age / 1.2)) ** 3);
    const y = this.y - lift + Math.sin(this.age * 2.4) * 3;
    ctx.save();
    ctx.globalAlpha = shown;
    GlowDisc.render(ctx, this.x, y, glow, colors.light, 0.7);
    KeepsakeRenderer.icon(ctx, this.id, this.x, y, radius);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, TutorialText.pick(name, simple), this.x, y + nameDrop, size);
    OutlinedText.render(ctx, TutorialText.pick(from, simple), this.x, y + nameDrop + size, small);
    ctx.restore();
  }
}
