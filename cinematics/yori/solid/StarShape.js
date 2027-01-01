import { YORI_SOLID } from '../../../data/yori/solid.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const TAU = Math.PI * 2;
const OUT = [[[-0.08, 0.12], [0.28, 0.46], [0.66, 0.3]], [[0.66, 0.3], [0.92, 0.18], [1, -0.16]]];
const IN = [[[-0.02, -0.16], [0.22, 0.02], [0.56, 0.02]], [[0.56, 0.02], [0.8, 0.02], [1, -0.16]]];
const { base, belly, steps, stations, hub: HUB } = YORI_SOLID.shape;

export class StarShape {
  static along(curves, share) {
    const place = Math.min(0.99999, Math.max(0, share)) * curves.length;
    const [a, b, c] = curves[Math.floor(place)];
    const t = place % 1;
    return [0, 1].map((axis) => a[axis] * (1 - t) ** 2 + 2 * b[axis] * t * (1 - t) + c[axis] * t * t);
  }

  static spot(t, s) {
    const [from, to] = [StarShape.along(IN, t), StarShape.along(OUT, t)];
    const [x, z] = [0, 1].map((axis) => from[axis] + (to[axis] - from[axis]) * s);
    return [base + x * (1 - base), z * belly];
  }

  static face(corners, up) {
    const [a, b, c] = corners;
    const normal = Vec.unit(Vec.cross(Vec.sub(b.at, a.at), Vec.sub(c.at, a.at)));
    return Vec.dot(normal, up) >= 0 ? [corners, normal] : [[a, c, b], Vec.scale(normal, -1)];
  }

  static blade() {
    const data = [];
    const corner = (t, [s, high], side) => {
      const [x, z] = StarShape.spot(t, s);
      return { at: [x, side * high * (1 - t ** 3) * (1 - t) ** 0.35, z], t, s };
    };
    const add = (corners, up) => {
      const [turned, normal] = StarShape.face(corners, up);
      turned.forEach(({ at, t, s }) => data.push(...at, ...normal, t, s));
    };
    for (let step = 0; step < steps; step++) {
      const [t, next] = [step / steps, (step + 1) / steps];
      for (const side of [1, -1]) for (let index = 1; index < stations.length; index++) {
        const [a, b] = [stations[index - 1], stations[index]];
        const corners = [corner(t, a, side), corner(t, b, side), corner(next, b, side), corner(next, a, side)];
        add([corners[0], corners[1], corners[2]], [0, side, 0]);
        if (next < 1) add([corners[0], corners[2], corners[3]], [0, side, 0]);
      }
      const [first] = stations;
      const wall = [corner(t, first, 1), corner(t, first, -1), corner(next, first, -1), corner(next, first, 1)];
      const back = [0.25, 0, -1];
      add([wall[0], wall[1], wall[2]], back);
      if (next < 1) add([wall[0], wall[2], wall[3]], back);
    }
    const root = stations.map((station) => [corner(0, station, 1), corner(0, station, -1)]);
    for (let index = 1; index < root.length; index++) {
      const [[a, b], [d, c]] = [root[index - 1], root[index]];
      add([a, b, c], [-1, 0, 0]);
      add([a, c, d], [-1, 0, 0]);
    }
    return new Float32Array(data);
  }

  static hub() {
    const { rounds, profile } = HUB;
    const line = [...profile, ...profile.toReversed().map(([reach, high]) => [reach, -high])];
    const data = [];
    for (let round = 0; round < rounds; round++) {
      const angles = [(round / rounds) * TAU, ((round + 1) / rounds) * TAU];
      for (let index = 1; index < line.length; index++) {
        const [[r0, y0], [r1, y1]] = [line[index - 1], line[index]];
        const put = ([angle, reach, high]) => ({ at: [Math.cos(angle) * reach, high, Math.sin(angle) * reach], t: reach / HUB.radius, s: 2 });
        const ring = [[angles[0], r0, y0], [angles[1], r0, y0], [angles[1], r1, y1], [angles[0], r1, y1]].map(put);
        const middle = (angles[0] + angles[1]) / 2;
        const out = Vec.unit([Math.cos(middle) * (y0 - y1), r1 - r0, Math.sin(middle) * (y0 - y1)]);
        [[ring[0], ring[1], ring[2]], [ring[0], ring[2], ring[3]]].forEach((corners) => {
          const area = Vec.length(Vec.cross(Vec.sub(corners[1].at, corners[0].at), Vec.sub(corners[2].at, corners[0].at)));
          if (area < 1e-9) return;
          const [turned, normal] = StarShape.face(corners, out);
          turned.forEach(({ at, t, s }) => data.push(...at, ...normal, t, s));
        });
      }
    }
    return new Float32Array(data);
  }

  static trail(steps_ = 56) {
    return Array.from({ length: steps_ + 1 }, (_, step) => [step / steps_, 0, step / steps_, 1]).flat();
  }

  static wall(rounds = 96) {
    return Array.from({ length: rounds + 1 }, (_, step) => {
      const angle = (step / rounds) * TAU;
      return [Math.cos(angle), 0, Math.sin(angle), Math.cos(angle), 1, Math.sin(angle)];
    }).flat();
  }

  static sandHigh(x, z) {
    const { low, dunes, clear } = YORI_SOLID.sand;
    const far = Math.hypot(x, z);
    const wave = dunes.reduce((sum, [a, b, shift, size]) => sum + size * (0.5 + 0.5 * Math.sin(x * a + z * b + shift + 0.6 * Math.sin(x * b * 1.7 - z * a * 1.3))) ** 1.6, 0);
    const open = Math.min(1, Math.max(0, (far - clear[0]) / (clear[1] - clear[0])));
    return low + wave * open * open * (1 + far * 0.012);
  }

  static sand() {
    const { rounds, rings, from, to } = YORI_SOLID.sand;
    const point = (ring, round) => {
      const reach = from * (to / from) ** (ring / rings);
      const angle = (round / rounds) * TAU;
      const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
      const gap = 0.05 + reach * 0.01;
      const high = StarShape.sandHigh(x, z);
      return [x, high, z, ...Vec.unit([high - StarShape.sandHigh(x + gap, z), gap, high - StarShape.sandHigh(x, z + gap)])];
    };
    const grid = Array.from({ length: rings + 1 }, (_, ring) => Array.from({ length: rounds + 1 }, (__, round) => point(ring, round)));
    const data = [];
    for (let ring = 0; ring < rings; ring++) for (let round = 0; round < rounds; round++) {
      const [a, b, c, d] = [grid[ring][round], grid[ring][round + 1], grid[ring + 1][round + 1], grid[ring + 1][round]];
      data.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    return new Float32Array(data);
  }
}
