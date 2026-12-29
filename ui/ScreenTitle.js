import { CHARACTER_VIEW } from '../data/characterScreen.js';
import { CONFIG } from '../data/config.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TextFit } from './TextFit.js';

export class ScreenTitle {
  static render(ctx, title, note = '', width = CHARACTER_VIEW.title.width) {
    const { title: look, margin } = CHARACTER_VIEW;
    const x = ScreenFit.edge + margin;
    ScreenTitle.write(ctx, title, x, look, { bold: true, width });
    if (note) ScreenTitle.write(ctx, note, x, { ...look, ...look.note }, { width });
  }

  static write(ctx, value, x, { y, size, line, color, outline }, { bold = false, width, align = 'left' }) {
    ctx.save();
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.lineWidth = line;
    ctx.fillStyle = color;
    ctx.font = TextFit.font(size, { bold, family: CONFIG.characterScreen.font });
    ctx.strokeText(value, x, y, width);
    ctx.fillText(value, x, y, width);
    ctx.restore();
  }
}
