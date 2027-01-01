import { OLD_STAR } from '../../data/yori/oldStar.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;

export class SandWind {
  constructor() {
    const { seed, drift, storm, horizon } = OLD_STAR;
    const random = new SeededRandom(seed + 60);
    this.streaks = Array.from({ length: drift.count }, () => ({ x: random.range(-drift.span, drift.span), y: random.range(horizon + 50, drift.span), long: random.range(...drift.long), speed: random.range(...drift.speed), phase: random.next() * TAU }));
    this.clouds = Array.from({ length: storm.clouds.count }, (_, index) => ({ angle: ((index + random.next()) / storm.clouds.count) * TAU, reach: random.range(...storm.clouds.reach), size: random.range(...storm.clouds.size) }));
    this.arcs = Array.from({ length: storm.count }, (_, index) => {
      const share = (index + random.next()) / storm.count;
      return { reach: storm.reach[0] + (storm.reach[1] - storm.reach[0]) * share ** 1.4, angle: random.next() * TAU, long: random.range(...storm.long), width: random.range(...storm.width) * (0.5 + share), speed: random.range(...storm.speed) * (1.25 - share * 0.5), phase: random.next() * TAU };
    });
  }

  static some(list) {
    return list.slice(0, Math.ceil(list.length * Smoothness.look.sparks));
  }

  render(ctx, time, storm) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-OLD_STAR.half * 2, OLD_STAR.horizon + 12, OLD_STAR.half * 4, OLD_STAR.half * 4);
    ctx.clip();
    ctx.lineCap = 'round';
    this.renderDrift(ctx, time);
    if (storm > 0) this.renderStorm(ctx, time, storm);
    ctx.restore();
  }

  renderDrift(ctx, time) {
    const { colors, drift: { span, opacity, rise }, hub } = OLD_STAR;
    ctx.strokeStyle = colors.crest;
    ctx.lineWidth = 2.5;
    SandWind.some(this.streaks).forEach(({ x, y, long, speed, phase }) => {
      const across = ((x + span + time * speed) % (span * 2)) - span;
      const down = y + Math.sin(time * 0.7 + phase) * rise;
      if (Math.min(Math.hypot(across, down), Math.hypot(across + long, down), Math.hypot(across + long / 2, down)) < hub + 20) return;
      ctx.globalAlpha = opacity * (0.55 + 0.45 * Math.sin(time * 1.1 + phase));
      ctx.beginPath();
      ctx.moveTo(across, down);
      ctx.quadraticCurveTo(across + long / 2, down - rise, across + long, down);
      ctx.stroke();
    });
  }

  renderStorm(ctx, time, share) {
    const { colors, hub, storm: { opacity, reach: [nearest], flat, parts, clouds } } = OLD_STAR;
    ctx.beginPath();
    ctx.rect(-OLD_STAR.half * 2, -OLD_STAR.half * 2, OLD_STAR.half * 4, OLD_STAR.half * 4);
    ctx.arc(0, 0, hub, 0, TAU, true);
    ctx.clip();
    SandWind.some(this.clouds).forEach(({ angle, reach, size }) => {
      const at = angle + time * clouds.speed;
      GlowDisc.render(ctx, Math.cos(at) * reach, Math.sin(at) * reach, size, colors.crest, clouds.opacity * share);
    });
    SandWind.some(this.arcs).forEach(({ reach, angle, long, width, speed, phase }, index) => {
      const at = angle + time * speed;
      const away = Math.max(nearest + width / 2, reach * (1 + flat * Math.sin(time * 0.8 + phase)));
      ctx.globalAlpha = opacity * share * (0.6 + 0.4 * Math.sin(time * 1.3 + phase));
      ctx.fillStyle = index % 3 ? colors.crest : colors.worn;
      const spot = (step, side) => {
        const along = at + (long * step) / parts;
        const reached = away + side * width * 0.5 * Math.sin((step / parts) ** 1.6 * Math.PI);
        ctx.lineTo(Math.cos(along) * reached, Math.sin(along) * reached);
      };
      ctx.beginPath();
      for (let step = 0; step <= parts; step++) spot(step, 1);
      for (let step = parts; step >= 0; step--) spot(step, -1);
      ctx.fill();
    });
  }
}
