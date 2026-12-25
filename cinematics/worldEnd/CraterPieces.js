import { SeededRandom } from '../../render/SeededRandom.js';
import { FLOOR } from '../../data/worldEnd/floor.js';
import { Shatter } from './Shatter.js';

const TAU = Math.PI * 2;
const plans = new Map();

export class CraterPieces {
  static of(version) {
    if (!plans.has(version)) plans.set(version, new CraterPieces(FLOOR[version]));
    return plans.get(version);
  }

  constructor({ rings, reach, swapped }) {
    this.reach = reach;
    this.random = new SeededRandom(FLOOR.seed);
    this.list = Shatter.cells(Shatter.circle(rings.at(-1)[0] * 1.2, 40), this.sites(rings))
      .filter(({ site }) => Math.hypot(site.x, site.y) < reach)
      .map(({ points }) => this.shape(points, swapped))
      .sort((a, b) => b.far - a.far);
    this.rifts = this.openRifts();
  }

  sites(rings) {
    const { random } = this;
    const { angle, reach } = FLOOR.loose;
    return rings.flatMap(([radius, count], index) => {
      const room = radius - (rings[index - 1]?.[0] ?? 0);
      const start = random.range(0, TAU);
      return Array.from({ length: count }, (_, step) => {
        const turn = start + ((step + random.range(-angle, angle)) / count) * TAU;
        const far = radius + room * random.range(-reach, reach);
        return { x: Math.cos(turn) * far, y: Math.sin(turn) * far };
      });
    });
  }

  shape(cell, swapped) {
    const { random, reach } = this;
    const { gap, turn, drop, depth, tone, lean } = FLOOR.slab;
    const center = Shatter.center(cell);
    const far = Math.min(1, Math.hypot(center.x, center.y) / reach);
    const near = 1 - far;
    const size = Math.sqrt(center.area / Math.PI);
    const shrink = 1 - (gap[0] + (gap[1] - gap[0]) * near) / size;
    const angle = random.range(-turn, turn) * near;
    const move = { x: random.range(-drop, drop) * near, y: random.range(-drop, drop) * near };
    const [cos, sin] = [Math.cos(angle) * shrink, Math.sin(angle) * shrink];
    const outline = CraterPieces.roughen(cell);
    const top = outline.map(({ x, y }) => ({ x: center.x + move.x + (x - center.x) * cos - (y - center.y) * sin, y: center.y + move.y + (x - center.x) * sin + (y - center.y) * cos }));
    return {
      outline, top, far, size,
      center: { x: center.x + move.x, y: center.y + move.y },
      way: Math.atan2(center.y, center.x),
      lean: near ** lean * random.range(0.65, 1.2),
      depth: depth[0] + (depth[1] - depth[0]) * near,
      world: random.next() < swapped ? random.int(0, 1) : null,
      tone: random.range(-tone, tone),
      from: { x: random.next(), y: random.next() },
      seed: random.next(),
    };
  }

  static roughen(points) {
    const { step, rough, most } = FLOOR.edges;
    return points.flatMap((point, index) => {
      const next = points[(index + 1) % points.length];
      const long = Math.hypot(next.x - point.x, next.y - point.y);
      const count = Math.floor(long / step);
      if (count < 1) return [point];
      const ahead = point.x < next.x || (point.x === next.x && point.y < next.y);
      const [from, to] = ahead ? [point, next] : [next, point];
      const own = new SeededRandom(Math.abs(Math.round((from.x + to.x) * 7.3) * 73856 + Math.round((from.y + to.y) * 7.3) * 19349) + 1);
      const [nx, ny] = [-(to.y - from.y) / long, (to.x - from.x) / long];
      const bends = Array.from({ length: count }, (_, spot) => {
        const share = (spot + 1) / (count + 1);
        const away = own.range(-1, 1) * Math.min(most, long * rough);
        return { x: from.x + (to.x - from.x) * share + nx * away, y: from.y + (to.y - from.y) * share + ny * away };
      });
      return [point, ...(ahead ? bends : bends.reverse())];
    });
  }

  openRifts() {
    const { random, reach } = this;
    const { count, from, long, steps, bend, wide, branch } = FLOOR.rifts;
    const walk = (start, way, length, width) => {
      let turn = way;
      const points = [start];
      for (let step = 1; step <= steps; step++) {
        turn = way + random.range(-bend, bend) * 1.6;
        const { x, y } = points.at(-1);
        points.push({ x: x + (Math.cos(turn) * length) / steps, y: y + (Math.sin(turn) * length) / steps });
      }
      return { points, width };
    };
    return Array.from({ length: count }, (_, index) => {
      const way = ((index + random.range(-0.3, 0.3)) / count) * TAU;
      const length = random.range(...long) * reach;
      const main = walk({ x: Math.cos(way) * reach * from, y: Math.sin(way) * reach * from }, way, length, wide * random.range(0.7, 1));
      const side = walk(main.points[random.int(3, 6)], way + (random.next() < 0.5 ? -1 : 1) * random.range(0.5, 0.9), length * branch, main.width * 0.5);
      return [main, side];
    }).flat();
  }
}
