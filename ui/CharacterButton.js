import { CONFIG } from '../data/config.js';
import { Button } from './Button.js';
import { GlyphRenderer } from './GlyphRenderer.js';

const BOOK_GLYPH = [
  { type: 'line', points: [[-0.62, -0.82], [0.62, -0.82], [0.62, 0.72], [-0.62, 0.72], [-0.62, -0.82]] },
  { type: 'line', points: [[-0.4, -0.82], [-0.4, 0.72]] },
  { type: 'line', points: [[-0.1, -0.38], [0.38, -0.38]] },
  { type: 'line', points: [[-0.1, -0.12], [0.38, -0.12]] },
  { type: 'fill', points: [[0.12, 0.72], [0.34, 0.72], [0.34, 1.0], [0.23, 0.88], [0.12, 1.0]] },
];

export class CharacterButton extends Button {
  constructor({ x, y, size }) {
    super({ x, y, width: size, height: size, label: '', quiet: true, sound: null });
    this.time = 0;
  }

  get settings() {
    return CONFIG.hud.characterButton;
  }

  update(realDt) {
    this.time += realDt;
  }

  render(ctx, mouse, levelUpAvailable) {
    super.render(ctx, mouse);
    ctx.save();
    ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
    GlyphRenderer.draw(ctx, BOOK_GLYPH, this.width * this.settings.glyphScale, { color: CONFIG.theme.textInverse, lineWidth: this.settings.glyphLineWidth });
    ctx.restore();
    if (levelUpAvailable) this.renderPulse(ctx);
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
