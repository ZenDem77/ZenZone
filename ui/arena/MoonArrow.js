import { MOON_COLORS } from '../../data/moonglassScreen.js';
import { MoonButton } from './MoonButton.js';

export class MoonArrow extends MoonButton {
  constructor(side, spot) {
    super({ ...spot, label: '', quiet: true, sound: null });
    this.side = side;
  }

  render(ctx, mouse) {
    MoonButton.press(ctx, this, mouse);
    const { side, width } = this;
    const x = this.x + width / 2;
    const y = this.y + this.height / 2;
    ctx.save();
    ctx.strokeStyle = MOON_COLORS.button.quietText;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - side * width * 0.08, y - width * 0.19);
    ctx.lineTo(x + side * width * 0.12, y);
    ctx.lineTo(x - side * width * 0.08, y + width * 0.19);
    ctx.stroke();
    ctx.restore();
  }
}
