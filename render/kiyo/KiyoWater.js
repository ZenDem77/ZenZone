import { KIYO_BODY } from '../../data/kiyo/body.js';
import { Smoothness } from '../../systems/Smoothness.js';

const TAU = Math.PI * 2;
const { colors, wake: WAKE } = KIYO_BODY;

export class KiyoWater {
  static within(ctx, lake, draw) {
    ctx.save();
    lake.trace(ctx, 0);
    ctx.clip();
    draw();
    ctx.restore();
  }

  static wake(ctx, wake, strength = 1) {
    if (wake.marks.length < 2) return;
    ctx.save();
    ctx.strokeStyle = colors.foam;
    ctx.lineCap = 'round';
    ctx.lineWidth = WAKE.line;
    for (const way of [-1, 1]) {
      const spots = wake.side(way);
      for (let index = 1; index < spots.length; index++) {
        ctx.globalAlpha = wake.opacity * strength * spots[index].strength;
        ctx.beginPath();
        ctx.moveTo(spots[index - 1].x, spots[index - 1].y);
        ctx.lineTo(spots[index].x, spots[index].y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  static bubbles(ctx, bubbles) {
    const { sparks } = Smoothness.look;
    ctx.save();
    ctx.strokeStyle = colors.foam;
    ctx.lineWidth = 1.6;
    bubbles.filter((_, index) => index % Math.round(1 / Math.max(0.34, sparks)) === 0).forEach(({ x, y, size, age }) => {
      ctx.globalAlpha = 0.75 * Math.sin(Math.PI * age);
      ctx.beginPath();
      ctx.arc(x, y - age * 8, size * (0.5 + age * 0.7), 0, TAU);
      ctx.stroke();
    });
    ctx.restore();
  }
}
