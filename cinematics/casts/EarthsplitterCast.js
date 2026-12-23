import { LightningBolt } from '../../effects/LightningBolt.js';
import { Easing } from '../Easing.js';
import { CastArt } from './CastArt.js';

const TAU = Math.PI * 2;

export class EarthsplitterCast extends CastArt {
  plan(random) {
    const { cracks, reach, embers, spikes } = this.settings;
    this.cracks = Array.from({ length: cracks }, (_, index) => {
      const angle = ((index + random.range(0.1, 0.9)) / cracks) * TAU;
      const length = reach * random.range(0.6, 1);
      return LightningBolt.path({ x: 0, y: 0 }, { x: Math.cos(angle) * length, y: Math.sin(angle) * length }, random, 0.16, 3);
    });
    this.embers = Array.from({ length: embers }, () => ({ angle: random.range(0, TAU), reach: random.range(60, 150), at: random.range(0, 0.5), size: random.range(3, 7) }));
    this.spikes = Array.from({ length: spikes }, (_, index) => ({ lean: ((index + 0.5) / spikes - 0.5) * 1.5 + random.range(-0.06, 0.06), reach: random.range(0.6, 1) }));
  }

  lift(share) {
    return this.settings.jump * Math.sin(Math.PI * Easing.clamp01(share) ** 1.4);
  }

  renderUnder(ctx, share) {
    ctx.save();
    ctx.lineJoin = 'round';
    for (const [color, width] of [[this.colors.dark, 9], [this.colors.mid, 4], [this.colors.core, 1.5]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      this.cracks.forEach((points) => {
        const shown = Math.ceil(points.length * Easing.out(share));
        if (shown < 2) return;
        ctx.beginPath();
        points.slice(0, shown).forEach((point) => ctx.lineTo(point.x, point.y));
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  renderOver(ctx, share) {
    const lift = this.lift(share);
    ctx.save();
    ctx.translate(0, -lift);
    this.embers.forEach(({ angle, reach, at, size }) => {
      const come = Easing.clamp01((share - at) / 0.5);
      if (come <= 0 || come >= 1) return;
      const distance = reach * (1 - Easing.in(come));
      ctx.globalAlpha = Math.sin(come * Math.PI);
      ctx.fillStyle = come > 0.5 ? this.colors.core : this.colors.mid;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * (distance + size * 5), Math.sin(angle) * (distance + size * 5));
      ctx.lineTo(Math.cos(angle + 0.09) * distance, Math.sin(angle + 0.09) * distance);
      ctx.lineTo(Math.cos(angle - 0.09) * distance, Math.sin(angle - 0.09) * distance);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  renderRelease(ctx, share) {
    const { reach } = this.settings;
    ctx.save();
    ctx.rotate(this.player.aimAngle);
    ctx.globalAlpha = 1 - share;
    for (const [color, size] of [[this.colors.deep, 1], [this.colors.mid, 0.75], [this.colors.core, 0.45]]) {
      ctx.fillStyle = color;
      this.spikes.forEach(({ lean, reach: far }) => {
        const near = 24 + 50 * Easing.out(share);
        const tip = near + reach * 1.2 * far * size * Easing.out(Math.min(1, share * 2));
        ctx.beginPath();
        ctx.moveTo(Math.cos(lean - 0.07) * near, Math.sin(lean - 0.07) * near);
        ctx.lineTo(Math.cos(lean) * tip, Math.sin(lean) * tip);
        ctx.lineTo(Math.cos(lean + 0.07) * near, Math.sin(lean + 0.07) * near);
        ctx.closePath();
        ctx.fill();
      });
    }
    ctx.restore();
  }
}
