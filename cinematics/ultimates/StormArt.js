import { Easing } from '../Easing.js';
import { Ribbon } from './Ribbon.js';
import { UltimateArt } from './UltimateArt.js';

const TAU = Math.PI * 2;

export class StormArt extends UltimateArt {
  traceMark(ctx, size) {
    for (const turn of [0.5, Math.PI - 0.5]) {
      const point = (along, across) => [Math.cos(turn) * along - Math.sin(turn) * across, Math.sin(turn) * along + Math.cos(turn) * across];
      ctx.moveTo(...point(-size * 1.3, 0));
      ctx.quadraticCurveTo(...point(0, size * 0.42), ...point(size * 1.3, 0));
      ctx.quadraticCurveTo(...point(0, size * 0.12), ...point(-size * 1.3, 0));
      ctx.closePath();
    }
  }

  renderGround(ctx, share) {
    const { x, y } = this.ultimate.center;
    const { arms } = this.settings.art;
    const { radius } = this.settings;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(share * 5);
    for (let index = 0; index < arms; index++) {
      const base = (index / arms) * TAU;
      Ribbon.render(ctx, (t) => ({ x: Math.cos(base + t * 2.4) * radius * (1 - t * 0.85), y: Math.sin(base + t * 2.4) * radius * (1 - t * 0.85) }), {
        from: 0, to: 1, width: 30, colors: this.colors, opacity: 0.4 * Math.min(1, share * 3),
      });
    }
    ctx.restore();
  }

  cut(ctx, turn, share, width, opacity) {
    const { x, y } = this.ultimate.center;
    const reach = this.settings.radius * 1.7;
    const dx = Math.cos(turn) * reach;
    const dy = Math.sin(turn) * reach;
    Ribbon.line(ctx, { x: x - dx, y: y - dy }, { x: x + dx, y: y + dy }, { share, width, colors: this.colors, opacity });
  }

  renderStrikes(ctx, share) {
    this.renderRibbons(ctx, share);
    const { dashes } = this.settings.art;
    dashes.forEach(({ at, turn }) => {
      const age = (share - at) / 0.2;
      if (age > 0 && age < 1) this.cut(ctx, turn, Easing.out(Math.min(1, age * 2)), 16 * (1 - age), 1);
    });
  }

  renderFinish(ctx, age) {
    const { burstLife } = this.settings.art;
    const fade = Math.max(0, 1 - age / burstLife);
    this.cut(ctx, 0.5, Easing.out(Easing.clamp01(age / 0.07)), 90 * fade, Math.min(1, fade * 2));
    this.cut(ctx, Math.PI - 0.5, Easing.out(Easing.clamp01((age - 0.05) / 0.07)), 90 * fade, Math.min(1, fade * 2));
    this.renderBurst(ctx, age, this.settings.radius);
  }
}
