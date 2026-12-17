import { CONFIG } from '../data/config.js';

export class TimingOverlay {
  static windowFor(attackType) {
    return attackType === 'gold' ? CONFIG.defend.window : CONFIG.feel.dodgeWindow;
  }

  static render(ctx, enemies) {
    const { flashDuration, cueRing } = CONFIG.combat;
    const { color, lineWidth, dash, opacity } = CONFIG.tutorial.practice.timingOverlay;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.setLineDash(dash);
    for (const enemy of enemies) {
      if (enemy.state !== 'windup' || enemy.attackType === 'normal' || !enemy.isFlashing()) continue;
      const share = Math.min(1, TimingOverlay.windowFor(enemy.attackType) / flashDuration);
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, enemy.radius + cueRing.startOffset * share, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
