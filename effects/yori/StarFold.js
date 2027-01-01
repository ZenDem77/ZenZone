import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { YORI_HOME_STAR } from '../../data/yori/look.js';
import { BladeArt } from '../../render/bosses/BladeArt.js';

export class StarFold {
  constructor({ x, y, radius, turn }, hand) {
    Object.assign(this, { x, y, radius, turn, hand, age: 0 });
  }

  get alive() {
    return this.age < YORI_HOME_STAR.fold;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder() {}

  renderOver(ctx) {
    const left = 1 - Easing.clamp01(this.age / YORI_HOME_STAR.fold);
    const hand = this.hand();
    ctx.save();
    ctx.globalAlpha = Math.min(1, left * 2);
    ctx.translate(hand.x + (this.x - hand.x) * left, hand.y + (this.y - hand.y) * left);
    BladeArt.arms(ctx, this.radius * left, this.turn + this.age * YORI_HOME_STAR.foldSpin, CONFIG.theme.telegraph.gold, { spread: left });
    ctx.restore();
  }
}
