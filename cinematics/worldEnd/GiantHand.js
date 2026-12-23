import { GIANT } from '../../data/worldEnd/giant.js';

const DEGREES = Math.PI / 180;

export class GiantHand {
  static finger(base, angle, bend, reach, thick) {
    const parts = [];
    let { x, y } = base;
    let heading = angle * DEGREES;
    GIANT.hand.bones.forEach(([length, from, to], index) => {
      if (index) heading += bend * DEGREES;
      const long = length * reach;
      const cos = Math.cos(heading);
      const sin = Math.sin(heading);
      const place = (along, across) => ({ x: x + cos * along - sin * across, y: y + sin * along + cos * across });
      const wide = from * thick;
      const thin = to * thick;
      const last = index === GIANT.hand.bones.length - 1;
      parts.push([place(-wide * 0.3, -wide * 0.8), place(0, -wide), place(long * (last ? 0.72 : 1), -thin), ...(last ? [place(long, -thin * 0.25), place(long, thin * 0.25)] : []), place(long * (last ? 0.72 : 1), thin), place(0, wide), place(-wide * 0.3, wide * 0.8)]);
      x += cos * long * 0.96;
      y += sin * long * 0.96;
    });
    return parts;
  }

  static parts(pose) {
    const { palm, arm, bases, thumb } = GIANT.hand;
    const point = ([x, y]) => ({ x, y });
    const fingers = bases.map((base, index) => GiantHand.finger(point(base), ...pose.slice(index * 3, index * 3 + 3), 1));
    return { palm: [arm.map(point), palm.map(point)], fingers: fingers.flat(), thumb: GiantHand.finger(point(thumb), ...pose.slice(12, 15), 1.2) };
  }

  static path(parts) {
    const path = new Path2D();
    parts.forEach((points) => {
      points.forEach(({ x, y }, index) => path[index ? 'lineTo' : 'moveTo'](x, y));
      path.closePath();
    });
    return path;
  }

  static render(ctx, { x, y, size, side, turn = 0, pose, layer, front, stars, light = 1 }) {
    const { palm, fingers, thumb } = GiantHand.parts(pose);
    const parts = { back: front === 'thumb' ? [...fingers, ...palm] : [...palm, ...thumb], front: front === 'thumb' ? thumb : fingers }[layer];
    const { rim, edge, fill, glow } = GIANT.colors;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * -side, size);
    ctx.rotate(turn);
    ctx.lineJoin = 'round';
    const paths = parts.map((part) => GiantHand.path([part]));
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
    ctx.strokeStyle = rim;
    ctx.globalAlpha = 0.45 + 0.55 * light;
    ctx.lineWidth = 9 / size;
    ctx.stroke(GiantHand.path(parts));
    ctx.restore();
    const shade = ctx.createLinearGradient(-0.8, -0.6, 1.5, 0.5);
    fill.forEach((color, index) => shade.addColorStop(index / (fill.length - 1), color));
    ctx.fillStyle = shade;
    paths.forEach((path) => {
      ctx.fill(path);
      ctx.save();
      ctx.clip(path);
      ctx.globalAlpha = 0.9;
      ctx.drawImage(stars, -1.6, -1.6, 4.4, 4.4);
      ctx.globalAlpha = 0.55 * light;
      ctx.strokeStyle = edge;
      ctx.lineWidth = 7 / size;
      ctx.translate(2.5 / size, 4 / size);
      ctx.stroke(path);
      ctx.restore();
    });
    ctx.restore();
  }
}
