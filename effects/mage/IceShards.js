import { MAGE_EFFECTS } from '../../data/mage/effects.js';
import { Easing } from '../../cinematics/Easing.js';

const TAU = Math.PI * 2;

export class IceShards {
  constructor({ x, y }, body, reach, { ring }, share) {
    Object.assign(this, { x, y, body, reach, ring });
    this.settings = MAGE_EFFECTS.shards;
    this.age = 0;
    const count = Math.round(this.settings.count * (0.5 + 0.5 * share));
    this.shards = Array.from({ length: count }, (_, index) => ({
      angle: ((index + Math.random() * 0.7) / count) * TAU,
      far: 0.55 + Math.random() * 0.55,
      size: 8 + Math.random() * 12 * share,
      spin: (Math.random() * 2 - 1) * this.settings.spin,
      turn: Math.random() * TAU,
      thin: 0.35 + Math.random() * 0.3,
    }));
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, colors, line, drop } = this.settings;
    const share = this.age / duration;
    const flown = Easing.out(share);
    ctx.save();
    ctx.translate(this.x, this.y);
    const open = Easing.clamp01(this.age / this.ring);
    if (open < 1) {
      ctx.globalAlpha = 1 - open;
      ctx.strokeStyle = colors.core;
      ctx.lineWidth = 12 * (1 - open);
      ctx.beginPath();
      ctx.arc(0, 0, this.body + (this.reach - this.body) * Easing.out(open), 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1, (1 - share) * 2);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colors.dark;
    ctx.lineWidth = line;
    this.shards.forEach(({ angle, far, size, spin, turn, thin }) => {
      const distance = this.body * 0.5 + (this.reach * far - this.body * 0.5) * flown;
      const arc = Math.sin(share * Math.PI) * drop;
      ctx.save();
      ctx.translate(Math.cos(angle) * distance, Math.sin(angle) * distance - arc);
      ctx.rotate(turn + spin * this.age);
      ctx.fillStyle = colors.mid;
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(size * 0.1, size * thin);
      ctx.lineTo(-size * 0.8, size * thin * 0.4);
      ctx.lineTo(-size * 0.4, -size * thin);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.fillStyle = colors.core;
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(size * 0.1, size * thin);
      ctx.lineTo(-size * 0.4, -size * thin);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }
}
