import { CONFIG } from '../data/config.js';
import { GroundLight } from './GroundLight.js';

export class WaypointRenderer {
  static render(ctx, { x, y, unlocked }, time) {
    const { lift, size, bob, light, awake, asleep } = CONFIG.landscape.waypoint;
    const height = y - lift + Math.sin(time * bob.rate + x) * bob.amount;
    const colors = unlocked ? awake : asleep;
    if (unlocked) GroundLight.render(ctx, x, y, size * 2, light);
    ctx.save();
    ctx.translate(x, height);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = colors.outline;
    const turn = unlocked ? Math.cos(time * bob.spin) * 0.3 : 0.2;
    const shape = (color, points) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      points.forEach(([px, py], index) => (index === 0 ? ctx.moveTo(px * size, py * size) : ctx.lineTo(px * size, py * size)));
      ctx.closePath();
      ctx.fill();
    };
    shape(colors.side, [[0, -1.5], [0.8, 0], [0, 1.5], [-0.8, 0]]);
    ctx.stroke();
    shape(colors.face, [[0, -1.5], [turn, 0], [0, 1.5], [-0.8, 0]]);
    if (unlocked) {
      ctx.strokeStyle = colors.face;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 1.7, size * 0.5, Math.sin(time * 0.7) * 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
