import { TearArt } from '../../render/zen/TearArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { GroundHazard } from '../dungeon/GroundHazard.js';

export class Tear extends GroundHazard {
  constructor(owner, { arcDegrees = 0, ...settings }) {
    super(owner, { ...settings, drawLanded: TearArt.snap });
    this.arcDegrees = arcDegrees;
    this.seed = TearArt.seedOf(owner);
  }

  covers(target) {
    if (this.isLane) return super.covers(target);
    const reach = this.width / 2 + target.radius;
    const away = Math.hypot(target.x - this.x, target.y - this.y);
    return Math.abs(away - this.radius) < reach && CombatSystem.circleInArc(this, this.angle, this.radius + this.width / 2, this.arcDegrees, target);
  }

  trace(ctx, share) {
    if (this.isLane) {
      super.trace(ctx, share);
      return;
    }
    const half = (this.arcDegrees * Math.PI) / 360;
    const thick = (this.width / 2) * share;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + thick, -half, half);
    ctx.arc(0, 0, this.radius - thick, half, -half, true);
    ctx.closePath();
  }

  render(ctx) {
    super.render(ctx);
    if (!this.landed) TearArt.open(ctx, this);
  }
}
