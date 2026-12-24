import { WAYSTONE } from '../data/usableItems.js';
import { GroundLight } from './GroundLight.js';

const TAU = Math.PI * 2;

export class WaystoneRenderer {
  static render(ctx, { x, y }, time) {
    const { size, lift, bob, colors, light } = WAYSTONE;
    const height = -lift + Math.sin(time * bob.rate) * bob.amount;
    ctx.save();
    ctx.translate(x, y);
    GroundLight.render(ctx, 0, 0, size * 2.4, light);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.outline;
    for (let index = 0; index < 6; index++) {
      const angle = (index / 6) * TAU + 0.3;
      ctx.fillStyle = index % 3 ? colors.stone : colors.moss;
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * size * 1.05, Math.sin(angle) * size * 0.5, size * 0.36, size * 0.26, angle, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.translate(0, height);
    WaystoneRenderer.shard(ctx, size, colors);
    ctx.restore();
  }

  static shard(ctx, size, { face, side, rune }) {
    const trace = (points) => {
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(x * size, y * size));
      ctx.closePath();
    };
    trace([[-0.1, -1.35], [0.62, -0.45], [0.5, 0.7], [0, 1.2], [-0.62, 0.5], [-0.66, -0.55]]);
    ctx.fillStyle = side;
    ctx.fill();
    ctx.stroke();
    trace([[-0.1, -1.35], [0.12, -0.3], [0, 1.2], [-0.62, 0.5], [-0.66, -0.55]]);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = rune;
    ctx.lineWidth = Math.max(1, size * 0.11);
    ctx.beginPath();
    ctx.arc(size * 0.28, size * 0.1, size * 0.17, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
