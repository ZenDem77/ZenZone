import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { Ribbon } from './Ribbon.js';
import { UltimateArt } from './UltimateArt.js';

const TAU = Math.PI * 2;

export class AstralArt extends UltimateArt {
  constructor(ultimate) {
    super(ultimate);
    const random = new SeededRandom(this.settings.art.seed + 1);
    this.stars = Array.from({ length: this.settings.art.stars }, () => ({ angle: random.range(0, TAU), distance: random.range(160, 460), delay: random.range(0, 0.45), size: random.range(4, 11) }));
  }

  get direction() {
    return { x: Math.cos(this.ultimate.angle), y: Math.sin(this.ultimate.angle) };
  }

  get focus() {
    const { origin } = this.ultimate;
    const { x, y } = this.direction;
    return { x: origin.x + x * this.settings.art.lead, y: origin.y + y * this.settings.art.lead };
  }

  traceMark(ctx, size) {
    const slim = size * 0.03;
    UltimateArt.traceStar(ctx, Array.from({ length: 8 }, (_, index) => [(index / 8) * TAU, index % 4 === 0 ? size * 1.3 : index % 2 === 0 ? size * 0.8 : size * 0.3]), slim * 3);
  }

  starAt(ctx, x, y, size, opacity) {
    if (opacity <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = this.colors.core;
    ctx.beginPath();
    UltimateArt.traceStar(ctx, [0, 1, 2, 3].map((index) => [(index / 4) * TAU, size]), size * 0.12);
    ctx.fill();
    ctx.restore();
  }

  muzzle() {
    const { origin } = this.ultimate;
    return { x: origin.x + this.direction.x * 46, y: origin.y + this.direction.y * 46 };
  }

  renderStrikes(ctx, share) {
    const point = this.muzzle();
    for (const star of this.stars) {
      const t = Easing.clamp01((share - star.delay) / 0.45);
      if (t <= 0 || t >= 1) continue;
      const at = (progress) => {
        const angle = star.angle + progress * 2.2;
        const distance = star.distance * (1 - Easing.in(progress));
        return { x: point.x + Math.cos(angle) * distance, y: point.y + Math.sin(angle) * distance };
      };
      Ribbon.render(ctx, at, { from: Math.max(0, t - 0.25), to: t, width: star.size, colors: this.colors, steps: 10 });
      const head = at(t);
      this.starAt(ctx, head.x, head.y, star.size * 1.6, 1);
    }
    GlowDisc.render(ctx, point.x, point.y, 130 * share, this.colors.mid, 0.8);
    this.starAt(ctx, point.x, point.y, 34 + 90 * Math.sin(Math.min(1, share * 1.1) * Math.PI), share);
    const { x, y } = this.direction;
    const { length } = this.settings;
    ctx.save();
    ctx.globalAlpha = 0.6 * share;
    ctx.strokeStyle = this.colors.core;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x + x * length * Easing.in(share), point.y + y * length * Easing.in(share));
    ctx.stroke();
    ctx.restore();
  }

  renderFinish(ctx, age) {
    const { burstLife } = this.settings.art;
    const { width, length } = this.settings;
    const point = this.muzzle();
    const fade = Math.max(0, 1 - age / burstLife);
    const flown = Easing.out(Easing.clamp01(age / 0.1));
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(this.ultimate.angle);
    for (const [color, scale, opacity] of [[this.colors.deep, 1.5, 0.35], [this.colors.mid, 1, 0.85], [this.colors.core, 0.55, 1]]) {
      const half = (width / 2) * scale * fade ** 1.5;
      ctx.globalAlpha = opacity * Math.min(1, fade * 2);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(length * 0.08, -half, length * 0.2 * flown, -half);
      ctx.lineTo(length * flown, -half * 0.8);
      ctx.lineTo(length * flown + width, 0);
      ctx.lineTo(length * flown, half * 0.8);
      ctx.lineTo(length * 0.2 * flown, half);
      ctx.quadraticCurveTo(length * 0.08, half, 0, 0);
      ctx.fill();
    }
    ctx.restore();
    this.ultimate.targets.forEach((enemy) => this.starAt(ctx, enemy.x, enemy.y, enemy.radius * 3.2 * (0.5 + fade), fade));
    this.starAt(ctx, point.x, point.y, 150 * fade, fade);
  }
}
