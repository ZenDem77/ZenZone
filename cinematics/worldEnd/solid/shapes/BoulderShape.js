import { Vec } from '../gl/Vec.js';
import { Shapes } from './Shapes.js';

const CUTS = 15;
const DEPTH = [0.56, 0.9];
const ROUGH = 0.035;

export class BoulderShape {
  static build(random, level) {
    const way = () => Vec.unit([random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)]);
    const cuts = Array.from({ length: CUTS }, () => ({ normal: way(), depth: random.range(...DEPTH) }));
    const rough = new Map();
    const shape = (corner) => {
      const reach = cuts.reduce((least, { normal, depth }) => {
        const facing = Vec.dot(corner, normal);
        return facing > 0.05 ? Math.min(least, depth / facing) : least;
      }, 1.12);
      const key = corner.map((part) => part.toFixed(4)).join();
      if (!rough.has(key)) rough.set(key, random.range(1 - ROUGH, 1 + ROUGH));
      return Vec.scale(corner, reach * rough.get(key));
    };
    const ball = Shapes.ball(level);
    const data = [];
    for (let index = 0; index < ball.length; index += 18) data.push(...Shapes.triangle(...[0, 6, 12].map((step) => shape(ball.slice(index + step, index + step + 3)))));
    return data;
  }
}
