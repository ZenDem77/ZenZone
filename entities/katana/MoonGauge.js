import { MOON } from '../../data/katana/moon.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { MoonShape } from '../../render/MoonShape.js';

const TAU = Math.PI * 2;
const DEGREES = Math.PI / 180;

export class MoonGauge {
  constructor() {
    this.reset();
  }

  get settings() {
    return MOON.gauge;
  }

  reset() {
    this.time = 0;
    this.lit = 0;
    this.big = 0;
    this.spot = null;
    this.side = 0;
    this.speed = { x: 0, y: 0 };
    this.poppedAt = -Infinity;
    this.goneAt = -Infinity;
    this.crackedAt = -Infinity;
    this.rings = [];
    this.dust = [];
  }

  pop(phase) {
    this.poppedAt = this.time;
    if (phase !== null) this.rings.push({ at: this.time, share: phase / (MOON.phases.length - 1) });
  }

  spend() {
    this.goneAt = this.time;
    this.big = 0;
    this.lit = 0;
  }

  crack(share) {
    this.crackedAt = this.time;
    const { count, speed, size } = this.settings.dust;
    if (!this.spot) return;
    for (let index = 0; index < Math.ceil(count * share); index++) {
      const angle = (index / count) * TAU * 1.7 + 0.4;
      this.dust.push({ at: this.time, x: this.spot.x, y: this.spot.y, vx: Math.cos(angle) * speed * (0.4 + (index % 3) * 0.3), vy: Math.sin(angle) * speed * 0.6 - 18, turn: angle, size: size * (0.6 + (index % 4) * 0.2) });
    }
  }

  goal({ x, y, angle, charging, sheath }) {
    const { big, place } = this.settings;
    if (charging) return { x: x - Math.cos(angle) * big.back, y: y - Math.sin(angle) * big.back };
    const at = this.clearOf(sheath);
    return { x: x + Math.cos(at) * place.distance, y: y + Math.sin(at) * place.distance + Math.sin(this.time * 1.7) * 1.6 };
  }

  clearOf(sheath) {
    const { angle, clear } = this.settings.place;
    const home = angle * DEGREES;
    if (sheath === undefined) return home;
    const gap = Math.atan2(Math.sin(home - sheath), Math.cos(home - sheath));
    const room = clear * DEGREES;
    if (Math.abs(gap) >= room * (this.side ? 1 : 0.94)) {
      this.side = 0;
      return home;
    }
    if (!this.side || Math.abs(gap) >= 0.1) this.side = Math.sign(gap) || 1;
    return sheath + this.side * room;
  }

  update(realDt, state) {
    const { follow, behind, most, rate, big, dust } = this.settings;
    this.time += realDt;
    const goal = this.goal(state);
    this.spot ??= { ...goal };
    const stiff = state.charging ? follow * 3 : follow;
    const share = 1 - Math.exp(-stiff * realDt);
    this.spot.x += (goal.x - this.spot.x) * share;
    this.spot.y += (goal.y - this.spot.y) * share;
    const away = Math.hypot(this.spot.x - goal.x, this.spot.y - goal.y);
    if (away > most) {
      this.spot.x = goal.x + ((this.spot.x - goal.x) / away) * most;
      this.spot.y = goal.y + ((this.spot.y - goal.y) / away) * most;
    }
    this.lit += (state.lit - this.lit) * (1 - Math.exp(-(state.charging ? behind * 2.4 : rate) * realDt));
    this.big = Math.min(1, Math.max(0, this.big + (state.charging ? realDt : -realDt * 1.6) / big.time));
    this.rings = this.rings.filter(({ at }) => this.time - at < this.settings.ring.duration);
    this.dust = this.dust.filter(({ at }) => this.time - at < dust.duration);
  }

  get radius() {
    const { radius, big, pop } = this.settings;
    const age = (this.time - this.poppedAt) / pop.duration;
    const puff = age >= 0 && age < 1 ? pop.size * Math.sin(Math.PI * Math.min(1, age * 1.7)) * (1 - age) : 0;
    const eased = this.big * this.big * (3 - 2 * this.big);
    return (radius + (big.radius - radius) * eased) * (1 + puff * (1 - eased * 0.8));
  }

  render(ctx, { full = false } = {}) {
    if (!this.spot) return;
    const { colors } = MOON;
    const { tilt, line, back, glow, return: comeBack } = this.settings;
    const { x, y } = this.spot;
    const shown = Math.min(1, Math.max(0, (this.time - this.goneAt - comeBack * 0.4) / comeBack));
    const { radius } = this;
    ctx.save();
    ctx.translate(x, y);
    if (shown > 0) {
      const beat = 1 - glow.pulse * 0.5 + glow.pulse * 0.5 * Math.sin(this.time * 3.1);
      if (full || this.big > 0) GlowDisc.render(ctx, 0, 0, radius * glow.radius * (1 - this.big * 0.42), colors.glow, glow.opacity * shown * (full ? beat : 1) * (0.35 + 0.65 * this.lit));
      ctx.save();
      ctx.scale(0.4 + 0.6 * shown, 0.4 + 0.6 * shown);
      MoonShape.render(ctx, radius, this.lit, { colors, tilt, line: line * (1 + this.big * 0.35), back: back * (1 - this.big * 0.25), opacity: shown });
      this.renderCrack(ctx, radius, tilt);
      ctx.restore();
    }
    this.renderRings(ctx, radius);
    ctx.restore();
    this.renderDust(ctx);
  }

  renderCrack(ctx, radius, tilt) {
    const { duration, points } = this.settings.crack;
    const age = (this.time - this.crackedAt) / duration;
    if (age < 0 || age >= 1) return;
    ctx.save();
    ctx.rotate(tilt);
    ctx.globalAlpha *= 1 - age;
    ctx.strokeStyle = MOON.colors.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x * radius, y * radius) : ctx.lineTo(x * radius, y * radius)));
    ctx.stroke();
    ctx.restore();
  }

  renderRings(ctx, radius) {
    const { grow, duration, line } = this.settings.ring;
    ctx.save();
    ctx.strokeStyle = MOON.colors.light;
    for (const { at, share } of this.rings) {
      const age = (this.time - at) / duration;
      const eased = 1 - (1 - age) ** 3;
      ctx.globalAlpha = (1 - age) ** 1.5;
      ctx.lineWidth = line * (1 - age) + 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 2 + grow * eased * (0.45 + 0.55 * share), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderDust(ctx) {
    const { duration, fall } = this.settings.dust;
    ctx.save();
    for (const { at, x, y, vx, vy, turn, size } of this.dust) {
      const age = this.time - at;
      const share = age / duration;
      const slow = (1 - Math.exp(-3 * age)) / 3;
      ctx.save();
      ctx.translate(x + vx * slow * 1.6, y + vy * slow * 1.6 + 0.5 * fall * age * age);
      ctx.rotate(turn + age * 4);
      ctx.globalAlpha = 1 - share * share;
      ctx.fillStyle = share < 0.25 ? MOON.colors.light : MOON.colors.shade;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.lineTo(0, -size * 0.55);
      ctx.lineTo(size * 0.7, 0);
      ctx.lineTo(0, size * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
