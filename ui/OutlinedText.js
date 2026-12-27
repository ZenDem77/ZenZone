import { CONFIG } from '../data/config.js';
import { PHONE_TEXT_LEAST } from '../data/phoneSizes.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';

export class OutlinedText {
  static render(ctx, text, x, y, size) {
    const { theme } = CONFIG;
    ctx.save();
    ctx.font = `bold ${PhoneSizes.on ? Math.max(PHONE_TEXT_LEAST, size) : size}px ${theme.font}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = theme.worldLabel.outlineWidth;
    ctx.strokeStyle = theme.worldLabel.outline;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = theme.worldLabel.color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
