import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { MageMarks } from './MageMarks.js';
import { UltimateArt } from './UltimateArt.js';

const TAU = Math.PI * 2;

export class CinderArt extends UltimateArt {
  constructor(ultimate) {
    super(ultimate);
    const { seed, rocks, cracks, pebbles } = this.settings.art;
    const random = new SeededRandom(seed + 1);
    this.outline = Array.from({ length: 13 }, (_, index) => ({ angle: (index / 13) * TAU, far: random.range(0.86, 1.1) }));
    this.seams = Array.from({ length: 7 }, (_, index) => {
      const angle = (index / 7) * TAU + random.range(-0.2, 0.2);
      return Array.from({ length: 4 }, (__, step) => ({ angle: angle + random.range(-0.24, 0.24) * step, far: 0.16 + step * 0.24 }));
    });
    this.tails = Array.from({ length: 9 }, (_, index) => ({ side: ((index + 0.5) / 9 - 0.5) * 1.7, length: random.range(1.8, 3.6), width: random.range(0.24, 0.42) }));
    this.pebbles = Array.from({ length: pebbles }, (_, index) => ({ at: (index / pebbles) * 0.6, angle: random.range(0, TAU), far: Math.sqrt(random.range(0.02, 1)) * 0.86, size: random.range(16, 30) }));
    this.rocks = Array.from({ length: rocks }, (_, index) => ({ angle: (index / rocks) * TAU + random.range(-0.1, 0.1), reach: random.range(0.5, 1.15), size: random.range(8, 24), turn: random.range(0, TAU), hop: random.range(50, 170), hot: index % 3 === 0 }));
    this.cracks = Array.from({ length: cracks }, (_, index) => {
      const angle = (index / cracks) * TAU + random.range(-0.18, 0.18);
      return Array.from({ length: 6 }, (__, step) => ({ angle: angle + (step ? random.range(-0.14, 0.14) : 0), at: step / 5 }));
    });
  }

  traceMark(ctx, size) {
    MageMarks.star(ctx, size * 1.05);
  }

  atCenter(ctx, draw) {
    const { x, y } = this.ultimate.center;
    ctx.save();
    ctx.translate(x, y);
    draw();
    ctx.restore();
  }

  renderGround(ctx, share) {
    const { radius } = this.settings;
    this.atCenter(ctx, () => {
      ctx.globalAlpha = 0.7 * share;
      ctx.fillStyle = this.colors.dark;
      ctx.beginPath();
      ctx.arc(0, 0, radius * (0.25 + 0.55 * share), 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.34 * share;
      ctx.fillStyle = this.colors.deep;
      ctx.beginPath();
      ctx.arc(0, 0, radius * (0.1 + 0.34 * share), 0, TAU);
      ctx.fill();
    });
  }

  renderCracks(ctx, reach, opacity) {
    this.atCenter(ctx, () => {
      ctx.globalAlpha = opacity;
      ctx.lineJoin = 'round';
      for (const [color, width] of [[this.colors.dark, 18], [this.colors.deep, 9], [this.colors.core, 3]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        this.cracks.forEach((crack) => crack.forEach(({ angle, at }, step) => ctx[step ? 'lineTo' : 'moveTo'](Math.cos(angle) * at * reach, Math.sin(angle) * at * reach)));
        ctx.stroke();
      }
    });
  }

  renderPebbles(ctx, share) {
    const { pebbleLife, lean } = this.settings.art;
    const { radius } = this.settings;
    this.pebbles.forEach(({ at, angle, far, size }) => {
      const t = (share - at) / pebbleLife;
      if (t <= 0 || t >= 1) return;
      const x = Math.cos(angle) * far * radius;
      const y = Math.sin(angle) * far * radius;
      const fall = Easing.clamp01(t / 0.55);
      const after = Easing.clamp01((t - 0.55) / 0.45);
      if (after <= 0) {
        const px = x + lean * 0.6 * (1 - fall);
        const py = y - 560 * (1 - fall);
        for (const [color, wide] of [[this.colors.deep, 1], [this.colors.mid, 0.62], [this.colors.core, 0.3]]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(px + lean * 0.3, py - 280);
          ctx.lineTo(px + size * wide, py);
          ctx.arc(px, py, size * wide, 0, Math.PI);
          ctx.fill();
        }
        return;
      }
      ctx.globalAlpha = 1 - after;
      ctx.strokeStyle = this.colors.core;
      ctx.lineWidth = 9 * (1 - after);
      ctx.beginPath();
      ctx.arc(x, y, 14 + 78 * Easing.out(after), 0, TAU);
      ctx.stroke();
      ctx.fillStyle = this.colors.mid;
      ctx.beginPath();
      for (let index = 0; index < 7; index++) {
        const turn = (index / 7) * TAU + at * 9;
        const near = 10 + 40 * after;
        ctx.moveTo(x + Math.cos(turn - 0.2) * near, y + Math.sin(turn - 0.2) * near);
        ctx.lineTo(x + Math.cos(turn) * (near + 46), y + Math.sin(turn) * (near + 46));
        ctx.lineTo(x + Math.cos(turn + 0.2) * near, y + Math.sin(turn + 0.2) * near);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  renderMeteor(ctx, away, opacity, glow) {
    if (opacity <= 0) return;
    const { meteor, lean, fall } = this.settings.art;
    const heading = Math.atan2(-fall, lean);
    ctx.save();
    ctx.translate(lean * away, -fall * away);
    ctx.globalAlpha = opacity;
    ctx.save();
    ctx.rotate(heading);
    for (const [color, wide, long] of [[this.colors.deep, 1.2, 1], [this.colors.mid, 0.85, 0.8], [this.colors.core, 0.4, 0.55]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      this.tails.forEach(({ side, length, width }) => {
        const y = side * meteor * 0.6;
        ctx.moveTo(0, y - width * meteor * wide);
        ctx.quadraticCurveTo(meteor * length * long * 0.5, y - width * meteor * wide * 0.6, meteor * length * long, y * 0.7);
        ctx.quadraticCurveTo(meteor * length * long * 0.5, y + width * meteor * wide * 0.6, 0, y + width * meteor * wide);
      });
      ctx.fill();
    }
    ctx.restore();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    this.outline.forEach(({ angle, far }) => ctx.lineTo(Math.cos(angle) * far * meteor, Math.sin(angle) * far * meteor));
    ctx.closePath();
    ctx.strokeStyle = this.colors.core;
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.fillStyle = this.colors.ink;
    ctx.fill();
    for (const [color, width] of [[this.colors.deep, 13], [this.colors.mid, 6], [this.colors.core, 2.5]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (0.5 + 0.7 * glow);
      ctx.beginPath();
      this.seams.forEach((seam) => seam.forEach(({ angle, far }, step) => ctx[step ? 'lineTo' : 'moveTo'](Math.cos(angle) * far * meteor, Math.sin(angle) * far * meteor)));
      ctx.stroke();
    }
    ctx.restore();
  }

  renderStrikes(ctx, share) {
    const drop = Easing.clamp01((share - 0.45) / 0.55);
    this.atCenter(ctx, () => {
      this.renderPebbles(ctx, share);
      if (drop > 0) this.renderMeteor(ctx, 1 - Easing.in(drop), Math.min(1, drop * 4), drop);
    });
  }

  renderFinish(ctx, age) {
    const { burstLife } = this.settings.art;
    const { radius } = this.settings;
    const t = Easing.clamp01(age / burstLife);
    if (t >= 1) return;
    this.renderCracks(ctx, radius * 1.1 * Easing.out(Math.min(1, t * 4)), Math.min(1, (1 - t) * 1.8));
    this.renderBurst(ctx, age, radius * 1.1);
    this.atCenter(ctx, () => {
      for (const [color, size] of [[this.colors.deep, 0.62], [this.colors.mid, 0.46], [this.colors.core, 0.26]]) {
        ctx.globalAlpha = (1 - t) ** 1.4;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, radius * size * Easing.out(Math.min(1, t * 3)) * (1 - t * 0.5), 0, TAU);
        ctx.fill();
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = this.colors.dark;
      this.rocks.forEach(({ angle, reach, size, turn, hop, hot }) => {
        const far = radius * reach * Easing.out(t);
        ctx.save();
        ctx.globalAlpha = 1 - t ** 3;
        ctx.fillStyle = hot ? this.colors.mid : this.colors.ink;
        ctx.translate(Math.cos(angle) * far, Math.sin(angle) * far - Math.sin(t * Math.PI) * hop);
        ctx.rotate(turn + t * 7);
        ctx.beginPath();
        [[1, 0.1], [0.3, 0.9], [-0.8, 0.6], [-1, -0.3], [0, -0.9]].forEach(([dx, dy]) => ctx.lineTo(dx * size, dy * size));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    });
  }
}
