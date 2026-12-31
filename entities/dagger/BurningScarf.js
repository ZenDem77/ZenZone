import { ClothStrip } from '../katana/ClothStrip.js';
import { FlameTongue } from './FlameTongue.js';

const ENDING = 0.04;
const FLAMES = [{ wide: 0.3, later: 0 }, { wide: 0.17, later: 1 }];
const SIDES = [[1, 0.95], [-1, 0.7]];

export class BurningScarf extends ClothStrip {
  widthAt(share) {
    const { burn } = this.settings;
    const width = super.widthAt(share);
    const from = 1 - burn;
    if (burn === 0 || share <= from) return width;
    return width * (1 - (share - from) / (burn + ENDING)) ** 0.75;
  }

  still(dx, dy) {
    return Object.assign(Object.create(BurningScarf.prototype), super.still(dx, dy));
  }

  render(ctx, { flash = null, ink = this.settings.ink, clock = 0 } = {}) {
    if (!this.points) return;
    const { settings } = this;
    this.settings = { ...settings, ink };
    super.render(ctx, { flash });
    this.settings = settings;
    if (!flash && settings.burn > 0) this.renderFlames(ctx, clock);
  }

  renderFlames(ctx, clock) {
    const { burn, flames, length, width } = this.settings;
    const { points } = this;
    const last = points.length - 1;
    FLAMES.forEach(({ wide, later }, index) => {
      const at = Math.min(last - 1, Math.max(1, Math.round(last * (1 - burn)) - 1 + later));
      const point = points[at];
      const before = points[at - 1];
      const after = points[Math.min(last, at + 2)];
      const direction = Math.atan2(after.y - before.y, after.x - before.x);
      ctx.fillStyle = flames[index];
      ctx.beginPath();
      for (const [side, reach] of SIDES) {
        const off = side * wide * width[1] * 0.6;
        FlameTongue.trace(ctx, { x: point.x - Math.sin(direction) * off, y: point.y + Math.cos(direction) * off, direction: direction + side * 0.05, length: length * burn * reach, width: width[1] * wide, phase: index * 2 + side, rate: 5.4, sway: 0.7 }, clock);
      }
      ctx.fill();
    });
  }
}
