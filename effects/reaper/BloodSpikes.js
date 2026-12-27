import { DRINK_ART } from '../../data/reaper/slashes.js';

export class BloodSpikes {
  constructor({ x, y }, area) {
    const { count, long, wide } = DRINK_ART.spikes;
    this.age = 0;
    this.spikes = Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const far = area * (0.3 + 0.55 * ((index * 0.618) % 1));
      return { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far * 0.9, lean: Math.cos(angle) * 26, long: long[0] + (long[1] - long[0]) * Math.random(), wide: wide[0] + (wide[1] - wide[0]) * Math.random(), wait: (far / area) * 0.07 };
    }).sort((a, b) => a.y - b.y);
  }

  get alive() {
    const { rise, hold, fall } = DRINK_ART.spikes;
    return this.age < rise + hold + fall + 0.08;
  }

  update(realDt) {
    this.age += realDt;
  }

  height(age) {
    const { rise, hold, fall } = DRINK_ART.spikes;
    if (age <= 0) return 0;
    if (age < rise) return 1.12 * (1 - (1 - age / rise) ** 3);
    if (age < rise + hold) return 1.12 - 0.12 * ((age - rise) / hold);
    return Math.max(0, 1 - ((age - rise - hold) / fall) ** 2);
  }

  render(ctx) {
    const { ink, color, light } = DRINK_ART.spikes;
    ctx.save();
    ctx.lineJoin = 'round';
    for (const { x, y, lean, long, wide, wait } of this.spikes) {
      const high = this.height(this.age - wait) * long;
      if (high < 2) continue;
      const tip = { x: x + lean * (high / long), y: y - high };
      ctx.beginPath();
      ctx.moveTo(x - wide, y);
      ctx.quadraticCurveTo(x - wide * 0.35, y - high * 0.35, tip.x, tip.y);
      ctx.quadraticCurveTo(x + wide * 0.5, y - high * 0.3, x + wide, y);
      ctx.quadraticCurveTo(x, y + wide * 0.55, x - wide, y);
      ctx.closePath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - wide * 0.55, y - 2);
      ctx.quadraticCurveTo(x - wide * 0.15, y - high * 0.35, tip.x, tip.y + 5);
      ctx.quadraticCurveTo(x, y - high * 0.3, x - wide * 0.1, y - 2);
      ctx.closePath();
      ctx.fillStyle = light;
      ctx.fill();
    }
    ctx.restore();
  }
}
