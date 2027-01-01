import { Easing } from '../../cinematics/Easing.js';
import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_WHIP } from '../../data/yori/look.js';

export class ThreadWhip {
  constructor(from, hand) {
    Object.assign(this, { from: { x: from.x, y: from.y }, hand, age: 0 });
  }

  get alive() {
    return this.age < YORI_WHIP.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder() {}

  renderOver(ctx) {
    const { time, parts, wave, turns, width } = YORI_WHIP;
    const share = Easing.clamp01(this.age / time);
    const hand = this.hand();
    const left = 1 - Easing.in(share);
    const [dx, dy] = [(this.from.x - hand.x) * left, (this.from.y - hand.y) * left];
    const long = Math.hypot(dx, dy) || 1;
    ctx.save();
    ctx.globalAlpha = 1 - share * 0.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let index = 0; index <= parts; index++) {
      const along = index / parts;
      const sway = Math.sin(along * turns * Math.PI * 2 - share * 9) * wave * along * Math.min(1, share * 5);
      ctx.lineTo(hand.x + dx * along - (dy / long) * sway, hand.y + dy * along + (dx / long) * sway);
    }
    for (const [color, wide] of [[YORI_VIEW.ink, width + 3], [YORI_VIEW.edge, width * (1 - share * 0.6)]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.stroke();
    }
    ctx.restore();
  }
}
