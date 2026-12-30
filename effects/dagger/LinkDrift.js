import { LINK_DRIFT } from '../../data/dagger/scroll.js';
import { PageDrift } from '../katana/PageDrift.js';

const TAU = Math.PI * 2;

export class LinkDrift extends PageDrift {
  get tones() {
    return LINK_DRIFT.colors;
  }

  renderSheet(ctx, half, open, shine) {
    const { size, line, colors } = LINK_DRIFT;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.62, size, 0, 0, TAU);
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = line.ink;
    ctx.stroke();
    ctx.strokeStyle = colors.steel;
    ctx.lineWidth = line.steel;
    ctx.stroke();
    ctx.globalAlpha *= shine;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.62, size, 0, -2.6, -0.4);
    ctx.strokeStyle = colors.shine;
    ctx.lineWidth = line.shine;
    ctx.stroke();
  }
}
