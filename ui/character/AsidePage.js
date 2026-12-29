import { CONFIG } from '../../data/config.js';
import { JOURNAL_ASIDE } from '../../data/journalAside.js';
import { TextFit } from '../TextFit.js';

export class AsidePage {
  static center(rect) {
    return { x: rect.x + rect.width / 2, y: rect.y + JOURNAL_ASIDE.center };
  }

  static glow(ctx, { x, y }) {
    const { radius, inner, outer } = JOURNAL_ASIDE.glow;
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, inner);
    light.addColorStop(1, outer);
    ctx.save();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  static caption(ctx, rect, { title, note = '', lines = [], ink = CONFIG.characterScreen.text.color }) {
    const { text, font: family } = CONFIG.characterScreen;
    const { title: head, note: under, text: body } = JOURNAL_ASIDE;
    const { x } = AsidePage.center(rect);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ink;
    TextFit.fillLine(ctx, title, x, rect.y + head.y, rect.width, head.size, { bold: true, family });
    ctx.fillStyle = text.muted;
    TextFit.fillLine(ctx, note, x, rect.y + under.y, rect.width, under.size, { family });
    ctx.fillStyle = text.color;
    ctx.font = TextFit.font(body.size, { family });
    lines.flatMap((line) => TextFit.lines(ctx, line, rect.width)).forEach((line, index) => ctx.fillText(line, x, rect.y + body.y + index * body.line));
    ctx.restore();
  }
}
