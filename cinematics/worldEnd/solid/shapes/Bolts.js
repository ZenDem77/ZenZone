import { SeededRandom } from '../../../../render/SeededRandom.js';
import { Vec } from '../gl/Vec.js';

const TAU = Math.PI * 2;

export class Bolts {
  static path(random, from, to, jag, depth = 5) {
    let points = [from, to];
    for (let round = 0; round < depth; round++) {
      const reach = Vec.length(Vec.sub(to, from)) * jag * 0.56 ** round;
      points = points.flatMap((point, index) => {
        if (index === points.length - 1) return [point];
        const middle = Vec.mix(point, points[index + 1], random.range(0.4, 0.6));
        return [point, Vec.add(middle, [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], reach)];
      });
    }
    return points;
  }

  static strike(seed, ends, { jag, branches, reach }) {
    const random = new SeededRandom(seed);
    const [from, to] = ends(random);
    const main = Bolts.path(random, from, to, jag);
    const side = Array.from({ length: branches }, () => {
      const start = random.int(3, main.length - 6);
      const along = Vec.unit(Vec.sub(main[start + 3], main[start]));
      const away = Vec.unit(Vec.add(along, [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], 0.9));
      return Bolts.path(random, main[start], Vec.add(main[start], away, reach * random.range(0.5, 1)), jag, 4);
    });
    return { main, side, heart: main[Math.floor(main.length / 2)], turn: random.range(0, TAU) };
  }

  static draw(streaks, { main, side }, { width, color, glow, power }) {
    const line = (points, wide, strength) => points.forEach((point, index) => {
      if (!index) return;
      const thin = 1 - (0.75 * index) / points.length;
      streaks.add(points[index - 1], point, wide * width * (strength < 1 ? thin : 1), Vec.scale(color, power * strength * 3), 0.05);
      streaks.add(points[index - 1], point, wide * width * 9, Vec.scale(glow, power * strength * 0.16), 1);
    });
    line(main, 1, 1);
    side.forEach((points) => line(points, 0.55, 0.6));
  }
}
