import { MOON } from '../../data/katana/moon.js';
import { SLASH_COLORS } from '../../data/katana/slashes.js';
import { GlowDisc } from '../GlowDisc.js';

const TAU = Math.PI * 2;

export class MoonChargeVisual {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.shade = 0;
    this.shown = 0;
    this.reach = 0;
    this.half = 0;
    this.pushedAt = -Infinity;
    this.pushes = 0;
  }

  update(realDt, player, clock) {
    const { heavy } = player;
    const { shade, preview, phases } = heavy.settings;
    this.time += realDt;
    const phase = heavy.charging ? heavy.phase(clock) : -1;
    const wanted = heavy.charging ? shade.most * (0.35 + (0.65 * Math.max(0, phase)) / (phases.length - 1)) : 0;
    const ease = 1 - Math.exp(-shade.rate * realDt);
    this.shade += (wanted - this.shade) * ease;
    this.shown += ((phase >= 0 ? 1 : 0) - this.shown) * (1 - Math.exp(-(phase >= 0 ? 12 : 30) * realDt));
    if (phase >= 0) {
      const { reach, arcDegrees } = phases[phase];
      const step = 1 - Math.exp(-preview.rate * realDt);
      if (this.pushes === 0) this.reach = player.radius + reach * 0.8;
      this.reach += (player.radius + reach - this.reach) * step;
      this.half += ((arcDegrees * Math.PI) / 360 - this.half) * step;
    }
    const pushes = heavy.steps(clock);
    if (pushes > this.pushes) this.pushedAt = this.time;
    this.pushes = pushes;
  }

  bodyPose() {
    return null;
  }

  render() {}

  renderGround(ctx, player, clock, world) {
    if (this.shade > 0.005) this.renderShade(ctx, player, world);
    if (this.shown > 0.02) this.renderReach(ctx, player);
  }

  renderShade(ctx, { x, y, heavy }, world) {
    const { left, top, right, bottom } = world.camera.visibleBounds();
    const { light, glow } = heavy.settings.shade;
    const far = Math.hypot(right - left, bottom - top) * 0.62;
    const fill = ctx.createRadialGradient(x, y, light * 0.35, x, y, far);
    fill.addColorStop(0, `${SLASH_COLORS.ink}00`);
    fill.addColorStop(0.3, `${SLASH_COLORS.ink}a0`);
    fill.addColorStop(1, SLASH_COLORS.ink);
    ctx.save();
    ctx.globalAlpha = this.shade;
    ctx.fillStyle = fill;
    ctx.fillRect(left - 60, top - 60, right - left + 120, bottom - top + 120);
    ctx.restore();
    GlowDisc.render(ctx, x, y, light, MOON.colors.glow, glow * (this.shade / heavy.settings.shade.most) * (0.9 + 0.1 * Math.sin(this.time * 7)));
  }

  renderReach(ctx, { x, y, aimAngle, heavy }) {
    const { line, opacity, tick, dash } = heavy.settings.preview;
    const { reach, half } = this;
    const flash = Math.max(0, 1 - (this.time - this.pushedAt) / 0.22);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aimAngle);
    ctx.lineCap = 'round';
    ctx.strokeStyle = MOON.colors.rim;
    ctx.globalAlpha = this.shown * opacity * 0.6;
    ctx.lineWidth = line;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = -this.time * 14;
    ctx.beginPath();
    ctx.arc(0, 0, reach, -half, half);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = this.shown * (opacity + (1 - opacity) * flash);
    ctx.lineWidth = line + flash * 2;
    ctx.beginPath();
    for (const side of [-half, half]) {
      ctx.moveTo(Math.cos(side) * (reach - tick), Math.sin(side) * (reach - tick));
      ctx.lineTo(Math.cos(side) * reach, Math.sin(side) * reach);
      ctx.arc(0, 0, reach, side, side - Math.sign(side) * 0.13, side > 0);
    }
    ctx.moveTo(reach * Math.cos(0.09), reach * Math.sin(-0.09));
    ctx.arc(0, 0, reach, -0.09, 0.09);
    ctx.stroke();
    if (flash > 0) {
      ctx.globalAlpha = this.shown * flash * 0.5;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 50 + (1 - flash) * 46, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}
