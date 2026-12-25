import { Easing } from '../Easing.js';
import { Ribbon } from '../ultimates/Ribbon.js';
import { CastArt } from './CastArt.js';

const TAU = Math.PI * 2;

export class TradeCast extends CastArt {
  plan(random) {
    const { motes } = this.settings;
    const { x, y, beasts } = this.player;
    const bear = beasts.boost.merged ? null : beasts.guardian;
    this.from = { x, y };
    this.gap = bear ? { x: bear.x - x, y: bear.y - y } : { x: Math.cos(this.angle) * 160, y: Math.sin(this.angle) * 160 };
    this.motes = Array.from({ length: motes }, (_, index) => ({ turn: (index / motes) * TAU, far: random.range(0.55, 1.1), at: random.range(0, 0.4), size: random.range(3, 6) }));
  }

  renderRing(ctx, x, y, share, turn) {
    const { reach } = this.settings;
    const open = Easing.outBack(Easing.clamp01(share * 1.8), 1.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.strokeStyle = this.colors.mid;
    ctx.lineWidth = 5;
    for (const start of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(0, 0, reach * 0.55 * open, start, start + 2.5);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, reach * 0.42 * open, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  renderUnder(ctx, share) {
    this.renderRing(ctx, 0, 0, share, share * 5);
    this.renderRing(ctx, this.gap.x, this.gap.y, share, -share * 5);
  }

  renderOver(ctx, share) {
    const { x, y } = this.gap;
    const length = Math.hypot(x, y) || 1;
    for (const side of [-1, 1]) {
      const bend = { x: (-y / length) * side * 70, y: (x / length) * side * 70 };
      const point = (t) => ({ x: x * t + bend.x * Math.sin(t * Math.PI), y: y * t + bend.y * Math.sin(t * Math.PI) });
      const head = Easing.out(Math.min(1, share * 1.5));
      Ribbon.render(ctx, side > 0 ? point : (t) => point(1 - t), { from: Easing.in(share) * 0.5, to: head, width: 13, colors: this.colors });
    }
    this.motes.forEach(({ turn, far, at, size }) => {
      const come = Easing.clamp01((share - at) / 0.6);
      if (come <= 0 || come >= 1) return;
      const distance = this.settings.reach * far * (1 - Easing.in(come));
      ctx.fillStyle = come > 0.5 ? this.colors.core : this.colors.mid;
      ctx.beginPath();
      ctx.arc(Math.cos(turn + share * 4) * distance, Math.sin(turn + share * 4) * distance, size * Math.sin(come * Math.PI), 0, TAU);
      ctx.fill();
    });
  }

  renderRelease(ctx, share) {
    const { claws, reach } = this.settings;
    ctx.save();
    ctx.translate(this.from.x - this.player.x, this.from.y - this.player.y);
    ctx.rotate(this.angle - 0.5);
    for (let index = 0; index < claws; index++) {
      const side = (index - (claws - 1) / 2) * 26;
      const length = reach * (1.25 - Math.abs(side) * 0.006);
      const t = Easing.clamp01(share * 1.4 - index * 0.06);
      Ribbon.render(ctx, (at) => ({ x: -length + at * length * 2, y: side + Math.sin(at * Math.PI) * 18 }), { from: Easing.in(t), to: Easing.out(Math.min(1, t * 2.4)), width: 20 * (1 - share * 0.5), colors: this.colors, opacity: 1 - share ** 2 });
    }
    ctx.restore();
  }
}
