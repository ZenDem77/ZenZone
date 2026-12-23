import { Easing } from '../Easing.js';
import { CastArt } from './CastArt.js';

const TAU = Math.PI * 2;

export class AegisCast extends CastArt {
  hexagon(ctx, radius, turn = 0) {
    ctx.beginPath();
    for (let index = 0; index < 6; index++) ctx.lineTo(Math.cos(turn + (index / 6) * TAU) * radius, Math.sin(turn + (index / 6) * TAU) * radius);
    ctx.closePath();
  }

  renderUnder(ctx, share) {
    const { rings, reach } = this.settings;
    ctx.save();
    ctx.strokeStyle = this.colors.mid;
    for (let index = 0; index < rings; index++) {
      const open = Easing.out(Easing.clamp01(share * 1.6 - index * 0.2));
      ctx.globalAlpha = 0.7 * open;
      ctx.lineWidth = 4 - index;
      this.hexagon(ctx, reach * (0.55 + index * 0.25) * open, (index % 2 ? -1 : 1) * share * 1.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderOver(ctx, share) {
    const { plates, from, to, plate } = this.settings;
    ctx.save();
    ctx.lineJoin = 'round';
    for (let index = 0; index < plates; index++) {
      const come = Easing.clamp01(share * 1.5 - (index / plates) * 0.45);
      if (come <= 0) continue;
      const angle = (index / plates) * TAU + (1 - Easing.out(come)) * 1.6 - Math.PI / 2;
      const distance = to + (from - to) * (1 - Easing.in(come));
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(distance, 0);
      ctx.globalAlpha = Math.min(1, come * 3);
      this.hexagon(ctx, plate);
      ctx.fillStyle = this.colors.deep;
      ctx.fill();
      ctx.strokeStyle = come >= 1 ? this.colors.core : this.colors.mid;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      this.hexagon(ctx, plate * 0.45);
      ctx.fillStyle = this.colors.core;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  renderRelease(ctx, share) {
    const { to, reach } = this.settings;
    ctx.save();
    ctx.globalAlpha = 1 - share;
    ctx.strokeStyle = this.colors.core;
    ctx.lineWidth = 12 * (1 - share);
    this.hexagon(ctx, to + (reach - to) * Easing.out(share));
    ctx.stroke();
    ctx.restore();
  }
}
