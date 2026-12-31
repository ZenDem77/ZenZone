import { MOON_COLORS } from '../../data/moonglassScreen.js';
import { CloseButton } from '../character/CloseButton.js';
import { MoonButton } from './MoonButton.js';

export class MoonClose extends CloseButton {
  constructor(spot) {
    super({ x: 0, y: 0, width: 0 });
    Object.assign(this, spot, { sound: 'uiClose' });
  }

  render(ctx, mouse) {
    MoonButton.press(ctx, this, mouse);
    const x = this.x + this.width / 2;
    const y = this.y + this.height / 2;
    const arm = this.width * 0.17;
    ctx.save();
    ctx.strokeStyle = MOON_COLORS.button.quietText;
    ctx.lineWidth = 3;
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
