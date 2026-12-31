import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';

const { copies: COPIES, near: NEAR } = DAGGER_WIRE_ART.speed.smear;

export class SmearBody {
  static render(ctx, player, clock, angle, strength) {
    const { body, x, y, radius } = player;
    const pose = body.shown(clock);
    for (const { back, stretch, slim, color, opacity } of COPIES) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.translate(-back * strength + NEAR, 0);
      ctx.scale(1 + (stretch - 1) * strength, 1 - (1 - slim) * strength);
      ctx.translate(-NEAR, 0);
      ctx.rotate(-angle);
      body.figure.renderShade(ctx, { x: 0, y: 0, radius }, pose, body.facing, { share: 1, eye: null, color, opacity: opacity * strength });
      ctx.restore();
    }
  }
}
