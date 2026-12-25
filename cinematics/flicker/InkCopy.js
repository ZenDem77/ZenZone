import { InkContext } from '../../render/InkContext.js';
import { MoonGhost } from '../../effects/katana/MoonGhost.js';
import { KatanaFigure } from '../../entities/katana/KatanaFigure.js';
import { Easing } from '../Easing.js';

const STEP = 1 / 60;
const STEPS = 10;

export class InkCopy {
  constructor(player, { x, y, facing, move, at, slide }) {
    Object.assign(this, { facing, at, slide });
    this.pose = MoonGhost.caught(move);
    this.spot = { x, y, radius: player.radius };
    this.figure = new KatanaFigure();
    this.figure.wear(player.body.figure.id);
    for (let step = 0; step <= STEPS; step++) this.figure.update(STEP, this.back((1 - step / STEPS) ** 2), this.pose, facing, step * STEP);
  }

  back(share) {
    const { x, y, radius } = this.spot;
    return { x: x - Math.cos(this.facing) * this.slide * share, y: y - Math.sin(this.facing) * this.slide * share, radius };
  }

  paint(ctx, { paper, ink }) {
    this.figure.render(InkContext.wrap(ctx, { paper, ink }), this.spot, this.pose, this.facing, { color: paper, flash: paper });
  }

  render(ctx, time, draw, looks, ghosts, opacity = 1) {
    const age = time - this.at;
    if (age < 0) return;
    const left = 1 - Easing.out(Easing.clamp01(age / draw));
    const base = ctx.globalAlpha;
    for (let index = ghosts; index >= 0; index--) {
      const trail = index === 0 ? 0 : (index / ghosts) * left;
      if (index > 0 && trail < 0.04) continue;
      const { x, y } = this.back(Math.min(1, left * 0.5 + trail));
      ctx.save();
      ctx.globalAlpha = base * opacity * (index === 0 ? 1 : 0.34 * (1 - index / (ghosts + 1)));
      ctx.translate(x - this.spot.x, y - this.spot.y);
      this.paint(ctx, looks);
      ctx.restore();
    }
  }
}
