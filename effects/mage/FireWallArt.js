import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../../cinematics/Easing.js';
import { GlowDisc } from '../GlowDisc.js';

export class FireWallArt {
  constructor({ x, y, angle, near, far }, settings) {
    this.settings = settings;
    const { look, thickness } = settings;
    const random = new SeededRandom(look.seed);
    const length = Math.max(1, far - near);
    const count = Math.max(4, Math.round(length / look.gap));
    const spot = (along, across) => ({ x: x + Math.cos(angle) * along - Math.sin(angle) * across, y: y + Math.sin(angle) * along + Math.cos(angle) * across });
    this.flames = Array.from({ length: count * 2 }, (_, index) => {
      const along = near + ((index % count) + random.range(0.2, 0.8)) * (length / count);
      return { ...spot(along, random.range(-0.4, 0.4) * thickness), size: random.range(0.75, 1.25), phase: random.range(0, 9), late: Math.abs(along) / Math.max(1, length / 2) };
    }).sort((a, b) => a.y - b.y);
    this.ends = [spot(near, 0), spot(far, 0)];
    const glows = Math.max(2, Math.round(length / 80));
    this.glows = Array.from({ length: glows }, (_, index) => spot(near + ((index + 0.5) / glows) * length, 0));
    this.embers = Array.from({ length: look.embers }, () => ({ along: random.range(near, far), phase: random.range(0, 1), rate: random.range(0.6, 1.2), drift: random.range(-14, 14) })).map((ember) => ({ ...ember, ...spot(ember.along, 0) }));
  }

  strength(age, left) {
    const { open, close } = this.settings.look;
    return Math.min(1, Math.max(0, left / close), Math.max(0.05, age / open));
  }

  renderGround(ctx, age, left) {
    const { colors, look, thickness } = this.settings;
    const strength = this.strength(age, left);
    const [from, to] = this.ends;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = colors.smoke;
    ctx.globalAlpha = 0.42 * strength;
    ctx.lineWidth = thickness * 1.15;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    this.glows.forEach(({ x, y }, index) => GlowDisc.render(ctx, x, y, look.glow, colors.mid, 0.34 * strength * (0.86 + 0.14 * Math.sin(age * 7 + index * 2))));
    ctx.restore();
  }

  flame(ctx, { x, y, size, phase }, age, height, wide) {
    const lean = Math.sin(age * 6 + phase) * 7 * size;
    const tall = height * size * (0.85 + 0.15 * Math.sin(age * 11 + phase * 3));
    const half = wide * size;
    ctx.moveTo(x - half, y);
    ctx.quadraticCurveTo(x - half * 1.1, y - tall * 0.45, x + lean, y - tall);
    ctx.quadraticCurveTo(x + half * 0.7, y - tall * 0.42, x + half, y);
    ctx.quadraticCurveTo(x, y + half * 0.7, x - half, y);
  }

  render(ctx, age, left) {
    const { colors, look } = this.settings;
    const strength = this.strength(age, left);
    ctx.save();
    for (const [color, size, alpha] of [[colors.deep, 1, 0.9], [colors.mid, 0.74, 0.95], [colors.core, 0.36, 0.9]]) {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * Math.min(1, strength * 1.5);
      ctx.beginPath();
      this.flames.forEach((flame) => {
        const grown = Easing.out(Easing.clamp01((age / look.open - flame.late * 0.6) / 0.4)) * strength;
        if (grown > 0.02) this.flame(ctx, flame, age, look.height * size * grown, look.width * size);
      });
      ctx.fill();
    }
    ctx.fillStyle = colors.mid;
    this.embers.forEach(({ x, y, phase, rate, drift }) => {
      const share = (age * rate + phase) % 1;
      ctx.globalAlpha = (1 - share) * strength;
      ctx.beginPath();
      ctx.arc(x + drift * share, y - look.height * (0.4 + share * 1.1), 2.6 * (1 - share * 0.6), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
}
