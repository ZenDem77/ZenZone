import { Tint } from '../../worldEnd/Tint.js';
import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';

export const TRAIT = { plain: 0, leaf: 1, light: 2, stone: 3, wood: 4 };

export class Clay {
  static color(name) {
    return Tint.linear(SOLID_MORNING.colors[name] ?? name);
  }

  static paint(shape, color, trait = TRAIT.plain) {
    const data = [];
    for (let index = 0; index < shape.length; index += 6) data.push(...shape.slice(index, index + 6), ...color, trait);
    return data;
  }

  static boulder(level, random, { square = 5, rough = 0.12 } = {}) {
    const tilt = Array.from({ length: 9 }, () => random.range(-3, 3));
    const lump = ([x, y, z]) => 1 + rough * (Math.sin(x * 3.1 + tilt[0]) * Math.cos(y * 2.7 + tilt[1]) + 0.6 * Math.sin(z * 4.3 + tilt[2] + x * 2));
    const shaped = (point) => {
      const size = (Math.abs(point[0]) ** square + Math.abs(point[1]) ** square + Math.abs(point[2]) ** square) ** (1 / square);
      return Vec.scale(point, lump(point) / size);
    };
    const ball = Shapes.ball(level);
    const out = [];
    for (let index = 0; index < ball.length; index += 6) {
      const point = [ball[index], ball[index + 1], ball[index + 2]];
      const side = Vec.unit(Vec.cross(Math.abs(point[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], point));
      const top = Vec.cross(point, side);
      const at = shaped(point);
      const across = Vec.sub(shaped(Vec.unit(Vec.add(point, side, 0.12))), at);
      const along = Vec.sub(shaped(Vec.unit(Vec.add(point, top, 0.12))), at);
      out.push(...at, ...Vec.unit(Vec.cross(across, along)));
    }
    return out;
  }
}
