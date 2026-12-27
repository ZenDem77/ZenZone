import { BANDAGE_DRIFT } from '../../data/reaper/scroll.js';
import { PageDrift } from '../katana/PageDrift.js';

const TAU = Math.PI * 2;

export class BandageDrift extends PageDrift {
  get tones() {
    return BANDAGE_DRIFT.colors;
  }

  edge(share, side) {
    const { long, wide, waves, sway, rate } = BANDAGE_DRIFT.strip;
    const loose = Math.sin(share * waves * TAU + this.age * rate) * sway * (0.35 + share);
    const curl = 1 - 0.28 * Math.sin(share * waves * TAU + this.age * rate + 1.2);
    return { x: loose + side * (wide / 2) * curl, y: (share - 0.5) * long };
  }

  renderSheet(ctx, half, open) {
    const { steps } = BANDAGE_DRIFT.strip;
    const { cloth, ink, shade, stain } = BANDAGE_DRIFT.colors;
    const last = Math.max(2, Math.round(steps * open));
    const along = (side) => Array.from({ length: last + 1 }, (_, index) => this.edge(index / steps, side));
    const [left, right] = [along(-1), along(1)];
    ctx.beginPath();
    [...left, ...right.reverse()].forEach(({ x, y }, index) => ctx[index ? 'lineTo' : 'moveTo'](x, y));
    ctx.closePath();
    ctx.fillStyle = cloth;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.fill();
    ctx.stroke();
    this.renderNotes(ctx, last / steps, { shade, stain, steps });
  }

  renderNotes(ctx, shown, { shade, stain }) {
    ctx.lineCap = 'round';
    for (const [share, color, width] of [[0.14, shade, 1.1], [0.27, stain, 2], [0.37, stain, 1.6], [0.48, shade, 1.1], [0.6, stain, 2], [0.71, stain, 1.6], [0.86, shade, 1.1]]) {
      if (share > shown) continue;
      const [from, to] = [this.edge(share, -0.62), this.edge(share + 0.025, 0.62)];
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
  }
}
