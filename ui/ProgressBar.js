import { CONFIG } from '../data/config.js';

export class ProgressBar {
  constructor(centerX, y, width, height, color) {
    this.centerX = centerX;
    this.y = y;
    this.width = width;
    this.height = height;
    this.color = color;
  }

  render(ctx, fraction, label) {
    const { theme } = CONFIG;
    const x = this.centerX - this.width / 2;
    const radius = this.height / 2;
    ctx.fillStyle = theme.healthBarBack;
    ctx.beginPath();
    ctx.roundRect(x - 3, this.y - 3, this.width + 6, this.height + 6, radius + 3);
    ctx.fill();

    const filled = this.width * Math.min(1, Math.max(0, fraction));
    if (filled > 0) {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.roundRect(x, this.y, Math.max(this.height, filled), this.height, radius);
      ctx.fill();
    }

    ctx.fillStyle = theme.textInverse;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 3;
    ctx.font = `bold 14px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(label, this.centerX, this.y + this.height / 2 + 1);
    ctx.fillText(label, this.centerX, this.y + this.height / 2 + 1);
  }
}
