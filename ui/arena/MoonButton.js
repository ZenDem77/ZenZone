import { CONFIG } from '../../data/config.js';
import { MOON_COLORS } from '../../data/moonglassScreen.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { Button } from '../Button.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';

const COLORS = MOON_COLORS.button;

export class MoonButton extends Button {
  static plate(ctx, { x, y, width, height }, { main = false, lit = false } = {}) {
    const radius = Math.min(width, height) / 2;
    ctx.save();
    if (main) {
      ctx.strokeStyle = COLORS.glow;
      for (const [line, opacity] of [[18, 0.1], [10, 0.2]]) {
        ctx.save();
        ctx.globalAlpha *= opacity;
        ctx.lineWidth = line;
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, radius);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = main ? (lit ? COLORS.mainLit : COLORS.main) : lit ? COLORS.quietLit : COLORS.quiet;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = main || lit ? COLORS.mainLit : COLORS.edge;
    ctx.stroke();
    ctx.restore();
  }

  static press(ctx, button, mouse, look = {}) {
    TouchTargets.add(button, button.touch);
    const lit = button.isLit(mouse);
    if (lit) UiSounds.hover(`${button.x},${button.y}`);
    MoonButton.plate(ctx, button, { ...look, lit });
  }

  render(ctx, mouse) {
    MoonButton.press(ctx, this, mouse, { main: !this.quiet });
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.quiet ? COLORS.quietText : COLORS.mainText;
    TextFit.fillLine(ctx, this.label, this.x + this.width / 2, this.y + this.height / 2 + 1, this.width - CONFIG.textFit.buttonPadding * 2, this.fontSize, { bold: true });
    ctx.restore();
  }
}
