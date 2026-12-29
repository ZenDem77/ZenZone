import { MOONGLASS_VIEW } from '../data/arena.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { MoonSign } from './MoonSign.js';

const FRONT = [[-23, 0], [-21, -96], [-8, -116], [11, -111], [20, -92], [23, 0]];
const SIDE = [[23, 0], [20, -92], [11, -111], [20, -106], [29, -88], [31, -4]];
const FOOT = [[-31, 6], [-28, -7], [33, -7], [36, 6]];
const MARKS = [-13, 0, 13];

export class MoonstonePainter {
  static paint(ctx, [sign, color, marks]) {
    const { colors } = MOONGLASS_VIEW;
    const block = (fill, points) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = colors.ink;
    block(colors.stepSide, SIDE);
    block(colors.step, FRONT);
    block(colors.stepSide, FOOT);
    GlowDisc.render(ctx, 0, -68, 32, color, 0.45);
    MoonSign.draw(ctx, sign, 0, -70, 17, colors.ink);
    MoonSign.draw(ctx, sign, 0, -71, 15, color);
    MARKS.forEach((x, index) => {
      const earned = marks[index] === '1';
      if (earned) GlowDisc.render(ctx, x, -28, 13, colors.moon, 0.7);
      MoonSign.draw(ctx, 'star', x, -28, 6, earned ? '#fff3bf' : colors.stepSide);
    });
    ctx.restore();
  }
}
