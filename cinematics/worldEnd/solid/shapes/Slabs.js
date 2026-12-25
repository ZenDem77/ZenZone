import { LAND_SHOT } from '../../../../data/worldEnd/landShot.js';
import { ZEN_ULTIMATE } from '../../../../data/zenUltimate.js';
import { SeededRandom } from '../../../../render/SeededRandom.js';
import { CraterPaint } from '../../CraterPaint.js';
import { CraterPieces } from '../../CraterPieces.js';
import { Mesh } from '../gl/Mesh.js';
import { Shapes } from './Shapes.js';

export class Slabs {
  constructor(gl) {
    const { unit, slabs } = LAND_SHOT;
    const crater = CraterPieces.of('solid');
    this.random = new SeededRandom(LAND_SHOT.seed);
    this.paper = CraterPaint.size(crater.reach) / unit;
    const { player, zen } = ZEN_ULTIMATE.spots;
    this.pieces = crater.list.filter(({ center: { x, y } }) => Math.hypot(x, y) < slabs.reach && Math.hypot(player.x + x - zen.x, player.y + y - zen.y) > slabs.clear);
    this.mesh = new Mesh(gl, this.pieces.flatMap((piece) => this.carve(piece)), { parts: [3, 3, 4], places: null });
  }

  carve({ top, center, lean, seed }) {
    const { random } = this;
    const { unit, slabs: { thick, rings } } = LAND_SHOT;
    const [x, z] = [center.x / unit, center.y / unit];
    const deep = thick[0] + (thick[1] - thick[0]) * Math.min(1, lean) * (0.6 + seed * 0.4);
    const piece = [x, z, Math.hypot(x, z), seed];
    const ring = (scale, y, rough) => top.map((point) => {
      const loose = scale * random.range(1 - rough, 1 + rough);
      return [x + (point.x / unit - x) * loose, y, z + (point.y / unit - z) * loose];
    });
    const levels = [ring(1, 0, 0), ...rings.map(([down, scale, rough]) => ring(scale, -deep * down, rough))];
    const heart = [x, -deep * 0.5, z];
    const lids = [[levels[0], 0], [levels.at(-1), -deep]].flatMap(([edge, y]) => edge.flatMap((corner, index) => Shapes.outward([x, y, z], corner, edge[(index + 1) % edge.length], heart)));
    const walls = levels.slice(1).flatMap((low, level) => low.flatMap((corner, index) => {
      const next = (index + 1) % low.length;
      const high = levels[level];
      return [...Shapes.outward(corner, low[next], high[next], heart), ...Shapes.outward(corner, high[next], high[index], heart)];
    }));
    const data = [];
    [lids, walls].forEach((part) => {
      for (let index = 0; index < part.length; index += 6) data.push(...part.slice(index, index + 6), ...piece);
    });
    return data;
  }
}
