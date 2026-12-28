import { SERPENT } from '../../../../data/ultimates/serpent.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Shapes } from '../../../worldEnd/solid/shapes/Shapes.js';

const TAU = Math.PI * 2;
const SKIN = 0;
const NECK = 1;
const INSIDE = 2;
const FANG = 3;

export class SerpentShape {
  static sheet(rings, skinOf, way = 1) {
    const [rows, columns] = [rings.length, rings[0].length];
    const point = (row, column) => rings[Math.max(0, Math.min(rows - 1, row))][(column + columns) % columns];
    const normals = rings.map((ring, row) => ring.map((_, column) => Vec.scale(Vec.unit(Vec.cross(Vec.sub(point(row, column + 1), point(row, column - 1)), Vec.sub(point(row + 1, column), point(row - 1, column)))), way)));
    const data = [];
    const corner = (row, column, cell) => data.push(...rings[row][column % columns], ...normals[row][column % columns], ...skinOf(row, column, cell));
    for (let row = 0; row < rows - 1; row++) {
      for (let column = 0; column < columns; column++) {
        [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]].forEach(([down, over]) => corner(row + down, column + over, column));
      }
    }
    return data;
  }

  static power(value, by) {
    return Math.sign(value) * Math.abs(value) ** by;
  }

  static brow(x, z) {
    const { high, wide, from, to } = SERPENT.head.ridge;
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const share = ((x - from[0]) * dx + (Math.abs(z) - from[1]) * dz) / (dx * dx + dz * dz);
    const near = Math.max(0, Math.min(1, share));
    const gap = Math.hypot(x - from[0] - dx * near, Math.abs(z) - from[1] - dz * near);
    return high * Math.exp(-((gap / wide) ** 2)) * Math.sin(Math.PI * (0.15 + 0.7 * near));
  }

  static socket(x, z) {
    return SERPENT.head.socket * Math.exp(-(((x - 0.5) / 0.3) ** 2) - (((Math.abs(z) - 0.52) / 0.13) ** 2));
  }

  static skull() {
    const { sections, around, steps, square, lip, rim } = SERPENT.head;
    const rings = Shapes.bend(sections, steps).map(([x, wide, tall]) => Array.from({ length: around }, (_, index) => {
      const angle = (index / around) * TAU;
      const [side, high] = [Math.cos(angle), Math.sin(angle)];
      const z = Math.max(0.001, wide) * SerpentShape.power(side, square);
      const y = high >= 0 ? Math.max(0.001, tall) * high ** 0.8 + (high > 0.05 ? SerpentShape.brow(x, z) - SerpentShape.socket(x, z) : 0) : lip * high * Math.min(1, wide * 2);
      return [x, y, z];
    }));
    return SerpentShape.sheet(rings, (row, column, cell) => [rings[row][0][0], (column / around) * 2, cell > around / 2 + rim && cell < around - 1 - rim ? INSIDE : SKIN], -1);
  }

  static jaw() {
    const { sections, around, steps, square } = SERPENT.jaw;
    const rings = Shapes.bend(sections, steps).map(([x, wide, tall]) => Array.from({ length: around }, (_, index) => {
      const angle = (index / around) * TAU;
      const [side, high] = [Math.cos(angle), Math.sin(angle)];
      return [x, high >= 0 ? 0.02 * high : Math.max(0.001, tall) * -(Math.abs(high) ** 0.75), Math.max(0.001, wide) * SerpentShape.power(side, square)];
    }));
    return SerpentShape.sheet(rings, (row, column, cell) => [rings[row][0][0], (column / around) * 2, cell > 0 && cell < around / 2 - 1 ? INSIDE : SKIN], -1);
  }

  static gullet() {
    const { at: [x, y, z], size: [long, tall, wide], around } = SERPENT.gullet;
    const rings = Array.from({ length: around / 2 + 1 }, (_, row) => {
      const turn = Math.max(0.01, Math.min(Math.PI - 0.01, (row / (around / 2)) * Math.PI));
      return Array.from({ length: around }, (__, index) => {
        const angle = (index / around) * TAU;
        return [x + Math.cos(turn) * long, y + Math.sin(turn) * Math.sin(angle) * tall, z + Math.sin(turn) * Math.cos(angle) * wide];
      });
    });
    return SerpentShape.sheet(rings, (row) => [rings[row][0][0] - 0.3, 0, INSIDE]);
  }

  static fang({ long, wide, back }, way) {
    const { sides } = SERPENT.fangs;
    const rows = 5;
    const rings = Array.from({ length: rows }, (_, row) => {
      const share = row / (rows - 1);
      const size = Math.max(0.001, wide * (1 - share ** 1.4));
      return Array.from({ length: sides }, (__, index) => {
        const angle = (index / sides) * TAU * way;
        return [-back * share * share + Math.cos(angle) * size, -way * long * share, Math.sin(angle) * size];
      });
    });
    return SerpentShape.sheet(rings, (row) => [row / (rows - 1), 0, FANG]);
  }

  static fangs() {
    const { upper, lower } = SERPENT.fangs;
    const each = (list, way) => list.flatMap(({ at: [x, y, z], ...fang }) => [1, -1].map((side) => ({ at: [x, y, z * side], upper: way > 0, data: SerpentShape.fang(fang, way) })));
    return [...each(upper, 1), ...each(lower, -1)];
  }

  static neck(spine, up) {
    const { around, flat } = SERPENT.neck;
    let dorsal = up;
    const rings = spine.map(({ at, radius }, index) => {
      const along = Vec.unit(Vec.sub(spine[Math.min(spine.length - 1, index + 1)].at, spine[Math.max(0, index - 1)].at));
      dorsal = Vec.unit(Vec.add(dorsal, along, -Vec.dot(dorsal, along)));
      const side = Vec.cross(dorsal, along);
      return Array.from({ length: around }, (_, step) => {
        const angle = (step / around) * TAU;
        return Vec.add(Vec.add(at, dorsal, Math.cos(angle) * radius * flat), side, Math.sin(angle) * radius);
      });
    });
    return SerpentShape.sheet(rings, (row, column) => [spine[row].along, (column / around) * 2, NECK], -1);
  }
}
