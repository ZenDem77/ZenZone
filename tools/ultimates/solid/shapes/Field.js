import { SeededRandom } from '../../../../render/SeededRandom.js';
import { MEADOW } from '../../data/meadow.js';
import { Shatter } from '../../../../cinematics/worldEnd/Shatter.js';
import { Track } from '../../../../cinematics/worldEnd/Track.js';
import { Mesh } from '../gl/Mesh.js';
import { Shapes } from './Shapes.js';

const TAU = Math.PI * 2;
const BLADE = [-1, 0, 1, 0, -1, 0.4, 1, 0.4, -1, 0.75, 1, 0.75, 0, 1];

export class Field {
  constructor(gl) {
    this.random = new SeededRandom(MEADOW.seed);
    this.plates = this.breakRoom();
    const carved = this.plates.map((plate) => this.carve(plate));
    this.ground = new Mesh(gl, carved.flat(), { parts: [3, 3, 4], places: null });
    this.slab = new Mesh(gl, carved[0], { parts: [3, 3, 4], places: null });
    this.grass = new Mesh(gl, BLADE, { parts: [2], mode: gl.TRIANGLE_STRIP, places: this.sow(), placeParts: [4, 4, 4] });
  }

  static rise(pull, delay = 0) {
    const s = Math.max(pull - delay, 0);
    return s * s * 1.05 + s * 0.25 * Track.smooth(s, 0, 0.5) + s * s * s * 1.15;
  }

  breakRoom() {
    const { random } = this;
    const { left, right, back, front } = MEADOW.room;
    const { count, hero, gap, delay, perUnit, depth } = MEADOW.plates;
    const sites = [{ x: 0, y: 0 }];
    const clear = (site) => sites.every(({ x, y }, index) => Math.hypot(x - site.x, y - site.y) > (index ? gap : hero * 1.55));
    for (let tries = 0; sites.length < count && tries < 9000; tries++) {
      const site = { x: random.range(left, right), y: random.range(back, front) };
      if (clear(site)) sites.push(site);
    }
    this.border = this.outline();
    return Shatter.cells(this.border, sites).map(({ site, points }, index) => {
      const center = index ? Shatter.center(points) : { x: 0, y: 0 };
      const late = index ? random.range(...delay) + Math.hypot(site.x, site.y) * perUnit : 0;
      return { site, points, center, delay: late, seed: index ? random.range(0.05, 1) : 0.5, depth: random.range(...depth) * (index ? 1 : 1.15) };
    });
  }

  outline() {
    const { random } = this;
    const { left, right, back, front } = MEADOW.room;
    const { edges, ragged, round } = MEADOW.plates;
    const middle = { x: (left + right) / 2, y: (back + front) / 2 };
    return Array.from({ length: edges }, (_, index) => {
      const angle = (index / edges) * TAU;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const reach = 1 / (Math.abs(cos / ((right - left) / 2)) ** round + Math.abs(sin / ((front - back) / 2)) ** round) ** (1 / round);
      const far = reach * random.range(...ragged);
      return { x: middle.x + cos * far, y: middle.y + sin * far };
    });
  }

  carve({ points, center, delay, seed, depth }) {
    const { random } = this;
    const { taper, shoulder } = MEADOW.plates;
    const plate = [center.x, center.y, delay, seed];
    const rim = points.flatMap((point, index) => {
      const next = points[(index + 1) % points.length];
      const steps = Math.max(1, Math.round(Math.hypot(next.x - point.x, next.y - point.y) / 1.3));
      return Array.from({ length: steps }, (_, step) => ({ x: point.x + ((next.x - point.x) * step) / steps, y: point.y + ((next.y - point.y) * step) / steps }));
    });
    const low = random.range(...taper);
    const ring = (scale, y, rough) => rim.map(({ x, y: z }) => {
      const loose = scale * random.range(1 - rough, 1 + rough);
      return [center.x + (x - center.x) * loose, y * random.range(1 - rough, 1 + rough), center.y + (z - center.y) * loose];
    });
    const top = ring(1, 0, 0);
    const middle = ring(shoulder, -depth * 0.38, 0.09);
    const under = ring(low, -depth * 0.86, 0.16);
    const rings = [top, middle, under];
    const tip = [center.x, -depth * 1.12, center.y];
    const flat = top.flatMap((corner, index) => Shapes.triangle([center.x, 0, center.y], top[(index + 1) % top.length], corner));
    const walls = [0, 1].flatMap((level) => rings[level].flatMap((corner, index) => {
      const next = (index + 1) % rim.length;
      return Shapes.quad(rings[level + 1][index], rings[level + 1][next], rings[level][next], corner);
    }));
    const bottom = under.flatMap((corner, index) => Shapes.triangle(tip, under[(index + 1) % under.length], corner));
    const data = [];
    [flat, walls, bottom].forEach((part, kind) => {
      for (let index = 0; index < part.length; index += 6) {
        const [x, y, z, ...normal] = part.slice(index, index + 6);
        const turned = kind === 0 ? [0, 1, 0] : normal;
        const away = kind === 1 ? (x - center.x) * turned[0] + (z - center.y) * turned[2] : kind === 2 ? -turned[1] : 1;
        data.push(x, kind === 0 ? 0 : Math.min(y, kind === 1 && y > -0.02 ? -0.02 : y), z, ...(away < 0 ? turned.map((value) => -value) : turned), ...plate);
      }
    });
    return data;
  }

  covers(x, z) {
    let inside = false;
    this.border.forEach((point, index) => {
      const next = this.border[(index + 1) % this.border.length];
      if (point.y > z !== next.y > z && x < ((next.x - point.x) * (z - point.y)) / (next.y - point.y) + point.x) inside = !inside;
    });
    return inside;
  }

  plateAt(x, z) {
    let best = null;
    let near = Infinity;
    for (const plate of this.plates) {
      const far = plate.site.x - x;
      const deep = plate.site.y - z;
      const distance = far * far + deep * deep;
      if (distance < near) {
        near = distance;
        best = plate;
      }
    }
    return best;
  }

  sow() {
    const { random } = this;
    const { count, even, from, reach, power, spread, near, tall, front, lean } = MEADOW.grass;
    const { left, right, back, front: edge } = MEADOW.room;
    const data = new Float32Array(count * 12);
    for (let index = 0; index < count; index++) {
      const wide = index < count * even;
      const z = wide ? random.range(back - 6, from + 2) : from - reach * random.next() ** power;
      const x = wide ? random.range(left - 5, right + 5) : random.range(-1, 1) * (near + (from + 0.4 - z) * spread);
      const size = random.range(...tall) * (z > 5.6 ? front : 1);
      const inside = x > left - 4 && x < right + 4 && z > back - 3 && z < edge + 3 && this.covers(x, z);
      const plate = inside ? this.plateAt(x, z) : null;
      data.set([x, 0, z, size, random.range(0, TAU), random.range(0, TAU), random.range(...lean), random.next(), plate?.center.x ?? 0, plate?.center.y ?? 0, plate?.delay ?? 0, plate ? Math.max(plate.seed, 0.01) : 0], index * 12);
    }
    return data;
  }
}
