import { SeededRandom } from '../../../render/SeededRandom.js';
import { WIPE } from '../../../data/worldEnd/wipe.js';
import { ScreenFit } from '../../../systems/ScreenFit.js';

const TAU = Math.PI * 2;

export class RockWipe {
  constructor() {
    const random = new SeededRandom(WIPE.seed);
    this.corners = Array.from({ length: WIPE.corners }, (_, index) => {
      const angle = ((index + random.range(-0.3, 0.3)) / WIPE.corners) * TAU;
      const reach = WIPE.radius * random.range(0.86, 1.12);
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
    });
    this.facets = Array.from({ length: WIPE.facets }, () => ({ from: random.int(0, WIPE.corners - 1), x: random.range(-0.4, 0.4) * WIPE.radius, y: random.range(-0.4, 0.4) * WIPE.radius, tone: random.int(0, WIPE.tones.length - 1) }));
  }

  trace(ctx) {
    ctx.beginPath();
    this.corners.forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.closePath();
  }

  render(ctx, time) {
    const share = (time - WIPE.at) / WIPE.half;
    if (Math.abs(share) >= 1) return;
    const { corners } = this;
    ctx.save();
    ctx.translate(ScreenFit.middle + share * WIPE.travel[0], 360 + share * WIPE.travel[1]);
    ctx.rotate(share * WIPE.turn);
    this.trace(ctx);
    ctx.fillStyle = WIPE.color;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const { from, x, y, tone } of this.facets) {
      const a = corners[from];
      const b = corners[(from + 1) % corners.length];
      ctx.fillStyle = WIPE.tones[tone];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(x, y);
      ctx.fill();
    }
    ctx.restore();
    this.trace(ctx);
    ctx.shadowColor = WIPE.edge;
    ctx.shadowBlur = 40;
    ctx.strokeStyle = WIPE.edge;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.restore();
  }
}
