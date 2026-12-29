const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const TINY = 0.004;

export class Sculpt {
  static ball(x, y, z, { at, size }) {
    const [a, b, c] = [(x - at[0]) / size[0], (y - at[1]) / size[1], (z - at[2]) / size[2]];
    const near = Math.hypot(a, b, c);
    const steep = Math.hypot(a / size[0], b / size[1], c / size[2]);
    return steep < 1e-6 ? -Math.min(...size) : (near * (near - 1)) / steep;
  }

  static limb(x, y, z, { from, to }) {
    const way = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const own = [x - from[0], y - from[1], z - from[2]];
    const share = Math.max(0, Math.min(1, (own[0] * way[0] + own[1] * way[1] + own[2] * way[2]) / (way[0] ** 2 + way[1] ** 2 + way[2] ** 2)));
    return Math.hypot(own[0] - way[0] * share, own[1] - way[1] * share, own[2] - way[2] * share) - (from[3] + (to[3] - from[3]) * share);
  }

  static box(x, y, z, { at, half, round }) {
    const [a, b, c] = [Math.abs(x - at[0]) - half[0] + round, Math.abs(y - at[1]) - half[1] + round, Math.abs(z - at[2]) - half[2] + round];
    return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - round;
  }

  static bell(x, y, z, { low, high, rings, deep, folds }) {
    const share = Math.max(0, Math.min(1, (y - low) / (high - low)));
    const place = share * (rings.length - 1);
    const index = Math.min(rings.length - 2, Math.floor(place));
    const t = place - index;
    const ring = rings[index] + (rings[index + 1] - rings[index]) * t * t * (3 - 2 * t);
    const wave = folds.depth * (1 - share) ** 1.5 * (Math.sin(Math.atan2(z, x) * folds.count) + 0.5 * Math.sin(Math.atan2(z, x) * folds.fine + 1));
    const side = (Math.hypot(x, z / deep) - ring - wave) * 0.72;
    return Math.max(side, low - y, y - high);
  }

  static hoop(x, y, z, { at, reach, thick, tilt = 0, deep = 1 }) {
    const [a, b, c] = [x - at[0], y - at[1], (z - at[2]) / deep];
    const high = b * Math.cos(tilt) - a * Math.sin(tilt);
    const flat = a * Math.cos(tilt) + b * Math.sin(tilt);
    return Math.hypot(Math.hypot(flat, c) - reach, high * 0.62) - thick;
  }

  static distance(shapes, x, y, z) {
    let found = Infinity;
    for (const shape of shapes) {
      let own = Sculpt[shape.kind](x, y, z, shape);
      if (shape.mirror) own = Math.min(own, Sculpt[shape.kind](-x, y, z, shape));
      const soft = shape.soft ?? 0.001;
      if (shape.cut) {
        const near = Math.max(soft - Math.abs(found + own), 0) / soft;
        found = Math.max(found, -own) + near * near * soft * 0.25;
      } else if (found === Infinity) found = own;
      else {
        const near = Math.max(soft - Math.abs(found - own), 0) / soft;
        found = Math.min(found, own) - near * near * soft * 0.25;
      }
    }
    return found;
  }

  static normal(shapes, [x, y, z]) {
    const at = (a, b, c) => Sculpt.distance(shapes, x + a, y + b, z + c);
    const way = [at(TINY, 0, 0) - at(-TINY, 0, 0), at(0, TINY, 0) - at(0, -TINY, 0), at(0, 0, TINY) - at(0, 0, -TINY)];
    const long = Math.hypot(...way) || 1;
    return way.map((value) => value / long);
  }

  static mesh({ from, to, step, shapes }) {
    const count = from.map((low, axis) => Math.ceil((to[axis] - low) / step) + 1);
    const [wide, tall, deep] = count;
    const at = (x, y, z) => x + wide * (y + tall * z);
    const field = new Float32Array(wide * tall * deep);
    for (let z = 0; z < deep; z++) for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) field[at(x, y, z)] = Sculpt.distance(shapes, from[0] + x * step, from[1] + y * step, from[2] + z * step);
    const points = new Map();
    for (let z = 0; z < deep - 1; z++) for (let y = 0; y < tall - 1; y++) for (let x = 0; x < wide - 1; x++) {
      const spot = Sculpt.middle(CORNERS.map(([a, b, c]) => field[at(x + a, y + b, z + c)]));
      if (!spot) continue;
      const point = [from[0] + (x + spot[0]) * step, from[1] + (y + spot[1]) * step, from[2] + (z + spot[2]) * step];
      points.set(at(x, y, z), [...point, ...Sculpt.normal(shapes, point)]);
    }
    return Sculpt.skin(field, points, count, at);
  }

  static middle(values) {
    let crossings = 0;
    const sum = [0, 0, 0];
    for (const [a, b] of EDGES) {
      if (values[a] < 0 === values[b] < 0) continue;
      const share = values[a] / (values[a] - values[b]);
      crossings++;
      for (let axis = 0; axis < 3; axis++) sum[axis] += CORNERS[a][axis] + (CORNERS[b][axis] - CORNERS[a][axis]) * share;
    }
    return crossings ? sum.map((value) => value / crossings) : null;
  }

  static skin(field, points, [wide, tall, deep], at) {
    const faces = [];
    const side = (flip, ...cells) => {
      const [a, b, c, d] = cells.map((cell) => points.get(cell));
      if (a && b && c && d) faces.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
    };
    for (let z = 1; z < deep - 1; z++) for (let y = 1; y < tall - 1; y++) for (let x = 1; x < wide - 1; x++) {
      const inside = field[at(x, y, z)] < 0;
      if (inside !== field[at(x + 1, y, z)] < 0) side(!inside, at(x, y - 1, z - 1), at(x, y, z - 1), at(x, y, z), at(x, y - 1, z));
      if (inside !== field[at(x, y + 1, z)] < 0) side(!inside, at(x - 1, y, z - 1), at(x - 1, y, z), at(x, y, z), at(x, y, z - 1));
      if (inside !== field[at(x, y, z + 1)] < 0) side(!inside, at(x - 1, y - 1, z), at(x, y - 1, z), at(x, y, z), at(x - 1, y, z));
    }
    const data = new Float32Array(faces.length * 6);
    faces.forEach((point, index) => data.set(point, index * 6));
    return data;
  }
}
