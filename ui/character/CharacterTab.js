import { CONFIG } from '../../data/config.js';
import { Button } from '../Button.js';

export class CharacterTab {
  constructor(definition) {
    this.definition = definition;
    this.look = definition;
  }

  get settings() {
    return CONFIG.characterScreen;
  }

  get words() {
    return this.settings.text;
  }

  get buttonLook() {
    return this.settings.button;
  }

  get font() {
    return this.settings.font;
  }

  get label() {
    return this.look.label;
  }

  onOpen() {}

  takeReveal() {
    return null;
  }

  update() {}

  isHovering() {
    return false;
  }

  render() {}

  text(ctx, value, x, y, { size = this.words.body, color = this.words.color, bold = false, align = 'left', baseline = 'alphabetic' } = {}) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${this.font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(String(value), x, y);
  }

  measure(value, size, bold = true) {
    const ctx = CharacterTab.measureContext ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${this.font}`;
    return ctx.measureText(String(value)).width;
  }

  get hasAside() {
    return false;
  }

  get besides() {
    return this.hasAside && this.wide === true;
  }

  renderAside() {}

  button({ x, y, width, height = this.buttonLook.height, label, enabled = true, fontSize = this.buttonLook.fontSize, sound, quiet = false }) {
    return new Button({ x, y, width, height, label, enabled, fontSize, style: this.buttonLook.style ?? null, font: this.font, sound, quiet });
  }

  heading(ctx, rect, title = this.label, subtitle = null) {
    const text = this.words;
    const baseline = rect.y + text.title;
    this.text(ctx, title, rect.x, baseline, { size: text.title, bold: true });
    this.wavyLine(ctx, rect.x, baseline + this.settings.underline.offset, this.measure(title, text.title));
    if (subtitle) this.text(ctx, subtitle, rect.x + rect.width, baseline, { size: text.small, color: text.muted, align: 'right' });
    return baseline + text.heading + 4;
  }

  wavyLine(ctx, x, y, width) {
    const { amplitude, wavelength, width: lineWidth } = this.settings.underline;
    ctx.save();
    ctx.strokeStyle = this.words.color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let offset = 0; offset <= width; offset += 2) {
      const waveY = y + Math.sin((offset / wavelength) * Math.PI * 2) * amplitude;
      if (offset === 0) ctx.moveTo(x + offset, waveY);
      else ctx.lineTo(x + offset, waveY);
    }
    ctx.stroke();
    ctx.restore();
  }

  card(ctx, x, y, width, height) {
    const { card } = this.settings;
    ctx.save();
    ctx.fillStyle = card.background;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, card.cornerRadius);
    ctx.fill();
    ctx.globalAlpha *= card.outlineOpacity;
    ctx.strokeStyle = card.outlineColor;
    ctx.lineWidth = card.outlineWidth;
    ctx.stroke();
    ctx.restore();
  }

  tooltipBox(ctx, x, y, width, height, outline = this.settings.tooltip.outline) {
    ctx.save();
    ctx.fillStyle = this.settings.tooltip.background;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  wrap(ctx, value, maxWidth, size = this.words.body) {
    ctx.font = `${size}px ${this.font}`;
    const lines = [];
    let line = '';
    for (const word of value.split(' ')) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  difficultyName(difficulty) {
    return CONFIG.difficulty.levels[difficulty - 1]?.name ?? '';
  }
}
