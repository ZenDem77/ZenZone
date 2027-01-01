import { Easing } from '../../cinematics/Easing.js';
import { YORI_STAR_REMAINS } from '../../data/yori/ultimate.js';
import { YORI_VIEW } from '../../data/yori/fight.js';
import { BladeArt } from '../../render/bosses/BladeArt.js';
import { StarArt } from '../../render/bosses/StarArt.js';

export class StarRemains {
  constructor({ x, y, map, radius }, stays) {
    const { reach: [near, far], turns } = YORI_STAR_REMAINS;
    Object.assign(this, { x, y, radius, stays, age: 0, leaving: 0 });
    this.blades = turns.map((angle, index) => ({ angle, ...map.hold({ x: x + Math.cos(angle) * (index % 2 ? near : far), y: y + Math.sin(angle) * (index % 2 ? near : far) }, map.floor - 70) }));
  }

  get alive() {
    return this.leaving < YORI_STAR_REMAINS.fade;
  }

  update(dt) {
    const { time, most } = YORI_STAR_REMAINS;
    this.age += dt;
    if (this.age > most || (this.age > time + 0.3 && !this.stays())) this.leaving += dt;
  }

  get opacity() {
    return 1 - Easing.clamp01(this.leaving / YORI_STAR_REMAINS.fade);
  }

  renderUnder(ctx) {
    const { time, size } = YORI_STAR_REMAINS;
    if (this.age < time) return;
    ctx.save();
    ctx.globalAlpha *= this.opacity;
    this.blades.forEach(({ x, y, angle }) => {
      BladeArt.cracks(ctx, x, y, size * 0.45, this.opacity);
      BladeArt.upright(ctx, x, y + 3, size, Math.cos(angle) * 0.3 + Math.sin(this.age * 55) * 0.12 * Math.max(0, 1 - (this.age - time) / 0.35), size * 0.12, YORI_VIEW.edge);
    });
    ctx.restore();
  }

  renderOver(ctx) {
    const { time, rise, size, spin } = YORI_STAR_REMAINS;
    if (this.age >= time) return;
    const share = this.age / time;
    const gone = Easing.out(share);
    this.blades.forEach(({ x, y, angle }, index) => StarArt.single(ctx, {
      x: this.x + (x - this.x) * gone,
      y: this.y + (y - this.y) * gone - Math.sin(share * Math.PI) * rise,
      size: this.radius * 0.5 + (size - this.radius * 0.5) * gone,
      turn: angle + share * spin * (index % 2 ? 1 : -1),
      heat: 1 - share,
    }));
  }
}
