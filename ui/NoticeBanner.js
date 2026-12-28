import { CONFIG } from '../data/config.js';
import { Enlarged } from './Enlarged.js';

const NOWHERE = { x: -1, y: -1 };

export class NoticeBanner {
  constructor(settings) {
    this.settings = settings;
    this.text = null;
    this.age = 0;
    this.later = [];
    this.waits = false;
  }

  queue(texts) {
    const [first, ...later] = texts;
    this.waits = false;
    this.show(first);
    this.later = later;
    this.waits = true;
  }

  show(text) {
    if (this.waits) {
      this.later.push(text);
      return;
    }
    this.text = text;
    this.age = 0;
  }

  clear() {
    this.waits = false;
    this.later = [];
    this.text = null;
  }

  update(realDt) {
    if (!this.text) return;
    this.age += realDt;
    if (this.age < this.settings.duration) return;
    this.text = this.later.shift() ?? null;
    this.waits = this.waits && this.text !== null;
    this.age = 0;
  }

  opacity() {
    const { duration, fade } = this.settings;
    return Math.min(1, this.age / fade, (duration - this.age) / fade);
  }

  lines(ctx) {
    const { maxWidth, padding } = this.settings;
    const lines = [];
    let line = '';
    for (const word of this.text.split(' ')) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > maxWidth - padding * 2) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  render(ctx) {
    if (this.text) Enlarged.of('notice', { y: 0 }).render(ctx, NOWHERE, () => this.renderBox(ctx));
  }

  renderBox(ctx) {
    const { y, maxWidth, padding, cornerRadius, fontSize, lineHeight, background, backgroundOpacity, outline } = this.settings;
    ctx.save();
    ctx.font = `bold ${fontSize}px ${CONFIG.theme.font}`;
    const lines = this.lines(ctx);
    const height = padding * 2 + lines.length * lineHeight;
    const x = (CONFIG.canvas.width - maxWidth) / 2;
    const alpha = Math.max(0, this.opacity());
    ctx.globalAlpha = alpha * backgroundOpacity;
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(x, y, maxWidth, height, cornerRadius);
    ctx.fill();
    ctx.globalAlpha = alpha * outline.opacity;
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = CONFIG.theme.textInverse;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((text, index) => ctx.fillText(text, CONFIG.canvas.width / 2, y + padding + lineHeight * (index + 0.5)));
    ctx.restore();
  }
}
