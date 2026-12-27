import { CONFIG } from '../data/config.js';
import { Enlarged } from '../ui/Enlarged.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { KeyCap } from './KeyCap.js';
import { TextFit } from '../ui/TextFit.js';
import { RichText } from './RichText.js';
import { TouchWords } from './TouchWords.js';
import { LessonControls } from './LessonControls.js';

export class InstructionPanel {
  constructor() {
    this.controls = new LessonControls();
    this.age = 0;
    this.time = 0;
    this.keyPresses = new Map();
    this.keyCenters = [];
    this.bottom = 0;
    this.termBoxes = [];
  }

  termAt(point) {
    return RichText.termAt(this.termBoxes, this.big.toPage(point));
  }

  get big() {
    return Enlarged.of('lesson', { y: 0 });
  }

  isHovering(mouse) {
    return this.controls.isHovering(this.big.toPage(mouse));
  }

  handleInput(input) {
    return this.controls.handleInput(this.big.input(input));
  }

  get settings() {
    return CONFIG.tutorial.panel;
  }

  restart() {
    this.age = 0;
  }

  update(realDt) {
    this.age += realDt;
    this.time += realDt;
  }

  pressKey(label) {
    this.keyPresses.set(label, this.time);
  }

  slideOffset() {
    const progress = Math.min(1, this.age / this.settings.slideDuration);
    return (1 - (1 - progress) ** 3);
  }

  layout(ctx, content) {
    const { width, padding, compact } = this.settings;
    const { theme } = CONFIG;
    const { lineGap } = CONFIG.tutorial.text;
    ctx.font = `bold ${content.textSize}px ${theme.font}`;
    const text = RichText.layout(ctx, content.text, width - padding * 2);
    const { lines } = text;
    const lineHeight = content.textSize * lineGap;
    const keysHeight = content.keys.length && !compact ? CONFIG.tutorial.keyCap.size + 12 : 0;
    const progressHeight = content.progress && !compact ? 26 : 0;
    const height = padding + 18 + 30 + lines.length * lineHeight + 8 + keysHeight + progressHeight + LessonControls.settings.height + padding;
    return { text, lines, lineHeight, height };
  }

  render(ctx, content, mouse) {
    const { big } = this;
    big.render(ctx, mouse, (point) => this.renderBoard(ctx, content, point));
    this.bottom = big.toScreen({ x: 0, y: this.bottom }).y;
    this.keyCenters = this.keyCenters.map((center) => big.toScreen(center));
  }

  renderBoard(ctx, content, mouse) {
    const { width, y, padding, seed, headerSize, compact } = this.settings;
    const { theme } = CONFIG;
    const { text, lines, lineHeight, height } = this.layout(ctx, content);
    const left = (CONFIG.canvas.width - width) / 2;
    const top = y - (height + y) * (1 - this.slideOffset());
    const centerX = CONFIG.canvas.width / 2;
    ctx.save();
    ThemePanel.parchment(ctx, left, top, width, Math.round(height), seed);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `bold ${headerSize}px ${theme.font}`;
    ctx.fillText(content.header, left + padding, top + padding);
    const note = compact ? content.progress : content.escLabel;
    const room = width - padding * 3 - ctx.measureText(content.header).width;
    ctx.textAlign = 'right';
    if (note) TextFit.fillLine(ctx, note, left + width - padding, top + padding, room, headerSize, { bold: true });
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.text;
    ctx.font = `bold 22px ${theme.font}`;
    let cursor = top + padding + 18;
    ctx.fillText(content.title, centerX, cursor);
    cursor += 30;
    ctx.font = `bold ${content.textSize}px ${theme.font}`;
    this.termBoxes = RichText.render(ctx, text, { x: centerX, y: cursor, lineHeight, fontSize: content.textSize, color: theme.text });
    cursor += lines.length * lineHeight;
    cursor += 8;
    this.keyCenters = [];
    if (content.keys.length && !compact) {
      this.renderKeys(ctx, content, centerX, cursor + CONFIG.tutorial.keyCap.size / 2);
      cursor += CONFIG.tutorial.keyCap.size + 12;
    }
    if (content.progress && !compact) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = `bold 16px ${theme.font}`;
      ctx.textBaseline = 'top';
      ctx.fillText(content.progress, centerX, cursor);
      cursor += 26;
    }
    this.controls.place(centerX, cursor);
    this.controls.next.enabled = content.canNext;
    this.controls.back.enabled = content.canBack;
    this.controls.render(ctx, mouse);
    this.bottom = top + height;
    ctx.restore();
  }

  renderKeys(ctx, content, centerX, centerY) {
    const { gap, flashDuration } = CONFIG.tutorial.keyCap;
    const caps = TouchWords.caps(content.keys);
    const widths = caps.map(({ label }) => KeyCap.width(ctx, label));
    const total = widths.reduce((sum, value) => sum + value, 0) + gap * (widths.length - 1);
    let x = centerX - total / 2;
    caps.forEach(({ label, keys }, index) => {
      const keyX = x + widths[index] / 2;
      const flashing = keys.some((key) => this.time - (this.keyPresses.get(key) ?? -Infinity) < flashDuration);
      KeyCap.render(ctx, keyX, centerY, label, { pending: content.pending, time: this.time, flashing });
      this.keyCenters.push({ x: keyX, y: centerY - CONFIG.tutorial.keyCap.size / 2 });
      x += widths[index] + gap;
    });
  }
}
