import { Easing } from '../Easing.js';
import { Ribbon } from '../ultimates/Ribbon.js';
import { CastArt } from './CastArt.js';

const TAU = Math.PI * 2;

export class GaleCast extends CastArt {
  plan(random) {
    const { ribbons, reach } = this.settings;
    this.ribbons = Array.from({ length: ribbons }, (_, index) => ({ turn: (index / ribbons) * TAU + random.range(-0.2, 0.2), reach: reach * random.range(0.8, 1.15), flat: random.range(0.45, 0.95) }));
    this.from = { x: this.player.x, y: this.player.y };
  }

  renderSpiral(ctx, share, back) {
    this.ribbons.filter((_, index) => (index % 2 === 0) === back).forEach(({ turn, reach, flat }) => {
      const size = reach * (1 - 0.72 * Easing.in(share));
      const spin = turn + share * 7;
      Ribbon.render(ctx, (t) => ({ x: Math.cos(spin + t * 2.6) * size * (0.7 + t * 0.4), y: Math.sin(spin + t * 2.6) * size * flat * (0.7 + t * 0.4) }), {
        from: 0, to: Easing.out(Math.min(1, share * 2.2)), width: 15, colors: this.colors, opacity: 0.9,
      });
    });
  }

  renderUnder(ctx, share) {
    this.renderSpiral(ctx, share, true);
  }

  renderOver(ctx, share) {
    this.renderSpiral(ctx, share, false);
  }

  renderRelease(ctx, share) {
    const back = { x: this.from.x - this.player.x, y: this.from.y - this.player.y };
    const length = Math.hypot(back.x, back.y) || 1;
    const side = { x: -back.y / length, y: back.x / length };
    this.settings.trails.forEach(({ offset, width }) => {
      const shift = offset * (1 + Easing.out(share) * 0.6);
      Ribbon.line(ctx, { x: back.x + side.x * shift, y: back.y + side.y * shift }, { x: side.x * shift * 0.3, y: side.y * shift * 0.3 }, { width: width * (1 - share), colors: this.colors, opacity: 1 - share ** 2 });
    });
  }
}
