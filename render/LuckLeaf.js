import { LUCK } from '../data/usableItems.js';

const TAU = Math.PI * 2;

export class LuckLeaf {
  static at(time) {
    const { every, lasts, turns, reach, flat, lift, rise } = LUCK.leaf;
    const share = (time % every) / lasts;
    if (share >= 1) return null;
    const angle = share * turns * TAU - Math.PI / 2;
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * flat + lift - rise * share, front: Math.sin(angle) >= 0, turn: angle, fade: Math.sin(Math.PI * share) ** 0.5 };
  }

  static render(ctx, { x, y }, time, front) {
    const leaf = LuckLeaf.at(time);
    if (!leaf || leaf.front !== front) return;
    const { size, tilt } = LUCK.leaf;
    ctx.save();
    ctx.globalAlpha *= leaf.fade;
    ctx.translate(x + leaf.x, y + leaf.y);
    ctx.rotate(Math.sin(leaf.turn * 2) * tilt);
    LuckLeaf.clover(ctx, size);
    ctx.restore();
  }

  static clover(ctx, size) {
    const { stem, outline } = LUCK.leaf;
    ctx.lineCap = 'round';
    ctx.strokeStyle = stem;
    ctx.lineWidth = size * 0.22;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.1, size * 0.7, size * 0.5, size * 1.15);
    ctx.stroke();
    ctx.beginPath();
    for (let index = 0; index < 4; index++) {
      const angle = Math.PI / 4 + (index * TAU) / 4;
      const [cx, cy] = [Math.cos(angle) * size * 0.58, Math.sin(angle) * size * 0.58];
      ctx.moveTo(cx + size * 0.46, cy);
      ctx.arc(cx, cy, size * 0.46, 0, TAU);
    }
    ctx.strokeStyle = outline;
    ctx.lineWidth = size * 0.3;
    ctx.stroke();
    ctx.fillStyle = LUCK.color;
    ctx.fill();
  }
}
