import { DAGGER_THROW } from '../../data/dagger/effects.js';
import { DAGGER_BODY } from '../../data/dagger/figure.js';
import { DaggerBlades } from '../../entities/dagger/DaggerBlades.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { Easing } from '../../cinematics/Easing.js';

const { fly: FLY, home: HOME, size: SIZE, spacing: SPACING, sag: SAG, wave: WAVE, into: INTO } = DAGGER_THROW;

export class ThrownChain {
  constructor() {
    this.reset();
  }

  reset() {
    this.shown = 0;
    this.age = 0;
    this.target = null;
    this.until = -Infinity;
    this.spot = null;
  }

  keep(until) {
    this.until = until;
  }

  goal(player, clock) {
    const { string } = player;
    const target = string.follow?.thrown && string.follows(clock) ? string.follow.target : clock < this.until ? this.target : null;
    return target?.alive ? target : null;
  }

  update(realDt, player, clock) {
    const target = this.goal(player, clock);
    this.age += realDt;
    if (target && target !== this.target) this.age = 0;
    if (target) this.target = target;
    if (target || this.shown > 0) this.spot = ThrownChain.stuck(player, this.target) ?? this.spot;
    this.shown = Easing.clamp01(this.shown + (target ? realDt / FLY : -realDt / HOME));
    if (this.shown === 0) this.reset();
  }

  static stuck(player, target) {
    if (!target) return null;
    const angle = Math.atan2(target.y - player.y, target.x - player.x);
    const deep = target.radius * INTO;
    return { x: target.x - Math.cos(angle) * deep, y: target.y - Math.sin(angle) * deep };
  }

  render(ctx, player, clock) {
    if (this.shown <= 0 || !this.spot) return;
    const hand = player.body.hand(clock);
    const out = Easing.out(this.shown);
    const end = { x: hand.x + (this.spot.x - hand.x) * out, y: hand.y + (this.spot.y - hand.y) * out };
    const length = Math.hypot(end.x - hand.x, end.y - hand.y);
    if (length < SPACING * 2) return;
    const angle = Math.atan2(end.y - hand.y, end.x - hand.x);
    const loose = (1 - this.shown) * WAVE;
    const pointAt = (t) => {
      const away = Math.sin(t * Math.PI) * SAG * Math.min(1, length / 160) * (0.35 + 0.65 * this.shown) + Math.sin(t * 9 - this.age * 26) * loose * Math.sin(t * Math.PI);
      return { x: hand.x + (end.x - hand.x) * t - Math.sin(angle) * away, y: hand.y + (end.y - hand.y) * t + Math.cos(angle) * away };
    };
    const { chain, blade, cuff } = player.dagger;
    ctx.save();
    ctx.globalAlpha *= 0.4 + 0.6 * this.shown;
    ChainLine.along(ctx, pointAt, Math.round(length / SPACING), SIZE, chain);
    DaggerBlades.render(ctx, { blade, cuff, chain, ink: DAGGER_BODY.ink }, { ...end, angle });
    ctx.restore();
  }
}
