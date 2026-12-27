import { SCYTHE_HEAVY } from '../../data/reaper/combat.js';
import { BLOOD } from '../../data/reaper/blood.js';
import { BLOOD_SPRAY, REAPER_COLORS } from '../../data/reaper/slashes.js';
import { Easing } from '../../cinematics/Easing.js';
import { TargetLock } from '../../systems/TargetLock.js';

const TAU = Math.PI * 2;
const { preview: PREVIEW, shade: SHADE, streams: STREAMS, gaze: GAZE } = SCYTHE_HEAVY;

export class DrinkVisual {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.shown = 0;
    this.area = 0;
    this.pushedAt = -Infinity;
    this.phase = -1;
    this.soak = 0;
    this.shade = 0;
    this.gaze = 0;
    this.full = null;
    this.sweep = null;
  }

  update(realDt, player, clock) {
    const { heavy, blood } = player;
    const { charging } = heavy;
    this.time += realDt;
    const phase = charging ? heavy.phase(clock) : -1;
    const near = (from, to, rate) => from + (to - from) * (1 - Math.exp(-rate * realDt));
    const steps = heavy.settings.phases.length - 1;
    this.shown = near(this.shown, charging ? 1 : 0, charging ? 10 : 26);
    if (phase > this.phase && phase >= 0) this.pushedAt = this.time;
    this.phase = phase;
    this.area = near(this.area, this.goal(player, clock, phase), PREVIEW.rate);
    this.soak = near(this.soak, charging ? Math.max(0, phase) / steps : (blood?.filled ?? 0) * SHADE.idle, 9);
    this.shade = near(this.shade, charging ? SHADE.most * (0.3 + (0.7 * Math.max(0, phase)) / steps) : 0, SHADE.rate);
    this.gaze = near(this.gaze, player.drinking?.waits ? 1 : 0, GAZE.rate);
    if (blood.full && this.full === false) this.sweep = { x: player.x, y: player.y, at: this.time };
    this.full = blood.full;
    if (this.sweep && this.time - this.sweep.at > BLOOD.call.duration) this.sweep = null;
  }

  goal(player, clock, phase) {
    const { heavy } = player;
    if (!heavy.charging || heavy.best === 0) return 0;
    const size = (index) => {
      const shape = heavy.settings.phases[index];
      return (player.isWild(clock) ? shape.wildArea : shape.area) ?? PREVIEW.first;
    };
    const now = Math.max(0, phase);
    const next = phase < 1 ? 1 : Math.min(heavy.best, phase + 1);
    const { time: from } = heavy.settings.phases[now];
    const { time: to } = heavy.settings.phases[next];
    const since = phase < 1 ? heavy.elapsed(clock) / to : to > from ? (heavy.elapsed(clock) - from) / (to - from) : 0;
    return size(now) + (size(next) - size(now)) * PREVIEW.creep * Easing.clamp01(since);
  }

  bodyPose() {
    return null;
  }

  jolt() {
    const age = this.time - this.pushedAt;
    return this.phase > 0 && age < SHADE.jolt ? this.phase * (1 - age / SHADE.jolt) ** 2 : 0;
  }

  render(ctx, player) {
    if (this.gaze > 0.05 && player.drinking) this.renderGaze(ctx, player);
    if (this.shown < 0.03 || !player.heavy.charging) return;
    const { ink, color, light } = BLOOD_SPRAY;
    const level = Math.max(0, this.phase);
    const count = STREAMS.count[level];
    const wide = STREAMS.wide[level];
    ctx.save();
    ctx.lineCap = 'round';
    for (const [style, extra] of [[ink, 2.4], [color, 0], [light, null]]) {
      ctx.strokeStyle = style;
      for (let index = 0; index < count; index++) {
        const share = (this.time * (1.3 + level * 0.35 + (index % 3) * 0.35) + index * 0.37) % 1;
        const angle = index * 2.4 + share * 1.3;
        const far = player.radius + STREAMS.far[level] * (1 - share) ** 1.4 + 4;
        const long = 6 + (8 + level * 5) * share;
        if (extra === null && index % 3 !== 2) continue;
        ctx.globalAlpha = this.shown * Math.min(1, share * 4);
        ctx.lineWidth = extra === null ? 1 : (1 + (index % 3)) * wide + extra;
        ctx.beginPath();
        ctx.moveTo(player.x + Math.cos(angle) * (far + long), player.y + Math.sin(angle) * (far + long));
        ctx.lineTo(player.x + Math.cos(angle + 0.09) * far, player.y + Math.sin(angle + 0.09) * far);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  renderGaze(ctx, player) {
    const { long, thin, halo, color, trail } = GAZE;
    const { x, y } = player.body.eye(player.now);
    const size = this.gaze * (0.9 + 0.1 * Math.sin(this.time * 60));
    ctx.save();
    ctx.translate(x, y);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, halo);
    glow.addColorStop(0, trail);
    glow.addColorStop(1, `${trail}00`);
    ctx.globalAlpha = 0.75 * this.gaze;
    ctx.fillStyle = glow;
    ctx.fillRect(-halo, -halo, halo * 2, halo * 2);
    ctx.globalAlpha = this.gaze;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * TAU;
      const far = index % 2 ? thin : (index % 4 ? long * 0.34 : long) * size;
      ctx.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  spot(player) {
    const { target } = player.lock;
    const { reachTarget, aimDistance } = SCYTHE_HEAVY;
    if (target?.alive && TargetLock.gap(player, target) <= reachTarget) return target;
    return { x: player.x + Math.cos(player.aimAngle) * aimDistance, y: player.y + Math.sin(player.aimAngle) * aimDistance };
  }

  renderGround(ctx, player, clock, world) {
    if (this.shade > 0.005 || this.gaze > 0.02) this.renderShade(ctx, player, world);
    if (this.sweep) this.renderSweep(ctx, this.sweep);
    if (this.shown >= 0.03 && this.area >= 8) this.renderArea(ctx, player);
  }

  renderShade(ctx, { x, y }, world) {
    const { left, top, right, bottom } = world.camera.visibleBounds();
    const wide = Math.hypot(right - left, bottom - top) * 0.62;
    const far = wide + (GAZE.outer - wide) * this.gaze;
    const inner = SHADE.light * 0.35 + (GAZE.inner - SHADE.light * 0.35) * this.gaze;
    const fill = ctx.createRadialGradient(x, y, inner, x, y, far);
    fill.addColorStop(0, `${SHADE.color}00`);
    fill.addColorStop(0.3, `${SHADE.color}a0`);
    fill.addColorStop(1, SHADE.color);
    ctx.save();
    ctx.globalAlpha = Math.max(this.shade, this.gaze * GAZE.dark);
    ctx.fillStyle = fill;
    ctx.fillRect(left - 60, top - 60, right - left + 120, bottom - top + 120);
    ctx.restore();
  }

  renderSweep(ctx, { x, y, at }) {
    const { from, reach, duration, line } = BLOOD.call;
    const share = Easing.clamp01((this.time - at) / duration);
    ctx.save();
    ctx.globalAlpha = (1 - share) * 0.85;
    ctx.strokeStyle = REAPER_COLORS.bone.silver;
    ctx.lineWidth = line * (1 - share * 0.7);
    ctx.beginPath();
    ctx.arc(x, y, from + (reach - from) * Easing.out(share), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  renderArea(ctx, player) {
    const { line, opacity, dash, spin, ticks, pop } = PREVIEW;
    const level = Math.max(0, this.phase);
    const flash = Math.max(0, 1 - (this.time - this.pushedAt) / 0.24);
    const { x, y } = this.spot(player);
    const area = this.area * (1 + pop * flash * Math.min(1, level));
    const { silver, ink } = REAPER_COLORS.bone;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.time * spin * (level + 1));
    ctx.lineCap = 'round';
    if (level < 1) ctx.setLineDash(dash);
    for (const [color, extra] of [[ink, 2.6], [silver, 0]]) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = this.shown * (opacity[level] + (1 - opacity[level]) * flash) * (extra ? 0.55 : 1);
      ctx.lineWidth = line[level] + flash * 3 + extra;
      ctx.beginPath();
      ctx.arc(0, 0, area, 0, TAU);
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([]);
      ctx.beginPath();
      for (let index = 0; index < ticks[level]; index++) {
        const angle = (index / ticks[level]) * TAU;
        const deep = 10 + level * 6;
        ctx.moveTo(Math.cos(angle) * (area + 3), Math.sin(angle) * (area + 3));
        ctx.lineTo(Math.cos(angle + 0.05) * (area - deep), Math.sin(angle + 0.05) * (area - deep));
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
