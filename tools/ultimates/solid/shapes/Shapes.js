import { Vec } from '../gl/Vec.js';

const TAU = Math.PI * 2;
const GOLD = (1 + Math.sqrt(5)) / 2;
const CORNERS = [[-1, GOLD, 0], [1, GOLD, 0], [-1, -GOLD, 0], [1, -GOLD, 0], [0, -1, GOLD], [0, 1, GOLD], [0, -1, -GOLD], [0, 1, -GOLD], [GOLD, 0, -1], [GOLD, 0, 1], [-GOLD, 0, -1], [-GOLD, 0, 1]];
const SIDES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

export class Shapes {
  static ball(level, rough = 0, random = null) {
    let corners = CORNERS.map(Vec.unit);
    let sides = SIDES;
    for (let round = 0; round < level; round++) {
      const middles = new Map();
      const half = (a, b) => {
        const key = a < b ? `${a},${b}` : `${b},${a}`;
        if (!middles.has(key)) {
          corners.push(Vec.unit(Vec.add(corners[a], corners[b])));
          middles.set(key, corners.length - 1);
        }
        return middles.get(key);
      };
      sides = sides.flatMap(([a, b, c]) => {
        const [x, y, z] = [half(a, b), half(b, c), half(c, a)];
        return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]];
      });
    }
    if (rough) corners = corners.map((corner) => corner.map((value) => value * (1 - rough + rough * 2 * random.next())));
    return sides.flatMap((side) => {
      const points = side.map((index) => corners[index]);
      return rough ? Shapes.triangle(...points) : points.flatMap((point) => [...point, ...point]);
    });
  }

  static triangle(a, b, c) {
    const normal = Vec.unit(Vec.cross(Vec.sub(b, a), Vec.sub(c, a)));
    return [...a, ...normal, ...b, ...normal, ...c, ...normal];
  }

  static quad(a, b, c, d) {
    return [...Shapes.triangle(a, b, c), ...Shapes.triangle(a, c, d)];
  }

  static box({ x = 0, y0, y1, w0, w1 = w0, d0, d1 = d0 }) {
    const ring = (y, w, d) => [[x - w, y, d], [x + w, y, d], [x + w, y, -d], [x - w, y, -d]];
    const low = ring(y0, w0, d0);
    const high = ring(y1, w1, d1);
    const walls = [0, 1, 2, 3].flatMap((index) => Shapes.quad(low[index], low[(index + 1) % 4], high[(index + 1) % 4], high[index]));
    return [...walls, ...Shapes.quad(...high), ...Shapes.quad(...low.toReversed())];
  }

  static blade(profile, start, length, ridge, grow = 0) {
    const rings = profile.map(([along, half], index) => {
      const wide = half + (half > 0.02 ? grow : 0);
      const y = start + along * length + (index === profile.length - 1 ? grow * 1.6 : index === 0 ? -grow : 0);
      return [[-wide, y, 0], [0, y, Math.min(ridge, wide * 0.5) + grow], [wide, y, 0], [0, y, -Math.min(ridge, wide * 0.5) - grow]];
    });
    return rings.slice(1).flatMap((ring, index) => [0, 1, 2, 3].flatMap((side) => {
      const next = (side + 1) % 4;
      return Shapes.quad(rings[index][side], rings[index][next], ring[next], ring[side]);
    }));
  }

  static tube(points, radius, sides = 7) {
    const rings = points.map((point, index) => {
      const along = Vec.unit(Vec.sub(points[Math.min(points.length - 1, index + 1)], points[Math.max(0, index - 1)]));
      const side = Vec.unit(Vec.cross(along, [0, 0, 1]));
      const top = Vec.cross(side, along);
      const wide = Array.isArray(radius) ? radius[index] : radius;
      return Array.from({ length: sides }, (_, step) => {
        const normal = Vec.add(Vec.scale(side, Math.cos((step / sides) * TAU)), top, Math.sin((step / sides) * TAU));
        return { point: Vec.add(point, normal, wide), normal };
      });
    });
    const corner = ({ point, normal }) => [...point, ...normal];
    return rings.slice(1).flatMap((ring, index) => ring.flatMap((_, step) => {
      const next = (step + 1) % sides;
      const [a, b, c, d] = [rings[index][step], rings[index][next], ring[next], ring[step]];
      return [...corner(a), ...corner(c), ...corner(b), ...corner(a), ...corner(d), ...corner(c)];
    }));
  }

  static card(points, half) {
    const flat = Shapes.isTurned(points) ? points.toReversed() : points;
    const faces = Shapes.cut(flat);
    const at = ([x, z], y) => [x, y, z];
    const lids = faces.flatMap(([a, b, c]) => [...Shapes.triangle(at(a, half), at(c, half), at(b, half)), ...Shapes.triangle(at(a, -half), at(b, -half), at(c, -half))]);
    const walls = flat.flatMap((point, index) => {
      const next = flat[(index + 1) % flat.length];
      return Shapes.quad(at(point, -half), at(point, half), at(next, half), at(next, -half));
    });
    return [...lids, ...walls];
  }

  static area(points) {
    return points.reduce((sum, [x, y], index) => {
      const [nx, ny] = points[(index + 1) % points.length];
      return sum + x * ny - nx * y;
    }, 0) / 2;
  }

  static isTurned(points) {
    return Shapes.area(points) < 0;
  }

  static cut(points) {
    const left = points.map((_, index) => index);
    const faces = [];
    const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let guard = points.length * points.length;
    while (left.length > 3 && guard-- > 0) {
      const index = left.findIndex((_, at) => {
        const [a, b, c] = [left.at(at - 1), left[at], left[(at + 1) % left.length]].map((spot) => points[spot]);
        if (side(a, b, c) <= 1e-9) return false;
        return left.every((spot) => {
          const p = points[spot];
          if (p === a || p === b || p === c) return true;
          return side(a, b, p) < 0 || side(b, c, p) < 0 || side(c, a, p) < 0;
        });
      });
      if (index < 0) break;
      faces.push([left.at(index - 1), left[index], left[(index + 1) % left.length]].map((spot) => points[spot]));
      left.splice(index, 1);
    }
    if (left.length === 3) faces.push(left.map((spot) => points[spot]));
    return faces;
  }

  static smoothLoop(points, steps = 4) {
    const middle = ([ax, ay], [bx, by]) => [(ax + bx) / 2, (ay + by) / 2];
    return points.flatMap((point, index) => {
      const from = middle(points.at(index - 1), point);
      const to = middle(point, points[(index + 1) % points.length]);
      return Array.from({ length: steps }, (_, step) => {
        const t = step / steps;
        const s = 1 - t;
        return [s * s * from[0] + 2 * s * t * point[0] + t * t * to[0], s * s * from[1] + 2 * s * t * point[1] + t * t * to[1]];
      });
    });
  }
}
