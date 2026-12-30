import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { Easing } from '../Easing.js';
import { Ribbon } from '../ultimates/Ribbon.js';
import { CastArt } from './CastArt.js';

export class ShackleCast extends CastArt {
  plan(random) {
    const { chains, smoke } = this.settings;
    this.chains = Array.from({ length: chains }, (_, index) => ({ side: index % 2 ? -1 : 1, start: random.range(1.7, 2.6), wide: random.range(0.82, 1.08), late: index * 0.1 }));
    this.smoke = Array.from({ length: smoke }, () => ({ angle: random.range(1.6, 4.7), far: random.range(0.5, 1.1), size: random.range(9, 20), late: random.range(0, 0.4) }));
    this.links = { color: this.colors.mid, ink: this.colors.dark };
  }

  get reach() {
    const { target } = this.player.lock;
    return target ? Math.hypot(target.x - this.player.x, target.y - this.player.y) : this.settings.reach * 2;
  }

  lift(share) {
    return 5 * Easing.out(share);
  }

  renderUnder(ctx, share) {
    const { reach } = this.settings;
    ctx.save();
    ctx.rotate(this.angle);
    ctx.fillStyle = this.colors.deep;
    this.smoke.forEach(({ angle, far, size, late }) => {
      const t = Easing.clamp01((share - late) / (1 - late));
      if (t <= 0) return;
      const distance = reach * far * (1.1 - 0.6 * t);
      ctx.globalAlpha = 0.5 * Math.sin(t * Math.PI);
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * distance, Math.sin(angle) * distance, size * 1.7, size * 0.7, angle, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  renderOver(ctx, share) {
    const { reach, links, size } = this.settings;
    ctx.save();
    ctx.rotate(this.angle);
    this.chains.forEach(({ side, start, wide, late }) => {
      const t = Easing.clamp01((share - late) / (1 - late));
      if (t <= 0) return;
      const turn = start * (1 - Easing.inOut(t)) + 0.16;
      const far = reach * wide * (0.5 + 0.5 * Easing.out(t));
      const pointAt = (at) => ({ x: Math.cos(side * (turn + 1.5 * (1 - at))) * far * (0.3 + 0.7 * at), y: Math.sin(side * (turn + 1.5 * (1 - at))) * far * (0.3 + 0.7 * at) });
      ChainLine.along(ctx, pointAt, links, size, this.links);
      this.blade(ctx, pointAt(1), side * (turn - Math.PI / 2 + (1 - Easing.inOut(t)) * 0.4) * 0.4);
    });
    ctx.restore();
  }

  blade(ctx, { x, y }, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (const [color, wide] of [[this.colors.dark, 9], [this.colors.core, 5]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(30 + wide, 0);
      ctx.quadraticCurveTo(12, -wide - 2, -4, -wide * 0.7);
      ctx.lineTo(-4, wide * 0.6);
      ctx.quadraticCurveTo(12, wide * 0.5, 30 + wide, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  renderRelease(ctx, share) {
    const { size } = this.settings;
    const out = Easing.out(Easing.clamp01(share * 2.4));
    const fade = 1 - Easing.in(share);
    if (fade <= 0) return;
    const { reach } = this;
    ctx.save();
    ctx.rotate(this.angle);
    ctx.globalAlpha = fade;
    Ribbon.line(ctx, { x: 10, y: 0 }, { x: reach, y: 0 }, { share: Math.max(0.02, out), width: 15 * fade, colors: this.colors, opacity: 0.8 });
    const wave = (1 - share) * 16;
    const pointAt = (t) => ({ x: 16 + (reach - 16) * out * t, y: Math.sin(t * 9 + share * 20) * wave * Math.sin(t * Math.PI) });
    ChainLine.along(ctx, pointAt, Math.max(6, Math.round((reach * out) / (size * 1.55))), size, this.links);
    this.blade(ctx, pointAt(1), 0);
    ctx.restore();
  }
}
