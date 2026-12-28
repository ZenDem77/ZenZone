import { POISON } from '../data/kiyo/fight.js';
import { Smoothness } from '../systems/Smoothness.js';

const TAU = Math.PI * 2;

export class PoisonBubbles {
  static render(ctx, { x, y, radius, poison }, time) {
    const { each, size, rise, spread, rate, opacity } = POISON.bubbles;
    const count = Math.ceil(each * poison.doses * Math.max(0.5, Smoothness.look.sparks));
    ctx.save();
    ctx.lineWidth = 1.5;
    for (let index = 0; index < count; index++) {
      const age = (time * rate + index * 0.381) % 1;
      const across = Math.sin(index * 2.39) * spread + Math.sin(time * 4 + index) * 2;
      const grown = size * (0.5 + 0.5 * ((index * 7) % 5) / 4) * Math.sin(Math.PI * Math.min(1, age * 1.4 + 0.1));
      ctx.globalAlpha = opacity * (1 - age);
      ctx.fillStyle = POISON.color;
      ctx.strokeStyle = POISON.dark;
      ctx.beginPath();
      ctx.arc(x + across, y + radius * 0.4 - age * rise - radius * 0.3, Math.max(0.5, grown), 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
