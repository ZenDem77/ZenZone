import { ReaperPose } from '../../entities/reaper/ReaperPose.js';
import { InkContext } from '../../render/InkContext.js';

export class ReaperGhost {
  constructor(player, { life, opacity, color, line, x = player.x, y = player.y, wait = 0, move = null, facing = null, drift = 0 }) {
    const { body } = player;
    this.at = { x, y, radius: player.radius };
    this.figure = body.figure.still(x - player.x, y - player.y);
    this.pose = move ? { ...ReaperPose.at(move), look: 0 } : body.motion.shown(body.motion.clock ?? 0);
    this.facing = facing ?? body.facing;
    Object.assign(this, { life, opacity, color, line, drift });
    this.age = -wait;
  }

  get alive() {
    return this.age < this.life;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    if (this.age < 0) return;
    const share = this.age / this.life;
    const slide = this.drift * share;
    ctx.save();
    ctx.globalAlpha *= this.opacity * (1 - share) ** 1.2;
    ctx.translate(Math.cos(this.facing) * slide, Math.sin(this.facing) * slide);
    this.figure.render(InkContext.wrap(ctx, { paper: this.color, ink: this.line }), this.at, this.pose, this.facing, { color: this.color, flash: this.color });
    ctx.restore();
  }
}
