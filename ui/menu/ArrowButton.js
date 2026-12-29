import { CONFIG } from '../../data/config.js';
import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { Button } from '../Button.js';

export class ArrowButton extends Button {
  constructor(side, { sound = 'pageTurn' } = {}) {
    const { width, height } = SAVE_BOOK_VIEW.pager;
    super({ x: 0, y: 0, width, height, label: '', quiet: true, sound });
    this.side = side;
  }

  render(ctx, mouse) {
    super.render(ctx, mouse);
    const { glyph, line, off } = SAVE_BOOK_VIEW.pager;
    const { side } = this;
    ctx.save();
    if (!this.enabled) ctx.globalAlpha *= off;
    ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
    ctx.strokeStyle = CONFIG.theme.buttonText;
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-side * glyph * 0.5, -glyph);
    ctx.lineTo(side * glyph * 0.5, 0);
    ctx.lineTo(-side * glyph * 0.5, glyph);
    ctx.stroke();
    ctx.restore();
  }
}
