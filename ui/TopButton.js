import { CONFIG } from '../data/config.js';
import { Button } from './Button.js';
import { GlyphRenderer } from './GlyphRenderer.js';

export class TopButton extends Button {
  constructor(glyph) {
    const { size } = CONFIG.hud.topButtons;
    super({ x: 0, y: 0, width: size, height: size, label: '', quiet: true, sound: null });
    this.glyph = glyph;
    this.time = 0;
  }

  get settings() {
    return CONFIG.hud.topButtons;
  }

  update(realDt) {
    this.time += realDt;
  }

  render(ctx, mouse, news = false) {
    super.render(ctx, mouse);
    ctx.save();
    ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
    GlyphRenderer.draw(ctx, this.glyph, this.width * this.settings.glyphScale, { color: CONFIG.theme.textInverse, lineWidth: this.settings.glyphLineWidth });
    ctx.restore();
    if (news) this.renderPulse(ctx);
  }

  renderPulse(ctx) {
    const { radius, color, rate, growth, offset, haloOpacity, outlineWidth } = this.settings.pulse;
    const wave = (Math.sin(this.time * rate * Math.PI * 2) + 1) / 2;
    const cx = this.x + this.width - offset;
    const cy = this.y + offset;
    ctx.save();
    ctx.globalAlpha = haloOpacity * (1 - wave);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1 + growth * 2 * wave), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1 + growth * wave * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CONFIG.theme.textInverse;
    ctx.lineWidth = outlineWidth;
    ctx.stroke();
    ctx.restore();
  }
}
