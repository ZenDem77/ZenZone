import { BeastUltimate } from './BeastUltimate.js';

export class OneHeart extends BeastUltimate {
  render(ctx, clock) {
    if (!this.beastBoost(clock)) return;
    const { x, y, radius, aimAngle } = this.player;
    const { color, count, reach, size, line, rate, opacity } = this.settings.spirit;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aimAngle);
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.globalAlpha *= opacity * (0.75 + 0.25 * Math.sin(clock * rate));
    for (const side of [-1, 1]) {
      for (let index = 0; index < count; index++) {
        const angle = side * (0.75 + index * 0.16);
        const far = radius * (reach + 0.08 * Math.sin(clock * rate + index));
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * far, Math.sin(angle) * far);
        ctx.quadraticCurveTo(Math.cos(angle) * far * 1.25, Math.sin(angle) * far * 1.1, Math.cos(angle) * far + size, Math.sin(angle) * far * 0.92);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
