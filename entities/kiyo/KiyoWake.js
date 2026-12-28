import { KIYO_BODY } from '../../data/kiyo/body.js';

const { wake } = KIYO_BODY;

export class KiyoWake {
  constructor({ life = wake.life, spread = wake.spread, opacity = wake.opacity } = {}) {
    Object.assign(this, { life, spread, opacity });
    this.marks = [];
    this.last = null;
  }

  update(dt, point, speed, { width = 1, on = true } = {}) {
    this.marks.forEach((mark) => { mark.age += dt; });
    this.marks = this.marks.filter(({ age }) => age < this.life);
    if (!on || !point) {
      this.last = null;
      return;
    }
    const { x, y } = point;
    const { last } = this;
    if (last && Math.hypot(x - last.x, y - last.y) < wake.every) return;
    this.last = { x, y };
    const strength = Math.max(0, Math.min(1, (speed - wake.from) / wake.full));
    if (!last || strength <= 0) return;
    this.marks.unshift({ x, y, angle: Math.atan2(y - last.y, x - last.x), age: 0, strength, width });
    this.marks.length = Math.min(this.marks.length, wake.most);
  }

  side(way) {
    return this.marks.map(({ x, y, angle, age, strength, width }) => {
      const out = way * (width + this.spread * (age / this.life) ** 0.8);
      return { x: x - Math.sin(angle) * out, y: y + Math.cos(angle) * out, strength: strength * (1 - age / this.life) };
    });
  }
}
