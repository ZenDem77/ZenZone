import { KATANA_MODEL } from '../../../../data/katana/model.js';
import { Track } from '../../Track.js';
import { Vec } from '../gl/Vec.js';

const { cloth: CLOTH } = KATANA_MODEL;
export class FlowingCloth {
  constructor(shelf, { from, length, width, end = 'round', spread = 0, seed = 0, round = 0, pleated = false }) {
    this.from = from;
    this.long = length;
    this.width = width;
    this.end = end;
    this.spread = spread;
    this.seed = seed;
    this.round = round;
    this.pleated = pleated;
    const count = pleated ? CLOTH.columns.wide : CLOTH.columns.narrow;
    this.columns = Array.from({ length: count + 1 }, (_, index) => (index / count) * 2 - 1);
    this.top = shelf.mesh([0, 0, 0, 0, 1, 0]);
    this.low = shelf.mesh([0, 0, 0, 0, 1, 0]);
  }

  wide(v) {
    const [from, to] = this.width;
    const body = from + (to - from) * v;
    return this.end === 'round' ? body * Math.sqrt(Math.max(0, 1 - ((v - 0.25) / 0.75) ** 2 * (v > 0.25 ? 1 : 0))) : body;
  }

  heart(v, time, wind) {
    const flow = 1 - Math.exp(-wind * 1.25);
    const { calm, wave, rate, waves, floor } = CLOTH;
    const [back, down] = Track.at(calm.map(([at, value]) => [at, value, 'line']), v);
    const size = this.long / 2.4;
    const beat = time * rate * (1 + flow * 1.1) - v * waves + this.seed;
    const loose = v ** 1.15 * wave * (0.45 + flow * 0.9) * Math.min(1.5, size);
    const hang = [this.spread * v * this.long, -down, back * size];
    const fly = [this.spread * v * this.long * 1.3, 0.16 * v * this.long * Math.min(1, wind) - 0.1 * v, v * this.long * 0.97];
    const at = Vec.add(this.from, Vec.mix(hang, fly, flow));
    const spot = Vec.add(at, [(Math.sin(beat) + 0.35 * Math.sin(beat * 1.9 + 2)) * loose, (Math.cos(beat * 0.86 + 1) + 0.4 * Math.sin(beat * 2.3)) * loose * 0.62 * (0.35 + flow), 0]);
    return [spot[0], Math.max(floor, spot[1]), spot[2]];
  }

  weave(time, wind) {
    const { rows, twist, notch, thick } = CLOTH;
    const shares = Array.from({ length: rows + 1 }, (_, row) => row / rows);
    const spine = shares.map((v) => this.heart(v, time, wind));
    return shares.map((v, row) => {
      const along = Vec.unit(Vec.sub(spine[Math.min(rows, row + 1)], spine[Math.max(0, row - 1)]));
      const lean = Math.sin(time * 2.3 - v * 5 + this.seed * 1.7) * twist * v;
      const side = Vec.unit(Vec.add([1, 0, 0], along, -along[0]));
      const flat = Vec.unit(Vec.cross(side, along));
      const across = Vec.unit(Vec.add(Vec.scale(side, Math.cos(lean)), flat, Math.sin(lean)));
      const out = Vec.unit(Vec.cross(across, along));
      const half = this.wide(v) / 2;
      const cut = row === rows && this.end !== 'round' ? notch * this.long * 0.3 : 0;
      return this.columns.map((column) => ({
        at: Vec.add(Vec.add(Vec.add(spine[row], across, column * half), along, this.end === 'cut' ? column * cut * 0.8 : cut * (Math.abs(column) - 1)), out, this.pleat(column, v, time)),
        out,
        across: Vec.scale(across, Math.abs(column) < 0.99 ? column * 0.3 : column),
        thick: thick + this.round * half * (1 - Math.abs(column) * 0.85),
      }));
    });
  }

  pleat(column, v, time) {
    if (!this.pleated) return 0;
    const { count, deep, curl } = CLOTH.pleat;
    return Math.sin(column * Math.PI * count + time * 1.3 - v * 2) * deep * (0.3 + v) - column * column * curl * (1 - v * 0.6);
  }

  static sheet(grid, face) {
    const corner = ({ at, out, across, thick }) => [...Vec.add(at, out, face * thick), ...Vec.unit(Vec.add(Vec.scale(out, face), across, 0.75))];
    return grid.slice(1).flatMap((line, row) => line.slice(1).flatMap((_, column) => {
      const [a, b, c, d] = [grid[row][column], grid[row][column + 1], line[column + 1], line[column]].map(corner);
      return face > 0 ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...c, ...b, ...a, ...d, ...c];
    }));
  }

  update(time, wind) {
    const grid = this.weave(time, wind);
    this.top.fill(FlowingCloth.sheet(grid, 1));
    this.low.fill(FlowingCloth.sheet(grid, -1));
  }
}
