import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { Ribbon } from './Ribbon.js';

const TAU = Math.PI * 2;

export class UltimateArt {
  constructor(ultimate) {
    this.ultimate = ultimate;
    this.settings = ultimate.settings;
    this.colors = ultimate.settings.colors;
    this.strikes = this.planStrikes(new SeededRandom(this.settings.art.seed));
  }

  planStrikes(random) {
    const { count, last, size } = this.settings.art.strikes;
    return Array.from({ length: count }, (_, index) => ({
      at: (index / count) * last,
      turn: random.range(0, TAU),
      tilt: random.range(-0.7, 0.7) + (index % 2) * Math.PI,
      rx: size * random.range(0.75, 1.15),
      ry: size * random.range(0.22, 0.5),
      x: random.range(-0.12, 0.12) * size,
      y: random.range(-0.12, 0.12) * size,
    }));
  }

  get focus() {
    return this.ultimate.center;
  }

  renderRibbons(ctx, share) {
    const { life, width, span } = this.settings.art.strikes;
    const { x, y } = this.ultimate.center;
    for (const strike of this.strikes) {
      const age = (share - strike.at) / life;
      if (age <= 0 || age >= 1) continue;
      const head = Easing.out(Math.min(1, age * 1.8));
      const tail = Easing.in(age);
      ctx.save();
      ctx.translate(x + strike.x, y + strike.y);
      ctx.rotate(strike.tilt);
      Ribbon.render(ctx, (t) => ({ x: Math.cos(strike.turn + t * span) * strike.rx, y: Math.sin(strike.turn + t * span) * strike.ry }), {
        from: tail, to: head, width, colors: this.colors, opacity: 1 - age ** 3,
      });
      ctx.restore();
    }
  }

  renderBurst(ctx, age, radius) {
    const { x, y } = this.ultimate.center;
    const { rays, burstLife } = this.settings.art;
    const t = age / burstLife;
    if (t < 0 || t >= 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = this.colors.core;
    ctx.lineWidth = 16 * (1 - t);
    ctx.beginPath();
    ctx.arc(0, 0, radius * Easing.out(t), 0, TAU);
    ctx.stroke();
    ctx.fillStyle = this.colors.mid;
    ctx.beginPath();
    for (let index = 0; index < rays; index++) {
      const angle = (index / rays) * TAU + (index % 3) * 0.11;
      const near = radius * (0.25 + 0.7 * Easing.out(t));
      const far = near + radius * (0.25 + (index % 4) * 0.12) * (1 - t);
      ctx.moveTo(Math.cos(angle - 0.025) * near, Math.sin(angle - 0.025) * near);
      ctx.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
      ctx.lineTo(Math.cos(angle + 0.025) * near, Math.sin(angle + 0.025) * near);
    }
    ctx.fill();
    ctx.restore();
  }

  get hidesPlayer() {
    return false;
  }

  poseFigure() {}

  renderGround() {}

  renderStrikes(ctx, share) {
    this.renderRibbons(ctx, share);
  }

  renderFinish() {}

  renderScreen() {}

  playerLift() {
    return 0;
  }

  traceMark() {}

  traceBeams(ctx, reach, width) {
    for (const angle of this.settings.art.beams) {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      for (const side of [1, -1]) {
        const near = width * 0.16 * side;
        const far = width * side;
        ctx.moveTo(-dy * near, dx * near);
        ctx.lineTo(dx * reach * side - dy * far, dy * reach * side + dx * far);
        ctx.lineTo(dx * reach * side + dy * far, dy * reach * side - dx * far);
        ctx.lineTo(dy * near, -dx * near);
        ctx.closePath();
      }
    }
  }

  static traceStar(ctx, points, inner) {
    points.forEach(([angle, reach], index) => {
      const next = points[(index + 1) % points.length][0];
      const between = angle + Math.atan2(Math.sin(next - angle), Math.cos(next - angle)) / 2;
      if (index === 0) ctx.moveTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
      const nextReach = points[(index + 1) % points.length][1];
      ctx.quadraticCurveTo(Math.cos(between) * inner, Math.sin(between) * inner, Math.cos(next) * nextReach, Math.sin(next) * nextReach);
    });
    ctx.closePath();
  }
}
