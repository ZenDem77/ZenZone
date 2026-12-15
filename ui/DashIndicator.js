import { CONFIG } from '../data/config.js';

export class DashIndicator {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.pipRadius = 12;
    this.pipGap = 34;
  }

  render(ctx, player, clock) {
    const { theme } = CONFIG;
    ctx.fillStyle = theme.text;
    ctx.font = `bold 16px ${theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Dash', this.x, this.y);

    const pipStartX = this.x + 60;
    for (let i = 0; i < CONFIG.dash.charges; i++) {
      const cx = pipStartX + i * this.pipGap;
      ctx.fillStyle = i < player.dashCharges ? theme.dashReady : theme.dashEmpty;
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, this.y, this.pipRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const progress = player.dashCooldownProgress(clock);
    if (progress >= 1) return;
    const barX = pipStartX - this.pipRadius;
    const barWidth = (CONFIG.dash.charges - 1) * this.pipGap + this.pipRadius * 2;
    const barY = this.y + this.pipRadius + 8;
    ctx.fillStyle = theme.dashEmpty;
    ctx.fillRect(barX, barY, barWidth, 5);
    ctx.fillStyle = theme.dashReady;
    ctx.fillRect(barX, barY, barWidth * progress, 5);
  }
}
