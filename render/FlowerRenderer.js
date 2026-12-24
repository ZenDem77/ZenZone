import { FLOWER_LOOK } from '../data/friends.js';

export class FlowerRenderer {
  static flower(ctx, x, y, turn = 0, scale = 1) {
    const { stem, leaf, petal, shade, heart, petals, size, stemLength } = FLOWER_LOOK;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(scale, scale);
    ctx.strokeStyle = stem;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, stemLength * 0.5, 0, stemLength);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(6, stemLength * 0.6, 6, 2.6, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = shade;
    ctx.fillStyle = petal;
    for (let index = 0; index < petals; index++) {
      const angle = (index / petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * size * 0.62, Math.sin(angle) * size * 0.62, size * 0.6, size * 0.36, angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = heart;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  static row(ctx, x, y, count, { gap = 24, shown = count } = {}) {
    for (let index = 0; index < count; index++) {
      const opacity = Math.min(1, Math.max(0, shown - index));
      if (opacity <= 0) return;
      ctx.save();
      ctx.globalAlpha *= opacity;
      FlowerRenderer.flower(ctx, x + (index - (count - 1) / 2) * gap, y + (index % 2) * 5, (index - (count - 1) / 2) * 0.16);
      ctx.restore();
    }
  }
}
