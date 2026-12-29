import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { NewsDot } from '../NewsDot.js';
import { TextFit } from '../TextFit.js';

export class PageList {
  constructor(look = {}) {
    this.look = { ...CHARACTER_VIEW.list, ...look };
    this.hovered = null;
  }

  get right() {
    return ScreenFit.edge + CHARACTER_VIEW.margin + this.look.width;
  }

  rect(index) {
    const { width, height, top, gap } = this.look;
    return { x: ScreenFit.edge + CHARACTER_VIEW.margin, y: top + index * (height + gap), width, height };
  }

  at(point, count) {
    const index = Array.from({ length: count }).findIndex((_, i) => TouchTargets.holding(this.rect(i), point));
    return index === -1 ? null : index;
  }

  render(ctx, tabs, { active, fresh }) {
    tabs.forEach((tab, index) => this.renderPage(ctx, tab, this.rect(index), { active: index === active, hovered: index === this.hovered, fresh: fresh(tab) }));
  }

  renderPage(ctx, tab, rect, { active, hovered, fresh }) {
    const { icon, iconX, iconLine, labelX, label, tall, padding, news, active: fill, activeInk } = this.look;
    const { theme, menus } = CONFIG;
    const { font: family } = CONFIG.characterScreen;
    const { x, y, width, height } = rect;
    const ink = active ? activeInk : theme.buttonText;
    TouchTargets.add(rect);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, menus.panel.board.edge);
    ctx.fillStyle = active ? fill : hovered ? theme.buttonQuietHover : theme.buttonQuiet;
    ctx.fill();
    ctx.strokeStyle = active ? activeInk : theme.buttonTrim;
    ctx.lineWidth = active ? iconLine : iconLine / 2;
    ctx.stroke();
    ctx.save();
    ctx.translate(x + iconX, y + height / 2);
    GlyphRenderer.draw(ctx, tab.look.icon, icon, { color: ink, lineWidth: iconLine });
    ctx.restore();
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const room = width - labelX - padding;
    ctx.font = TextFit.font(label, { bold: true, family });
    const lines = TextFit.lines(ctx, tab.label, room);
    const size = lines.length > 1 ? tall.label : label;
    lines.forEach((line, row) => TextFit.fillLine(ctx, line, x + labelX, y + height / 2 + 1 + (row - (lines.length - 1) / 2) * tall.line, room, size, { bold: true, family }));
    ctx.restore();
    if (fresh) NewsDot.render(ctx, x + width - news.inset, y + news.inset, news.radius);
  }
}
