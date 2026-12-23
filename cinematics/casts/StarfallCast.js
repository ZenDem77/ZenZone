import { Easing } from '../Easing.js';
import { Ribbon } from '../ultimates/Ribbon.js';
import { CastArt } from './CastArt.js';

const TAU = Math.PI * 2;

export class StarfallCast extends CastArt {
  plan(random) {
    const { sparks, reach } = this.settings;
    this.sparks = Array.from({ length: sparks }, (_, index) => ({ angle: (index / sparks) * TAU + random.range(-0.2, 0.2), reach: reach * random.range(0.9, 1.5), at: random.range(0, 0.35) }));
  }

  star(ctx, radius) {
    ctx.beginPath();
    for (let index = 0; index <= 5; index++) ctx.lineTo(Math.cos(((index * 2) / 5) * TAU - Math.PI / 2) * radius, Math.sin(((index * 2) / 5) * TAU - Math.PI / 2) * radius);
    ctx.stroke();
  }

  renderUnder(ctx, share) {
    const { reach } = this.settings;
    const open = Easing.outBack(Easing.clamp01(share * 1.7), 1.6);
    ctx.save();
    ctx.rotate(share * 1.8);
    ctx.strokeStyle = this.colors.mid;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, reach * open, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, reach * 0.86 * open, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = this.colors.core;
    this.star(ctx, reach * 0.86 * open);
    ctx.restore();
  }

  renderOver(ctx, share) {
    this.sparks.forEach(({ angle, reach, at }) => {
      const come = Easing.clamp01((share - at) / 0.6);
      if (come <= 0 || come >= 1) return;
      const head = reach * (1 - Easing.in(come));
      const tail = head + 46 * Math.sin(come * Math.PI);
      const at2 = (distance) => ({ x: Math.cos(angle + distance * 0.004) * distance, y: Math.sin(angle + distance * 0.004) * distance });
      Ribbon.line(ctx, at2(tail), at2(head), { width: 9, colors: this.colors });
    });
    const glow = Easing.in(share);
    ctx.save();
    ctx.fillStyle = this.colors.core;
    ctx.rotate(share * 3);
    ctx.beginPath();
    for (let index = 0; index < 8; index++) {
      const radius = index % 2 ? 7 * glow : 46 * glow;
      ctx.lineTo(Math.cos((index / 8) * TAU) * radius, Math.sin((index / 8) * TAU) * radius);
    }
    ctx.closePath();
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.restore();
  }

  renderRelease(ctx, share) {
    const { beam, reach } = this.settings;
    const top = -beam.height * Easing.out(Math.min(1, share * 3));
    const bottom = -beam.height * Easing.in(share);
    if (bottom - top > 1) {
      ctx.save();
      for (const [color, width] of [[this.colors.deep, 1], [this.colors.mid, 0.6], [this.colors.core, 0.28]]) {
        const half = (beam.width * width * (1 - share)) / 2;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-half, bottom);
        ctx.lineTo(0, top);
        ctx.lineTo(half, bottom);
        ctx.lineTo(0, bottom + half);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = 1 - share;
    ctx.strokeStyle = this.colors.core;
    ctx.lineWidth = 8 * (1 - share);
    ctx.beginPath();
    ctx.arc(0, 0, reach * (0.4 + Easing.out(share)), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
