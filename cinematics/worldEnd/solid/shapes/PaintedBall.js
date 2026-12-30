import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';

export class PaintedBall {
  static paint(hero) {
    const { size, share } = HERO_MODEL.paint;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = hero.color;
    ctx.fillRect(0, 0, size, size);
    ctx.translate(size / 2, size / 2);
    ctx.scale((size * share) / hero.radius, (size * share) / hero.radius);
    hero.puppet.aimAngle = -Math.PI / 2;
    if (hero.puppet.katana || hero.puppet.scythe || hero.puppet.dagger) hero.puppet.body.figure.paint(ctx, hero.radius, -Math.PI / 2);
    else hero.puppet.look?.renderFront(ctx, { x: 0, y: 0, radius: hero.radius, aimAngle: -Math.PI / 2 }, 0);
    return canvas;
  }
}
