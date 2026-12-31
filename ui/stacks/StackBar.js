import { STACK_BARS } from '../../data/stackBars.js';
import { Comfort } from '../../systems/Comfort.js';
import { StackMeter } from './StackMeter.js';

const { width: WIDTH, lift: LIFT, rest: REST, behind: BEHIND, calm: CALM } = STACK_BARS;

export class StackBar {
  constructor(bar) {
    this.bar = bar;
    this.follow(null);
  }

  follow(player) {
    const Shape = player?.classDef.stackBar;
    this.player = player;
    this.shape = Shape ? new Shape() : null;
    this.meter = Shape ? new StackMeter(Shape.pieces) : null;
    this.meter?.snap(player.stacks);
    this.awake = 1;
  }

  get scale() {
    return this.bar.width / WIDTH;
  }

  get height() {
    return this.shape ? LIFT + this.shape.height * this.scale : 0;
  }

  covers({ x, y, radius }) {
    const { bar, height } = this;
    const far = radius + BEHIND.room;
    return Math.abs(x - bar.centerX) < bar.width / 2 + far && y + far > bar.y - height && y - far < bar.y;
  }

  update(realDt, player, clock, spots = []) {
    if (player !== this.player) this.follow(player);
    if (!this.shape) return;
    this.meter.update(realDt, player.stacks);
    const quiet = this.meter.share === 0 && clock - player.lastCombatAt > REST.after;
    const goal = spots.some((spot) => this.covers(spot)) ? BEHIND.opacity : quiet ? REST.opacity : 1;
    this.awake += (goal - this.awake) * (1 - Math.exp(-REST.rate * realDt));
  }

  render(ctx) {
    if (!this.shape) return;
    const { scale, bar } = this;
    ctx.save();
    ctx.globalAlpha *= this.awake;
    ctx.translate(bar.centerX, bar.y - LIFT);
    ctx.scale(scale, scale);
    this.shape.render(ctx, this.meter, Comfort.reduceFlashes ? CALM : 1);
    ctx.restore();
  }
}
