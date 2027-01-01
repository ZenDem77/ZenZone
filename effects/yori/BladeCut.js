import { Easing } from '../../cinematics/Easing.js';
import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_CUT, YORI_HOME_STAR } from '../../data/yori/look.js';
import { BladeArt } from '../../render/bosses/BladeArt.js';
import { Comfort } from '../../systems/Comfort.js';
import { GlowDisc } from '../GlowDisc.js';

export class BladeCut {
  constructor({ x, y, angle, turn = 0, color, strong = false, star = 0 }) {
    Object.assign(this, { x, y, angle, turn, color, star, age: 0, power: strong ? YORI_CUT.last : 1 });
  }

  get alive() {
    return this.age < YORI_CUT.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder() {}

  renderOver(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    this.flash(ctx);
    ctx.rotate(this.angle);
    this.halves(ctx);
    this.line(ctx);
    ctx.restore();
  }

  flash(ctx) {
    const { radius, opacity, time } = YORI_CUT.flash;
    const wide = this.star ? YORI_HOME_STAR.cut.flashScale : 1;
    if (this.age < time) GlowDisc.render(ctx, 0, 0, radius * wide * this.power, YORI_VIEW.edge, Comfort.flash(opacity) * (1 - this.age / time));
  }

  get settings() {
    return this.star ? { ...YORI_CUT, ...YORI_HOME_STAR.cut } : { ...YORI_CUT, shrink: 0, faster: 1, fade: 0.5 };
  }

  get pieces() {
    const step = (Math.PI * 2) / YORI_HOME_STAR.arms;
    return this.star ? [[-1, [0]], [1, [step, step * 2]]] : [[-1, [0]], [1, [Math.PI]]];
  }

  halves(ctx) {
    const { time, fly, aside, drop, shrink, faster, fade, hold, gap, spin } = this.settings;
    const held = Easing.clamp01(this.age / hold);
    const flown = Math.max(0, this.age - hold);
    const size = (this.star || YORI_CUT.size) * (1 - shrink * Easing.clamp01(flown / (time - hold)));
    ctx.save();
    ctx.globalAlpha = 1 - Easing.in(Easing.clamp01((this.age - time * fade) / (time * (1 - fade))));
    this.pieces.forEach(([side, arms]) => {
      ctx.save();
      ctx.translate(fly * faster * flown, side * (gap * held + aside * faster * flown));
      ctx.rotate(-this.angle);
      ctx.translate(0, drop * flown * flown * 4);
      ctx.rotate(this.turn + side * spin * flown);
      ctx.scale(size, size);
      arms.forEach((at) => {
        ctx.save();
        ctx.rotate(at);
        BladeArt.blade(ctx, flown > 0 ? YORI_VIEW.edge : this.color, this.star ? YORI_HOME_STAR.line : 0.08);
        ctx.restore();
      });
      ctx.restore();
    });
    ctx.restore();
  }

  line(ctx) {
    const { reach, width, time, opacity } = YORI_CUT.line;
    const share = Easing.clamp01(this.age / time);
    if (share >= 1) return;
    const scale = this.star ? YORI_HOME_STAR.cut.lineScale : 1;
    const long = reach * scale * this.power * (0.5 + 0.5 * Easing.out(share));
    const thick = width * scale * this.power * (1 - share);
    ctx.save();
    ctx.globalAlpha = opacity;
    for (const [color, wide] of [[this.color, thick], [YORI_VIEW.edge, thick * 0.5]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      [[-long, 0], [0, -wide], [long * 1.25, 0], [0, wide]].forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.fill();
    }
    ctx.restore();
  }
}
