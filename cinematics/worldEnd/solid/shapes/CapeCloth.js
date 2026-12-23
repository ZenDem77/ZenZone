import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { Tint } from '../../Tint.js';
import { Track } from '../../Track.js';
import { Vec } from '../gl/Vec.js';

export class CapeCloth {
  constructor(shelf, cape) {
    this.cape = cape;
    this.color = Tint.linear(cape.color);
    this.trim = Tint.linear(cape.trim);
    this.strips = cape.tails ? Array.from({ length: cape.tails }, (_, index) => (index / (cape.tails - 1)) * 2 - 1) : [null];
    this.cloth = shelf.mesh([0, 0, 0, 0, 1, 0]);
    this.hem = shelf.mesh([0, 0, 0, 0, 1, 0]);
  }

  tear(u) {
    const { ragged = 0, length } = this.cape;
    return 1 - (ragged / length) * (1 - Math.abs(((u + 1) * HERO_MODEL.cape.teeth) % 2 - 1));
  }

  spot(strip, u, down, time, wind) {
    const v = down * this.tear(u);
    const { path, sway, rate, gust, folds, foldDepth } = HERO_MODEL.cape;
    const { width, flare, length } = this.cape;
    const [z, y] = Track.at(path.map(([at, value]) => [at, value, 'line']), v);
    const tail = strip !== null;
    const half = tail ? width * 0.5 * (1 - v * 0.35) : width + (flare - width) * v;
    const swing = tail ? Math.sin(time * rate * 1.2 + strip * 2 - v * 4) * 0.3 * v : 0;
    const wave = Math.sin(time * rate * 1.7 - v * 5.5 + u * 1.6 + (strip ?? 0)) * sway * v + Math.sin(time * rate * 2.9 - v * 9 + u * 3) * sway * 0.35 * v * v;
    const reach = z * (length / 2.15) * (1 + wind * v * 0.3);
    const pleat = tail ? 0 : Math.cos(u * Math.PI * folds + v * 0.8) * foldDepth * (0.25 + v);
    const x = (tail ? strip * (0.42 + flare * v * 0.8) : 0) + u * half + swing;
    return [x, Math.max(0.03, y + wave + wind * gust * v * v), reach * (1 - 0.06 * u * u * v) - u * u * 0.34 * (1 - v) + wave * 0.6 + pleat];
  }

  weave(from, to, rows, columns, lift, time, wind) {
    const data = [];
    this.strips.forEach((strip) => {
      const wide = strip === null ? columns : 2;
      const grid = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: wide + 1 }, (__, column) => this.spot(strip, (column / wide) * 2 - 1, from + ((to - from) * row) / rows, time, wind)));
      const normal = (row, column) => {
        const across = Vec.sub(grid[row][Math.min(wide, column + 1)], grid[row][Math.max(0, column - 1)]);
        const down = Vec.sub(grid[Math.min(rows, row + 1)][column], grid[Math.max(0, row - 1)][column]);
        return Vec.unit(Vec.cross(down, across));
      };
      const normals = grid.map((line, row) => line.map((_, column) => normal(row, column)));
      const corner = (row, column) => data.push(...Vec.add(grid[row][column], normals[row][column], lift), ...normals[row][column]);
      for (let row = 0; row < rows; row++) for (let column = 0; column < wide; column++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([r, c]) => corner(row + r, column + c));
    });
    return data;
  }

  update(time, wind) {
    const { rows, columns, trim, thick } = HERO_MODEL.cape;
    this.cloth.fill(this.weave(0, 1, rows, columns, 0, time, wind));
    this.hem.fill([...this.weave(1 - trim, 1.012, 2, columns, thick, time, wind), ...this.weave(1 - trim, 1.012, 2, columns, -thick, time, wind)]);
  }

  render(program, model, { uKeyColor }) {
    const { lining, hem } = HERO_MODEL.cape;
    program.set({ uModel: model, uSkin: 0, uSplitAt: -9, uBase: this.color, uShine: [0, 0, 0], uKeyColor: Tint.scale(uKeyColor, lining) });
    this.cloth.draw();
    program.set({ uBase: this.trim, uShine: Tint.scale(this.trim, hem) });
    this.hem.draw();
    program.set({ uKeyColor });
  }
}
