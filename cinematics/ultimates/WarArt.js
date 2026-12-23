import { CONFIG } from '../../data/config.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { UltimateArt } from './UltimateArt.js';

const TAU = Math.PI * 2;

export class WarArt extends UltimateArt {
  constructor(ultimate) {
    super(ultimate);
    const random = new SeededRandom(this.settings.art.seed + 1);
    const { cracks, crackSteps } = this.settings.art;
    this.cracks = Array.from({ length: cracks }, (_, index) => {
      const angle = (index / cracks) * TAU + random.range(-0.2, 0.2);
      return Array.from({ length: crackSteps + 1 }, (_, step) => ({ angle: angle + (step ? random.range(-0.16, 0.16) : 0), at: step / crackSteps }));
    });
    this.split = Array.from({ length: 13 }, (_, index) => ({ at: index / 12, side: index % 2 === 0 ? random.range(-1, -0.2) : random.range(0.2, 1) }));
  }

  traceMark(ctx, size) {
    const width = size * 0.13;
    const points = this.split.map(({ at, side }) => [(at * 2 - 1) * size * 1.35, side * size * 0.16 - (at * 2 - 1) * size * 0.45]);
    points.forEach(([x, y], index) => ctx.lineTo(x, y - width * Math.sin((index / 12) * Math.PI)));
    [...points].reverse().forEach(([x, y], index) => ctx.lineTo(x, y + width * Math.sin((index / 12) * Math.PI)));
    ctx.closePath();
  }

  renderCracks(ctx, reach, width, opacity) {
    const { x, y } = this.ultimate.center;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const [color, scale] of [[this.colors.dark, 1], [this.colors.mid, 0.5], [this.colors.core, 0.18]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * scale;
      ctx.beginPath();
      for (const crack of this.cracks) crack.forEach(({ angle, at }, step) => (step === 0 ? ctx.moveTo(0, 0) : ctx.lineTo(Math.cos(angle) * at * reach, Math.sin(angle) * at * reach)));
      ctx.stroke();
    }
    ctx.restore();
  }

  playerLift(share) {
    const { leapFrom, leapHeight } = this.settings.art;
    const t = Easing.clamp01((share - leapFrom) / (1 - leapFrom));
    return leapHeight * (t < 0.6 ? Easing.out(t / 0.6) : 1 - Easing.in((t - 0.6) / 0.4));
  }

  renderGround(ctx, share) {
    this.renderCracks(ctx, this.settings.radius * 0.45 * share, 10, 0.8);
  }

  renderFinish(ctx, age) {
    const { burstLife } = this.settings.art;
    const fade = Math.max(0, 1 - age / burstLife);
    this.renderCracks(ctx, this.settings.radius * Easing.out(Easing.clamp01(age / 0.14)), 26, Math.min(1, fade * 1.6));
    this.renderBurst(ctx, age, this.settings.radius);
  }

  renderScreen(ctx, age) {
    const { splitLife, splitShift } = this.settings.art;
    if (age < 0 || age >= splitLife) return;
    const { width, height } = CONFIG.canvas;
    const shift = splitShift * (1 - Easing.in(age / splitLife));
    const line = this.split.map(({ at, side }) => [at * (width + 200) - 100, height * (0.74 - at * 0.48) + side * 26]);
    const { canvas } = ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    line.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(width + 100, height + 100);
    ctx.lineTo(-100, height + 100);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    ctx.drawImage(canvas, shift, shift * 0.6);
    ctx.restore();
    ctx.lineJoin = 'miter';
    for (const [color, scale] of [[this.colors.mid, 1], [this.colors.core, 0.45]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = shift * scale;
      ctx.beginPath();
      line.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.stroke();
    }
    ctx.restore();
  }
}
