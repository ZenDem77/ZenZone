import { CONFIG } from '../data/config.js';
import { TOUCH, TOUCH_TEXT } from '../data/touch.js';
import { TouchMode } from '../systems/TouchMode.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class CinematicOverlay {
  static renderDim(ctx, dim, amount, area) {
    if (amount <= 0) return;
    ctx.save();
    ctx.globalAlpha = (1 - dim.brightness) * amount;
    ctx.fillStyle = dim.color;
    ctx.fillRect(area.x ?? 0, area.y ?? 0, area.width, area.height);
    ctx.restore();
  }

  static renderVignette(ctx, dim, amount) {
    if (amount <= 0) return;
    const { width, height } = CONFIG.canvas;
    const outer = Math.hypot(width, height) / 2;
    const gradient = ctx.createRadialGradient(width / 2, height / 2, outer * dim.vignetteInner, width / 2, height / 2, outer);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, dim.color);
    ctx.save();
    ctx.globalAlpha = dim.vignetteOpacity * amount;
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  static renderBars(ctx, bars, amount) {
    if (amount <= 0) return;
    const { width, height } = CONFIG.canvas;
    const size = bars.height * amount;
    ctx.fillStyle = bars.color;
    ctx.fillRect(0, 0, width, size);
    ctx.fillRect(0, height - size, width, size);
  }

  static renderSkipHint(ctx, skip, barHeight) {
    const { theme, canvas } = CONFIG;
    ctx.save();
    ctx.globalAlpha = skip.opacity;
    ctx.fillStyle = skip.color;
    ctx.font = `${TouchMode.on ? TOUCH.skip.size : skip.size}px ${theme.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(TouchMode.on ? TOUCH_TEXT.skip.standard : skip.text, ScreenFit.right - skip.margin, canvas.height - barHeight / 2);
    ctx.restore();
  }

  static renderFill(ctx, color, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
  }
}
