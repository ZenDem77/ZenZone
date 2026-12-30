import { ChainLine } from './ChainLine.js';

export class DaggerBlades {
  static traceBlade(ctx, length) {
    ctx.beginPath();
    ctx.moveTo(6, -3.6);
    ctx.quadraticCurveTo(length * 0.55, -6.2, length, 1.2);
    ctx.quadraticCurveTo(length * 0.6, 3.4, length * 0.34, 3.1);
    ctx.lineTo(length * 0.3, 5.4);
    ctx.lineTo(6, 3.4);
    ctx.closePath();
  }

  static line(ctx, points, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }

  static render(ctx, { blade, cuff, chain, ink }, { x, y, angle, flash = null }) {
    const { length, steel, edge, grip } = blade;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    DaggerBlades.traceBlade(ctx, length);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = flash ?? steel;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.quadraticCurveTo(length * 0.55, -6.4, length, 1);
    ctx.stroke();
    ctx.restore();
    DaggerBlades.line(ctx, [[-9, 0], [4, 0]], ink, 7);
    DaggerBlades.line(ctx, [[-9, 0], [4, 0]], flash ?? grip, 3.4);
    DaggerBlades.line(ctx, [[6, -6.5], [4.6, 6.5]], ink, 5.6);
    DaggerBlades.line(ctx, [[6, -6.5], [4.6, 6.5]], flash ?? cuff, 2.6);
    ChainLine.link(ctx, -12.5, 0, 0, 3.4, false, chain);
    ctx.restore();
  }
}
