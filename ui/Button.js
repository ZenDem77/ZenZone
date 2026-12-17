import { CONFIG } from '../data/config.js';

export class Button {
  constructor({ x, y, width, height, label, enabled = true, fontSize = 24 }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.label = label;
    this.enabled = enabled;
    this.fontSize = fontSize;
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width
      && point.y >= this.y && point.y <= this.y + this.height;
  }

  isHovered(mouse) {
    return this.enabled && this.contains(mouse);
  }

  isClicked(input) {
    return this.enabled && input.wasPressed('Mouse0') !== null && this.contains(input.mouse);
  }

  render(ctx, mouse) {
    const { theme } = CONFIG;
    ctx.fillStyle = !this.enabled ? theme.buttonDisabled : this.isHovered(mouse) ? theme.buttonHover : theme.button;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.textInverse;
    ctx.font = `bold ${this.fontSize}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.label, this.x + this.width / 2, this.y + this.height / 2);
  }
}
