import { CONFIG } from '../data/config.js';
import { WORLD_METER } from '../data/zenUltimate.js';
import { GlowDisc } from '../effects/GlowDisc.js';

export class WorldMeter {
  constructor() {
    this.reset();
  }

  reset() {
    this.shown = 0;
    this.opacity = 0;
    this.time = 0;
  }

  update(realDt, ultimate) {
    const { ease, fade } = WORLD_METER;
    const kept = ultimate !== null && !ultimate.used;
    this.time += realDt;
    this.opacity += ((kept ? 1 : 0) - this.opacity) * Math.min(1, realDt * fade);
    if (kept) this.shown += ((ultimate.due ? 1 : ultimate.charge) - this.shown) * Math.min(1, realDt * ease);
  }

  render(ctx) {
    if (this.opacity < 0.01) return;
    const { y, reach, radius, track, worlds, touch } = WORLD_METER;
    const x = CONFIG.canvas.width / 2;
    const apart = radius + (reach - radius) * (1 - this.shown);
    ctx.save();
    ctx.globalAlpha *= this.opacity;
    ctx.save();
    ctx.globalAlpha *= track.opacity;
    ctx.strokeStyle = track.color;
    ctx.lineWidth = track.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - reach, y);
    ctx.lineTo(x + reach, y);
    ctx.stroke();
    ctx.restore();
    const near = Math.max(0, (this.shown - 0.97) / 0.03);
    if (near > 0) GlowDisc.render(ctx, x, y, touch.radius * (0.9 + 0.15 * Math.sin(this.time * touch.pulse)), touch.color, near * this.opacity);
    worlds.forEach((world) => this.renderWorld(ctx, x + world.side * apart, y, world));
    ctx.restore();
  }

  renderWorld(ctx, x, y, { side, body, shade }) {
    const { radius, outline } = WORLD_METER;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.arc(x - side * radius * 0.4, y - radius * 0.35, radius, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}
