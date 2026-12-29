import { ArenaRoster } from '../systems/ArenaRoster.js';

const PAD = 1.9;

export class BossPicture {
  static shelf = new Map();

  static of(entry, run, shade = null) {
    const key = `${entry.id}${shade ?? ''}`;
    if (!BossPicture.shelf.has(key)) BossPicture.shelf.set(key, BossPicture.paint(entry, run, shade));
    return BossPicture.shelf.get(key);
  }

  static paint(entry, run, shade) {
    const boss = ArenaRoster.create(entry, { x: 0, y: 0 }, run);
    boss.angle = Math.PI / 2;
    const half = Math.ceil(boss.radius * PAD);
    const canvas = Object.assign(document.createElement('canvas'), { width: half * 4, height: half * 4 });
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.translate(half, half);
    boss.render(ctx, 0);
    if (shade) {
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = shade;
      ctx.fillRect(-half, -half, half * 2, half * 2);
    }
    return { canvas, half };
  }

  static draw(ctx, entry, run, x, y, size, shade = null) {
    const { canvas } = BossPicture.of(entry, run, shade);
    ctx.drawImage(canvas, x - size / 2, y - size / 2, size, size);
  }
}
