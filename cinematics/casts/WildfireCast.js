import { Easing } from '../Easing.js';
import { CastArt } from './CastArt.js';

const TAU = Math.PI * 2;

export class WildfireCast extends CastArt {
  plan(random) {
    const { flames, pages } = this.settings;
    this.flames = Array.from({ length: flames }, (_, index) => ({ angle: ((index + random.range(0, 0.6)) / flames) * TAU, late: random.range(0, 0.35), size: random.range(0.7, 1.25), lean: random.range(-0.3, 0.3) }));
    this.pages = Array.from({ length: pages }, (_, index) => ({ angle: (index / pages) * TAU, spin: random.range(3, 6), far: random.range(0.55, 0.8) }));
  }

  lift(share) {
    return 9 * Easing.out(share);
  }

  tongue(ctx, reach, half, lean) {
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.quadraticCurveTo(reach * 0.5, -half * 1.2, reach, lean * reach * 0.4);
    ctx.quadraticCurveTo(reach * 0.45, half * 0.9, 0, half);
    ctx.fill();
  }

  renderUnder(ctx, share) {
    const { reach } = this.settings;
    ctx.save();
    this.flames.forEach(({ angle, late, size, lean }) => {
      const grown = Easing.out(Easing.clamp01((share - late) / (1 - late)));
      if (grown <= 0) return;
      ctx.save();
      ctx.rotate(angle + share * 1.1);
      ctx.translate(34, 0);
      for (const [color, scale] of [[this.colors.deep, 1], [this.colors.mid, 0.7], [this.colors.core, 0.36]]) {
        ctx.fillStyle = color;
        this.tongue(ctx, reach * 0.62 * size * grown * scale, 15 * size * scale, lean);
      }
      ctx.restore();
    });
    ctx.restore();
  }

  renderOver(ctx, share) {
    const { reach } = this.settings;
    this.pages.forEach(({ angle, spin, far }) => {
      const at = angle + share * spin;
      const distance = reach * far * (1.15 - 0.6 * Easing.in(share));
      ctx.save();
      ctx.translate(Math.cos(at) * distance, Math.sin(at) * distance - share * 24);
      ctx.rotate(at * 1.6);
      ctx.globalAlpha = Math.min(1, share * 4);
      ctx.fillStyle = share > 0.6 ? this.colors.mid : this.colors.core;
      ctx.fillRect(-7, -10, 14, 20 * (1 - 0.6 * Easing.clamp01((share - 0.5) * 2)));
      ctx.fillStyle = this.colors.deep;
      ctx.fillRect(-7, -12 + 20 * (1 - Easing.clamp01((share - 0.35) * 1.6)), 14, 4);
      ctx.restore();
    });
  }

  renderRelease(ctx, share) {
    const out = Easing.out(share);
    ctx.save();
    ctx.rotate(this.angle);
    ctx.globalAlpha = 1 - share;
    for (const [color, scale] of [[this.colors.deep, 1], [this.colors.mid, 0.7], [this.colors.core, 0.36]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(20 + out * 120, 0);
      ctx.quadraticCurveTo(80 + out * 150, -190 * scale * out, 10 + out * 90, -230 * scale * out);
      ctx.quadraticCurveTo(30 + out * 60, 0, 10 + out * 90, 230 * scale * out);
      ctx.quadraticCurveTo(80 + out * 150, 190 * scale * out, 20 + out * 120, 0);
      ctx.fill();
    }
    ctx.restore();
  }
}
