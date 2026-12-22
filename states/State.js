import { CONFIG } from '../data/config.js';

export class State {
  constructor(game) {
    this.game = game;
  }

  enter() {}

  exit() {}

  loadSteps() {
    return [];
  }

  update() {}

  updateRealtime() {}

  render() {}

  get soundscape() {
    return null;
  }

  drawCenteredText(ctx, text, y, size, color = CONFIG.theme.text, outline = null) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.save();
      ctx.strokeStyle = outline.color;
      ctx.lineWidth = outline.width;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, CONFIG.canvas.width / 2, y);
      ctx.restore();
    }
    ctx.fillText(text, CONFIG.canvas.width / 2, y);
  }
}
