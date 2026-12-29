import { CONFIG } from '../../data/config.js';
import { Button } from '../Button.js';

export class CloseButton extends Button {
  constructor(book) {
    const { size, inset, style } = CONFIG.characterScreen.closeButton;
    super({ x: book.x + book.width - inset - size / 2, y: book.y + inset - size / 2, width: size, height: size, label: '', style, sound: null });
  }

  render(ctx, mouse) {
    super.render(ctx, mouse);
    const { crossScale, crossWidth, style } = CONFIG.characterScreen.closeButton;
    const x = this.x + this.width / 2;
    const y = this.y + this.height / 2;
    const arm = Math.min(this.width, this.height) * crossScale;
    ctx.save();
    ctx.strokeStyle = style.text;
    ctx.lineWidth = crossWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - arm, y - arm);
    ctx.lineTo(x + arm, y + arm);
    ctx.moveTo(x + arm, y - arm);
    ctx.lineTo(x - arm, y + arm);
    ctx.stroke();
    ctx.restore();
  }
}
