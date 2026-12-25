import { CONFIG } from '../../data/config.js';
import { BODY_CUT, SLASH_COLORS } from '../../data/katana/slashes.js';

const TAU = Math.PI * 2;

export class CutDeathEffect {
  constructor(enemy) {
    const { x, y, radius, angle, cutLine } = enemy;
    Object.assign(this, { x, y, radius, angle, cutLine });
    this.sides = enemy.tier.sides ?? 24;
    this.color = enemy.tier.color;
    this.age = 0;
    this.motes = Array.from({ length: this.settings.motes }, () => ({ along: Math.random() * 1.8 - 0.9, off: Math.random() * 0.9, wait: Math.random() * 0.32, size: 1.4 + Math.random() * 3, sway: Math.random() * TAU, speed: 0.6 + Math.random() * 0.8 }));
  }

  get settings() {
    return BODY_CUT.death;
  }

  get alive() {
    return this.age < this.settings.hold + this.settings.duration + 0.45;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { hold, duration, slide, turn } = this.settings;
    const share = Math.min(1, Math.max(0, (this.age - hold) / duration));
    const slip = slide * (1 - (1 - share) ** 2.4) + Math.min(1, this.age / 0.03) * 3;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.cutLine);
    if (share < 1) for (const side of [-1, 1]) this.renderHalf(ctx, side, slip, turn * share * side, share);
    this.renderMotes(ctx, slip, hold);
    ctx.restore();
  }

  renderHalf(ctx, side, slip, turn, share) {
    const { radius } = this;
    const eaten = Math.max(0, (share - 0.3) / 0.7) ** 1.2;
    ctx.save();
    ctx.translate(slip * side, slip * 0.3 * side);
    ctx.rotate(turn);
    const size = radius * 1.5;
    ctx.beginPath();
    if (side < 0) ctx.rect(-size, -size * (1 - eaten), size * 2, size * (1 - eaten));
    else ctx.rect(-size, 0, size * 2, size * (1 - eaten));
    ctx.clip();
    ctx.save();
    ctx.rotate(this.angle - this.cutLine);
    ctx.beginPath();
    for (let index = 0; index < this.sides; index++) {
      const at = (index / this.sides) * TAU;
      ctx.lineTo(Math.cos(at) * radius, Math.sin(at) * radius);
    }
    ctx.closePath();
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.globalAlpha *= Math.min(1, share * 1.7);
    ctx.fillStyle = SLASH_COLORS.lilac;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = CONFIG.enemyView.outlineColor;
    ctx.lineWidth = CONFIG.enemyView.outlineWidth;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = SLASH_COLORS.core;
    ctx.lineWidth = 3.4 * (1 - share) + 0.8;
    ctx.beginPath();
    ctx.moveTo(-radius, 0);
    ctx.lineTo(radius, 0);
    ctx.stroke();
    if (eaten > 0 && eaten < 1) {
      ctx.strokeStyle = SLASH_COLORS.silver;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-size, side * size * (1 - eaten));
      ctx.lineTo(size, side * size * (1 - eaten));
      ctx.stroke();
    }
    ctx.restore();
  }

  renderMotes(ctx, slip, hold) {
    const { rise, duration } = this.settings;
    ctx.rotate(-this.cutLine);
    this.motes.forEach(({ along, off, wait, size, sway, speed }, index) => {
      const age = this.age - hold - wait;
      const life = (age / (duration + 0.1)) * speed;
      if (age <= 0 || life >= 1) return;
      const side = index % 2 === 0 ? 1 : -1;
      const x = Math.cos(this.cutLine) * (along * this.radius + slip * side) - Math.sin(this.cutLine) * off * this.radius * side;
      const y = Math.sin(this.cutLine) * (along * this.radius + slip * side) + Math.cos(this.cutLine) * off * this.radius * side;
      ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, life * 1.15)) ** 0.7;
      ctx.fillStyle = index % 3 === 0 ? SLASH_COLORS.lilac : SLASH_COLORS.core;
      ctx.beginPath();
      ctx.arc(x + Math.sin(sway + age * 4) * 7 * life, y - rise * life * 2.4, size * (1 - life * 0.6), 0, TAU);
      ctx.fill();
    });
  }
}
