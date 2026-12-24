import { SeededRandom } from '../../../render/SeededRandom.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';
import { Clay, TRAIT } from './Clay.js';

const TAU = Math.PI * 2;

export class PineShape {
  static build({ tiers, points, seed, under = true }) {
    const random = new SeededRandom(seed);
    const [deep, bright] = [Clay.color('needleDeep'), Clay.color('needle')];
    const data = Clay.paint(Shapes.tube([[0, -0.3, 0], [0, 0.3, 0]], [0.055, 0.04], 6), Clay.color('trunk'), TRAIT.wood);
    for (let tier = 0; tier < tiers; tier++) {
      const share = tier / tiers;
      const low = 0.13 + share * 0.78;
      const wide = 0.33 * (1 - share) ** 0.85 + 0.035;
      const high = low + (1.02 - low) * (tier === tiers - 1 ? 1 : 0.5);
      data.push(...PineShape.skirt({ low, high, wide, points, turn: random.range(0, TAU), random, deep, bright: Vec.scale(bright, 0.8 + share * 0.45), under }));
    }
    return data;
  }

  static skirt({ low, high, wide, points, turn, random, deep, bright, under }) {
    const lean = [random.range(-0.02, 0.02), random.range(-0.02, 0.02)];
    const top = [lean[0], high, lean[1]];
    const rim = Array.from({ length: points * 2 }, (_, index) => {
      const tip = index % 2 === 0;
      const angle = turn + (index / (points * 2)) * TAU + random.range(-0.09, 0.09);
      const reach = wide * (tip ? random.range(0.88, 1.12) : random.range(0.56, 0.68));
      return { tip, at: [Math.cos(angle) * reach + lean[0], low + (tip ? -0.05 * random.range(0.6, 1.4) : 0.045) , Math.sin(angle) * reach + lean[1]], angle };
    });
    const out = ({ angle }, up) => Vec.unit([Math.cos(angle), up, Math.sin(angle)]);
    const data = [];
    const corner = (at, normal, color) => data.push(...at, ...normal, ...color, TRAIT.leaf);
    const crown = Vec.mix(deep, bright, 0.35);
    rim.forEach((spot, index) => {
      const next = rim[(index + 1) % rim.length];
      const middle = { angle: spot.angle + TAU / rim.length / 2 };
      corner(top, out(middle, 0.9), crown);
      corner(next.at, out(next, next.tip ? 1.1 : 0.35), next.tip ? bright : deep);
      corner(spot.at, out(spot, spot.tip ? 1.1 : 0.35), spot.tip ? bright : deep);
      if (!under) return;
      const heart = [lean[0], low + 0.07, lean[1]];
      const dark = Vec.scale(deep, 0.5);
      [heart, spot.at, next.at].forEach((at) => corner(at, [0, -1, 0], dark));
    });
    return data;
  }
}
