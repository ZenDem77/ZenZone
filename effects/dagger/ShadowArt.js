import { DAGGER_PRINT } from '../../data/dagger/effects.js';
import { DaggerPose } from '../../entities/dagger/DaggerPose.js';
import { Easing } from '../../cinematics/Easing.js';

const { opacity: OPACITY, rise: RISE, burn: BURN, lunge: LUNGE, flicker: FLICKER, eye: EYE } = DAGGER_PRINT;

export class ShadowArt {
  constructor(player, { pose, x, y, facing }) {
    this.owner = player;
    this.figure = player.body.figure;
    this.pose = { ...DaggerPose.at(pose.id, pose.time), look: 0, pace: 0 };
    this.at = { x, y, radius: player.radius };
    this.facing = facing;
    this.age = 0;
    this.slide = 0;
    this.goal = 0;
    this.burning = null;
  }

  get alive() {
    return this.burning === null || this.burning < BURN;
  }

  lunge(target, last) {
    const distance = Math.hypot(target.x - this.at.x, target.y - this.at.y);
    this.facing = Math.atan2(target.y - this.at.y, target.x - this.at.x);
    this.goal = Math.min(LUNGE.most, distance * LUNGE.share);
    if (last) this.burn();
  }

  burn() {
    this.burning ??= 0;
  }

  update(realDt) {
    this.age += realDt;
    if (this.burning !== null) this.burning += realDt;
    this.slide += (this.goal - this.slide) * (1 - Math.exp(-realDt / (LUNGE.time / 3)));
    if (this.goal > 0 && this.goal - this.slide < 1 && this.burning === null) this.goal = 0;
  }

  get strength() {
    const rising = Math.min(1, this.age / RISE);
    const left = 1 - Easing.clamp01((this.burning ?? 0) / BURN);
    const flicker = 1 - FLICKER.size * (0.5 + 0.5 * Math.sin(this.age * FLICKER.rate));
    return rising * left ** 1.2 * flicker * (this.owner.hushed ?? 1);
  }

  renderUnder(ctx) {
    const left = 1 - Easing.clamp01((this.burning ?? 0) / BURN);
    const { x, y, radius } = this.at;
    const body = { x: x + Math.cos(this.facing) * this.slide, y: y + Math.sin(this.facing) * this.slide, radius: radius * (0.72 + 0.28 * left) };
    this.figure.renderShade(ctx, body, this.pose, this.facing, { opacity: OPACITY * this.strength, share: 1 - left * 0.7, eye: EYE });
  }
}
