import { CONFIG } from '../data/config.js';

const TAU = Math.PI * 2;

export class WispDeathEffect {
  constructor(enemy) {
    this.x = enemy.x;
    this.y = enemy.y;
    this.radius = enemy.radius;
    this.sides = enemy.tier.sides;
    this.angle = enemy.angle;
    this.color = enemy.tier.color;
    this.age = 0;
    const { count } = this.settings.wisps;
    this.wisps = Array.from({ length: count }, (_, index) => ({ angle: (index / count) * TAU + Math.random() * 0.5, delay: Math.random() * 0.14, reach: 0.7 + Math.random() * 0.6, sway: Math.random() * TAU }));
  }

  get settings() {
    return CONFIG.deathEffects.wisp;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.age < this.settings.pop.duration) this.renderBody(ctx);
    else this.renderWisps(ctx, this.age - this.settings.pop.duration);
    ctx.restore();
  }

  renderBody(ctx) {
    const { pop } = this.settings;
    const progress = this.age / pop.duration;
    const squeeze = Math.sin(progress * Math.PI) * pop.squash;
    const size = this.radius * (1 + progress * pop.grow);
    ctx.scale(1 + squeeze, 1 - squeeze);
    ctx.beginPath();
    for (let index = 0; index < this.sides; index++) {
      const angle = this.angle + (index / this.sides) * TAU;
      if (index === 0) ctx.moveTo(Math.cos(angle) * size, Math.sin(angle) * size);
      else ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
    ctx.closePath();
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.globalAlpha = progress;
    ctx.fillStyle = this.settings.light;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = CONFIG.enemyView.outlineColor;
    ctx.lineWidth = CONFIG.enemyView.outlineWidth;
    ctx.stroke();
  }

  renderWisps(ctx, time) {
    const { wisps, ring, light, duration, pop } = this.settings;
    const life = duration - pop.duration;
    const spread = Math.min(1, time / ring.duration);
    if (spread < 1) {
      ctx.globalAlpha = 1 - spread;
      ctx.strokeStyle = light;
      ctx.lineWidth = ring.width * (1 - spread);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + ring.reach * (1 - (1 - spread) ** 3), 0, TAU);
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (const wisp of this.wisps) {
      const progress = (time - wisp.delay) / (life - wisp.delay);
      if (progress <= 0 || progress >= 1) continue;
      const at = (value) => {
        const out = (1 - (1 - value) ** 3) * wisps.reach * wisp.reach;
        const turn = wisp.angle + value * wisps.turn;
        return [Math.cos(turn) * (this.radius * 0.4 + out) + Math.sin(value * 9 + wisp.sway) * 5 * value, Math.sin(turn) * (this.radius * 0.4 + out) * 0.6 - value ** 1.6 * wisps.rise];
      };
      const size = wisps.size * (1 - progress * 0.7);
      ctx.globalAlpha = Math.min(1, (1 - progress) * 1.8);
      for (const [color, width, tail] of [[this.color, size * 2, 0.16], [light, size, 0.08]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(...at(progress));
        ctx.lineTo(...at(Math.max(0, progress - tail / 2)));
        ctx.lineTo(...at(Math.max(0, progress - tail)));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}
