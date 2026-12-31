import { CONFIG } from '../data/config.js';

export class State {
  constructor(game) {
    this.game = game;
  }

  enter() {}

  exit() {}

  stepAway() {}

  comeBack() {}

  loadSteps() {
    return [];
  }

  update() {}

  updateRealtime() {}

  loseFocus() {}

  get touchMode() {
    return 'menu';
  }

  get glides() {
    return false;
  }

  get litKeys() {
    return [];
  }

  get textEntry() {
    return null;
  }

  get touchTaps() {
    return [];
  }

  touchButtons() {
    return [];
  }

  render() {}

  get score() {
    return null;
  }

  get soundscape() {
    return null;
  }

  drawCenteredText(ctx, text, y, size, color = CONFIG.theme.text) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, CONFIG.canvas.width / 2, y);
  }
}
