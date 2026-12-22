import { CLASS_CRYSTAL } from '../data/items.js';
import { Easing } from '../cinematics/Easing.js';
import { CONFIG } from '../data/config.js';
import { ItemIcon } from '../ui/ItemIcon.js';
import { GlowDisc } from './GlowDisc.js';

export class CrystalReward {
  constructor(x, y, settings) {
    this.x = x;
    this.y = y;
    this.settings = settings;
  }

  render(ctx, age) {
    if (age <= 0) return;
    const { grow, size, rise, riseTime, glow, rays, color } = this.settings;
    const scale = Easing.outBack(Easing.clamp01(age / grow), CONFIG.easing.backOvershoot);
    const y = this.y - rise * Easing.out(Easing.clamp01(age / riseTime));
    const wave = 0.85 + 0.15 * Math.sin(age * glow.pulse * Math.PI * 2);
    GlowDisc.render(ctx, this.x, y, glow.radius * scale, color, glow.opacity * wave);
    ctx.save();
    ctx.translate(this.x, y);
    ctx.rotate(age * rays.spin);
    ctx.globalAlpha *= rays.opacity * wave;
    ctx.fillStyle = color;
    for (let index = 0; index < rays.count; index++) {
      const angle = (index / rays.count) * Math.PI * 2;
      const length = rays.length * scale * (index % 2 === 0 ? 1 : 0.65);
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(size, -rays.width / 2);
      ctx.lineTo(size + length, 0);
      ctx.lineTo(size, rays.width / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ItemIcon.draw(ctx, CLASS_CRYSTAL, this.x, y, size * scale);
  }
}
