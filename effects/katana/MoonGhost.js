import { KatanaPose } from '../../entities/katana/KatanaPose.js';
import { InkContext } from '../../render/InkContext.js';

export class MoonGhost {
  constructor(player, { life, opacity, x = player.x, y = player.y, wait = 0, cut = null, origin = player, color = '#cbbfff', line = '#ffffff', move = null, facing = null, clock = player.lastDashAt }) {
    const { body } = player;
    this.at = { x, y, radius: player.radius };
    this.figure = body.figure.still(x - origin.x, y - origin.y);
    this.pose = move ? MoonGhost.caught(move) : body.motion.shown(clock);
    this.facing = facing ?? body.facing;
    Object.assign(this, { life, opacity, cut, color, line });
    this.age = -wait;
  }

  static caught(move) {
    const action = KatanaPose.action(move);
    return { ...KatanaPose.sample(action, action.hit, action.keys[0].pose), look: 0 };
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
    ctx.save();
    ctx.globalAlpha = this.opacity * (1 - share) ** 1.3;
    if (this.cut === null || share < 0.2) this.paint(ctx);
    else [-1, 1].forEach((side) => this.renderHalf(ctx, side, (share - 0.2) / 0.8));
    ctx.restore();
  }

  renderHalf(ctx, side, share) {
    const { x, y } = this.at;
    const slip = 16 * (1 - (1 - share) ** 3) * side;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.cut);
    ctx.translate(slip, slip * 0.3);
    ctx.beginPath();
    ctx.rect(-180, side < 0 ? -180 : 0, 360, 180);
    ctx.clip();
    ctx.rotate(-this.cut);
    ctx.translate(-x, -y);
    this.paint(ctx);
    ctx.restore();
  }

  paint(ctx) {
    this.figure.render(InkContext.wrap(ctx, { paper: this.color, ink: this.line }), this.at, this.pose, this.facing, { color: this.color, flash: this.color });
  }
}
