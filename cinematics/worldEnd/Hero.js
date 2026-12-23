import { InkContext } from '../../render/InkContext.js';

export class Hero {
  constructor(player) {
    this.id = [player.classDef.id, ...player.path].join('-');
    this.puppet = new player.constructor(player.classDef, 0, 0);
    this.puppet.setLook(player.path.at(-1));
    this.look = player.look;
    this.radius = this.puppet.radius;
    this.color = player.color;
    this.accent = this.puppet.look?.accent ?? '#9fd8ff';
  }

  render(ctx, x, y, scale, { angle = -Math.PI / 2, time = 0, ink = null } = {}) {
    this.puppet.aimAngle = angle;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    this.puppet.renderSilhouette(ink ? InkContext.wrap(ctx, ink) : ctx, time);
    ctx.restore();
  }
}
