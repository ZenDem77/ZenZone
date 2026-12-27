import { TOTEM, TOTEM_BREAK } from '../data/items.js';
import { ItemIcon } from '../ui/ItemIcon.js';
import { GlowDisc } from './GlowDisc.js';

export class TotemBreak {
  constructor(player) {
    this.player = player;
    this.age = 0;
  }

  get alive() {
    return this.age < TOTEM_BREAK.view.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  renderOver(ctx) {
    const { crackFor, duration, lift, radius, fall, spread, spin, shiver, glow, crack } = TOTEM_BREAK.view;
    const { x, y } = this.player;
    const broken = Math.max(0, this.age - crackFor);
    const share = Math.min(1, broken / (duration - crackFor));
    const cracking = Math.min(1, this.age / crackFor);
    ctx.save();
    ctx.translate(x + (broken > 0 ? 0 : Math.sin(this.age * 90) * shiver * cracking), y - lift);
    GlowDisc.render(ctx, 0, 0, glow * (0.4 + 0.6 * cracking + broken), TOTEM.color, broken > 0 ? 0.9 * (1 - share) ** 2 : 0.7 * cracking);
    if (broken === 0) {
      ItemIcon.draw(ctx, TOTEM, 0, 0, radius * (1 + 0.12 * cracking));
      this.renderCrack(ctx, radius, cracking, crack);
    } else {
      [-1, 1].forEach((side) => this.renderHalf(ctx, side, { broken, share, radius, fall, spread, spin, crack }));
    }
    ctx.restore();
  }

  renderCrack(ctx, radius, shown, crack) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    crack.slice(0, Math.max(2, Math.ceil(crack.length * shown))).forEach(([px, py], index) => (index === 0 ? ctx.moveTo(px * radius, py * radius) : ctx.lineTo(px * radius, py * radius)));
    ctx.stroke();
  }

  renderHalf(ctx, side, { broken, share, radius, fall, spread, spin, crack }) {
    const far = radius * 3;
    ctx.save();
    ctx.globalAlpha *= 1 - share ** 2;
    ctx.translate(side * spread * (1 - (1 - share) ** 2), -30 * broken + 0.5 * fall * broken ** 2);
    ctx.rotate(side * spin * share);
    ctx.beginPath();
    ctx.moveTo(side * far, -far);
    ctx.lineTo(crack[0][0] * radius, -far);
    crack.forEach(([px, py]) => ctx.lineTo(px * radius, py * radius));
    ctx.lineTo(crack.at(-1)[0] * radius, far);
    ctx.lineTo(side * far, far);
    ctx.closePath();
    ctx.clip();
    ItemIcon.draw(ctx, TOTEM, 0, 0, radius);
    ctx.restore();
  }
}
