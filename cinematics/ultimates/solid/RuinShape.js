import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';
import { NearGrid } from './NearGrid.js';
import { Ruin } from './Ruin.js';

const TAU = Math.PI * 2;
const { slab } = SOLID_ULTIMATE.ruin;
const NEVER = 1000;

export class RuinShape {
  static build(ruin, seed) {
    const random = new SeededRandom(seed);
    const grid = RuinShape.grid(ruin);
    const pieces = RuinShape.pieces(ruin, random, grid);
    const data = [];
    pieces.forEach((piece) => RuinShape.slab(piece, RuinShape.cell(piece, grid.around(piece.home)), RuinShape.motion(piece, random), random).forEach((value) => data.push(value)));
    return new Float32Array(data);
  }

  static grid({ wounds }) {
    return new NearGrid(Math.max(...wounds.map(({ size }) => size)) * slab.reach * 2);
  }

  static pieces({ bowls, cuts, wounds, clear }, random, grid) {
    const kept = [];
    const found = [...bowls.flatMap((bowl) => RuinShape.around(bowl, random)), ...cuts.flatMap((cut) => RuinShape.along(cut, random))];
    found.forEach((piece) => {
      const others = wounds.filter((wound) => wound !== piece.wound);
      const inside = (wound) => Ruin.edge(wound, piece.home) < -0.15 * piece.size;
      piece.edge = Math.min(piece.edge, ...others.filter(({ from }) => from <= piece.from + slab.same).map((wound) => Ruin.edge(wound, piece.home)));
      piece.until = Math.min(NEVER, ...others.filter((wound) => wound.from > piece.from + slab.same && inside(wound)).map(({ from }) => from));
      if (piece.edge > 0 && Math.hypot(...piece.home) < clear) return;
      if (grid.around(piece.home).some(({ home, size, until }) => until > piece.from && Math.hypot(home[0] - piece.home[0], home[1] - piece.home[1]) < (size + piece.size) * slab.close)) return;
      kept.push(piece);
      grid.add(piece, piece.home);
    });
    return kept;
  }

  static around(bowl, random) {
    const { at, wide, size, from, grow } = bowl;
    const rings = Math.ceil(wide / size) + slab.rows;
    return Array.from({ length: rings }, (_, ring) => {
      const far = (ring + 0.5) * size;
      const count = Math.max(3, Math.round((TAU * far) / size));
      const turn = random.range(0, TAU);
      return Array.from({ length: count }, (__, index) => {
        const angle = turn + ((index + random.range(-0.3, 0.3)) / count) * TAU;
        const reach = far + random.range(-0.25, 0.25) * size;
        const out = [Math.cos(angle), Math.sin(angle)];
        return { wound: bowl, home: [at[0] + out[0] * reach, at[1] + out[1] * reach], out, size, edge: reach - wide, from: from + grow * Math.min(1, reach / wide) * 0.5 };
      });
    }).flat();
  }

  static along(cut, random) {
    const { line: [[ax, az], [bx, bz]], wide, size, from, grow } = cut;
    const long = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
    const rows = Math.ceil(wide / size) + slab.rows;
    return Array.from({ length: Math.ceil(long / size) }, (_, step) => Array.from({ length: rows * 2 }, (__, row) => {
      const ahead = (step + 0.5 + random.range(-0.3, 0.3)) * size;
      const side = (row - rows + 0.5 + random.range(-0.25, 0.25)) * size;
      const home = [ax + dx * ahead - dz * side, az + dz * ahead + dx * side];
      const share = ahead / long;
      const way = Math.sign(side);
      return { wound: cut, home, out: [-dz * way + dx * 0.25, dx * way + dz * 0.25], size, edge: Ruin.edge(cut, home), from: from + grow * (1 - (1 - Math.min(1, share)) ** (1 / 3)) };
    })).flat();
  }

  static cell({ home, size }, pieces) {
    const reach = size * slab.reach;
    let corners = Array.from({ length: 8 }, (_, index) => [Math.cos((index / 8) * TAU + home[0]) * reach, Math.sin((index / 8) * TAU + home[0]) * reach]);
    pieces.forEach(({ home: [x, z] }) => {
      const [nx, nz] = [x - home[0], z - home[1]];
      const far = nx * nx + nz * nz;
      if (far < 1e-9 || far > (reach * 2) ** 2) return;
      const over = ([px, pz]) => px * nx + pz * nz - far / 2;
      corners = corners.flatMap((corner, index) => {
        const next = corners[(index + 1) % corners.length];
        const [here, there] = [over(corner), over(next)];
        const kept = here <= 0 ? [corner] : [];
        if (here < 0 !== there < 0) {
          const share = here / (here - there);
          kept.push([corner[0] + (next[0] - corner[0]) * share, corner[1] + (next[1] - corner[1]) * share]);
        }
        return kept;
      });
    });
    return corners.map(([x, z]) => [x * slab.gap, z * slab.gap]);
  }

  static motion({ out, size, edge, wound }, random) {
    const near = Math.max(0, 1 - Math.max(0, edge) / (slab.rows * size));
    const { force = 1 } = wound;
    if (edge > 0 && random.next() > slab.loose * near) {
      const tilt = random.range(...slab.tilt) * near * force;
      return { stay: 1, out: out.map((value) => value * size * slab.push * near), up: size * random.range(...slab.rise) * near * force, axis: [out[1], random.range(-0.12, 0.12), -out[0]], turn: tilt };
    }
    const speed = random.range(...slab.speed) * force;
    return { stay: 0, out: [out[0] * speed + random.range(-1, 1), out[1] * speed + random.range(-1, 1)], up: random.range(...slab.throw) * force, axis: [random.range(-1, 1), random.range(-0.4, 0.4), random.range(-1, 1)], turn: random.range(...slab.spin) * (random.next() > 0.5 ? 1 : -1) };
  }

  static slab({ home, size, from, until }, cell, { stay, out, up, axis, turn }, random) {
    if (cell.length < 3) return [];
    const scale = stay ? 1 : random.range(...slab.shrink);
    const thick = size * random.range(...slab.thick) * scale;
    const top = cell.map(([x, z]) => [x * scale, 0, z * scale]);
    const base = cell.map(([x, z]) => [x * scale * random.range(0.5, 0.85), -thick * random.range(0.75, 1.15), z * scale * random.range(0.5, 0.85)]);
    const inside = [0, -thick * 0.4, 0];
    const fan = (ring) => ring.slice(2).flatMap((corner, index) => Shapes.outward(ring[0], ring[index + 1], corner, inside));
    const walls = top.flatMap((corner, index) => {
      const next = (index + 1) % top.length;
      return [...Shapes.outward(corner, top[next], base[index], inside), ...Shapes.outward(top[next], base[next], base[index], inside)];
    });
    const faces = [...fan(top), ...fan(base), ...walls];
    const own = [...home, from, stay, ...out, up, until, ...axis, turn];
    const data = [];
    for (let index = 0; index < faces.length; index += 6) data.push(...faces.slice(index, index + 6), ...own);
    return data;
  }
}
