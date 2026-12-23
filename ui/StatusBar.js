import { CONFIG } from '../data/config.js';
import { STATUS_KINDS, STATUS_TIME } from '../data/statusEffects.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextWrap } from '../tutorial/TextWrap.js';
import { GlyphRenderer } from './GlyphRenderer.js';

const TOP = -Math.PI / 2;

export class StatusBar {
  constructor(left, bottom) {
    this.left = left;
    this.bottom = bottom;
    this.ages = new Map();
  }

  get settings() {
    return CONFIG.hud.statusBar;
  }

  update(realDt, statuses) {
    this.ages = new Map(statuses.map(({ id }) => [id, (this.ages.get(id) ?? 0) + realDt]));
  }

  position(index) {
    const { size, gap, lift } = this.settings;
    return { x: this.left + size / 2 + index * (size + gap), y: this.bottom - lift - size / 2 };
  }

  indexAt(mouse, count) {
    const { size, gap } = this.settings;
    const reach = (size + gap) / 2;
    for (let index = 0; index < count; index++) {
      const { x, y } = this.position(index);
      if (Math.abs(mouse.x - x) <= reach && Math.abs(mouse.y - y) <= reach) return index;
    }
    return null;
  }

  render(ctx, statuses) {
    statuses.forEach((status, index) => this.renderIcon(ctx, status, this.position(index)));
  }

  trace(ctx, kind, radius) {
    ctx.beginPath();
    if (kind === 'debuff') ctx.roundRect(-radius, -radius, radius * 2, radius * 2, this.settings.corner);
    else ctx.arc(0, 0, radius, 0, Math.PI * 2);
  }

  renderIcon(ctx, status, { x, y }) {
    const { size, background, backgroundOpacity, colors, glyph, outline, spent, pop } = this.settings;
    const radius = size / 2;
    const color = colors[status.kind];
    const age = Math.min(1, (this.ages.get(status.id) ?? 0) / pop.duration);
    const scale = age + (pop.scale - 1) * Math.sin(age * Math.PI);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.save();
    this.trace(ctx, status.kind, radius);
    ctx.globalAlpha *= backgroundOpacity;
    ctx.fillStyle = background;
    ctx.fill();
    ctx.restore();
    if (status.remaining !== undefined) this.renderSpent(ctx, status, radius, spent);
    GlyphRenderer.draw(ctx, status.glyph, radius * glyph.scale, { color, lineWidth: glyph.lineWidth });
    this.trace(ctx, status.kind, radius);
    ctx.strokeStyle = color;
    ctx.lineWidth = outline;
    ctx.stroke();
    if (status.count > 1) this.renderCount(ctx, status.count, radius);
    ctx.restore();
  }

  renderCount(ctx, count, radius) {
    const { background, count: label } = this.settings;
    ctx.font = `bold ${label.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = label.outline;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = background;
    ctx.strokeText(count, radius * 0.8, radius * 0.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(count, radius * 0.8, radius * 0.8);
  }

  renderSpent(ctx, { kind, remaining, duration }, radius, { color, opacity }) {
    const used = 1 - Math.min(1, remaining / duration);
    ctx.save();
    this.trace(ctx, kind, radius);
    ctx.clip();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius * 2, TOP, TOP + Math.PI * 2 * used);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderTooltip(ctx, statuses, mouse, simple) {
    const index = this.indexAt(mouse, statuses.length);
    if (index === null) return;
    const status = statuses[index];
    const { size, background, colors, tooltip } = this.settings;
    const { width, padding, gap, corner, nameSize, textSize, lineHeight, opacity, textColor, outline } = tooltip;
    const { font } = CONFIG.theme;
    ctx.save();
    ctx.font = `${textSize}px ${font}`;
    const lines = TextWrap.lines(ctx, TutorialText.pick(status.text, simple, status.values), width - padding * 2);
    const height = padding * 2 + lineHeight * (lines.length + 2);
    const x = this.position(index).x - size / 2;
    const y = this.position(index).y - size / 2 - gap - height;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, corner);
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = background;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = colors[status.kind];
    ctx.lineWidth = outline;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    const write = (value, row, { color = textColor, align = 'left', style = `${textSize}px` } = {}) => {
      ctx.font = `${style} ${font}`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.fillText(value, align === 'left' ? x + padding : x + width - padding, y + padding + (row + 0.5) * lineHeight);
    };
    write(TutorialText.pick(status.name, simple), 0, { style: `bold ${nameSize}px` });
    if (status.remaining !== undefined) write(TutorialText.pick(STATUS_TIME, simple, { seconds: status.remaining.toFixed(1) }), 0, { align: 'right' });
    write(TutorialText.pick(STATUS_KINDS[status.kind], simple), 1, { color: colors[status.kind] });
    lines.forEach((line, row) => write(line, row + 2));
    ctx.restore();
  }
}
