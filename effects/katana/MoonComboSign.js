import { KATANA_SIGN } from '../../data/katana/signs.js';
import { ComboSign } from '../reaper/ComboSign.js';

export class MoonComboSign extends ComboSign {
  get look() {
    return KATANA_SIGN;
  }

  slash(ctx, size, width, share) {
    const { name, colors } = this.look;
    const reach = width * name.cut + 18;
    const tip = -reach + reach * 2 * share;
    const middle = (tip - reach) / 2;
    ctx.beginPath();
    ctx.moveTo(-reach, -size * 0.1);
    ctx.quadraticCurveTo(middle, size * 1.35, tip, -size * 0.1);
    ctx.quadraticCurveTo(middle, size * 0.95, -reach, -size * 0.1);
    ctx.closePath();
    ctx.save();
    ctx.shadowColor = colors.glow;
    ctx.shadowBlur = size * 0.5;
    ctx.fillStyle = colors.light;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}
