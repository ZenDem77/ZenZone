import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { BeastMarks } from './BeastMarks.js';
import { UltimateArt } from './UltimateArt.js';

const TAU = Math.PI * 2;

export class MountainArt extends UltimateArt {
  constructor(ultimate) {
    super(ultimate);
    const { seed, rocks, cracks } = this.settings.art;
    const random = new SeededRandom(seed + 1);
    this.rocks = Array.from({ length: rocks }, (_, index) => ({ angle: (index / rocks) * TAU + random.range(-0.1, 0.1), reach: random.range(0.5, 1.15), size: random.range(9, 26), turn: random.range(0, TAU), hop: random.range(50, 170) }));
    this.cracks = Array.from({ length: cracks }, (_, index) => {
      const angle = (index / cracks) * TAU + random.range(-0.18, 0.18);
      return Array.from({ length: 6 }, (__, step) => ({ angle: angle + (step ? random.range(-0.14, 0.14) : 0), at: step / 5 }));
    });
  }

  traceMark(ctx, size) {
    BeastMarks.paw(ctx, size * 1.05);
  }

  renderShadow(ctx, share) {
    const { x, y } = this.ultimate.center;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = this.colors.dark;
    ctx.globalAlpha = 0.75 * share;
    ctx.beginPath();
    BeastMarks.paw(ctx, this.settings.art.paw * (1.7 - 0.6 * share));
    ctx.fill();
    ctx.restore();
  }

  renderCracks(ctx, reach, opacity) {
    const { x, y } = this.ultimate.center;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity;
    ctx.lineJoin = 'round';
    for (const [color, width] of [[this.colors.dark, 18], [this.colors.mid, 7], [this.colors.core, 2.5]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      this.cracks.forEach((crack) => crack.forEach(({ angle, at }, step) => ctx[step ? 'lineTo' : 'moveTo'](Math.cos(angle) * at * reach, Math.sin(angle) * at * reach)));
      ctx.stroke();
    }
    ctx.restore();
  }

  renderPaw(ctx, lift, opacity) {
    if (opacity <= 0) return;
    const { x, y } = this.ultimate.center;
    const { paw } = this.settings.art;
    ctx.save();
    ctx.translate(x, y - lift);
    ctx.globalAlpha = opacity;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    BeastMarks.paw(ctx, paw * (1 + lift * 0.0004));
    ctx.strokeStyle = this.colors.core;
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.fillStyle = this.colors.ink;
    ctx.fill();
    ctx.strokeStyle = this.colors.mid;
    ctx.lineWidth = 5;
    ctx.beginPath();
    BeastMarks.paw(ctx, paw * 0.86);
    ctx.stroke();
    ctx.restore();
  }

  renderGround(ctx, share) {
    this.renderShadow(ctx, share);
  }

  renderStrikes(ctx, share) {
    this.renderRibbons(ctx, share);
    const drop = (share - 0.55) / 0.45;
    if (drop > 0) this.renderPaw(ctx, this.settings.art.fall * (1 - Easing.in(drop)), Math.min(1, drop * 4));
  }

  renderFinish(ctx, age) {
    const { burstLife } = this.settings.art;
    const { radius } = this.settings;
    const t = Easing.clamp01(age / burstLife);
    if (t >= 1) return;
    const { x, y } = this.ultimate.center;
    this.renderCracks(ctx, radius * 1.1 * Easing.out(Math.min(1, t * 4)), Math.min(1, (1 - t) * 1.8));
    this.renderPaw(ctx, 0, 1 - t * 1.4);
    this.renderBurst(ctx, age, radius * 1.1);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = this.colors.deep;
    ctx.strokeStyle = this.colors.dark;
    ctx.lineWidth = 3;
    this.rocks.forEach(({ angle, reach, size, turn, hop }) => {
      const far = radius * reach * Easing.out(t);
      ctx.save();
      ctx.globalAlpha = 1 - t ** 3;
      ctx.translate(Math.cos(angle) * far, Math.sin(angle) * far - Math.sin(t * Math.PI) * hop);
      ctx.rotate(turn + t * 7);
      ctx.beginPath();
      [[1, 0.1], [0.3, 0.9], [-0.8, 0.6], [-1, -0.3], [0, -0.9]].forEach(([dx, dy]) => ctx.lineTo(dx * size, dy * size));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }
}
