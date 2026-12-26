const TAU = Math.PI * 2;

export class BodyShape {
  constructor(picture, place, settings) {
    const { steps, bevel, thick } = settings;
    Object.assign(this, { settings, steps, bevel, thick, size: steps + 1, gap: 2 / steps });
    this.cover = this.read(picture, place);
    if (!this.cover.some((share) => share > 0.5)) this.cover = this.blank();
    this.brink = new Map();
    this.cells = this.trace();
    this.fathom();
    this.spots = Array.from(this.cover, (share, index) => (share > 0.5 ? this.spot(index) : null));
    this.data = this.build();
    this.rim = this.outline();
  }

  static spread(count, unit) {
    return Array.from({ length: count }, (_, step) => {
      const from = Math.floor(step * unit - unit);
      const shares = Array.from({ length: Math.ceil(unit * 2) + 1 }, (_, index) => Math.max(0, 1 - Math.abs(from + index + 0.5 - step * unit) / unit));
      const total = shares.reduce((sum, share) => sum + share, 0);
      return shares.map((share, index) => ({ at: from + index, share: share / total })).filter(({ at, share }) => share > 0 && at >= 0 && at < count * unit);
    });
  }

  read({ data, width }, { left, top, cell }) {
    const { steps, size } = this;
    const spread = BodyShape.spread(steps, cell / steps);
    const cover = new Float32Array(size * size);
    for (let row = 1; row < steps; row++) for (let column = 1; column < steps; column++) {
      let sum = 0;
      for (const down of spread[row]) for (const across of spread[column]) sum += data[((top + down.at) * width + left + across.at) * 4 + 3] * down.share * across.share;
      cover[row * size + column] = sum / 255;
    }
    return cover;
  }

  blank() {
    const { size, gap, settings } = this;
    return Float32Array.from({ length: size * size }, (_, index) => {
      const far = Math.hypot((index % size) * gap - 1, Math.floor(index / size) * gap - 1);
      return Math.max(0, Math.min(1, (settings.blank - far) / gap + 0.5));
    });
  }

  trace() {
    const { steps, size, cover } = this;
    const cells = [];
    for (let row = 0; row < steps; row++) for (let column = 0; column < steps; column++) {
      const from = row * size + column;
      const corners = [from, from + 1, from + size + 1, from + size];
      const shape = corners.flatMap((corner, index) => {
        const next = corners[(index + 1) % 4];
        const [here, there] = [cover[corner] > 0.5, cover[next] > 0.5];
        return [...(here ? [corner] : []), ...(here === there ? [] : [this.edge(corner, next)])];
      });
      if (!shape.length) continue;
      cells.push(shape);
      shape.forEach((spot, index) => this.join(spot, shape[(index + 1) % shape.length]));
    }
    return cells;
  }

  edge(corner, next) {
    const { cover } = this;
    const [from, to] = corner < next ? [corner, next] : [next, corner];
    const key = `${from}-${to}`;
    if (!this.brink.has(key)) {
      const share = (cover[from] - 0.5) / (cover[from] - cover[to]);
      const [a, b] = [this.at(from), this.at(to)];
      this.brink.set(key, { at: [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share], out: [0, 0] });
    }
    return this.brink.get(key);
  }

  join(from, to) {
    if (!from.at || !to.at) return;
    const [x, y] = [to.at[0] - from.at[0], to.at[1] - from.at[1]];
    [from, to].forEach(({ out }) => { out[0] -= y; out[1] += x; });
    this.lines ??= [];
    this.lines.push([...from.at, x, y, 1 / Math.max(1e-12, x * x + y * y)]);
  }

  fathom() {
    const { cover, size, gap } = this;
    const near = Array.from(cover, (share, index) => {
      if (share <= 0.5) return null;
      const [x, y] = this.at(index);
      let [least, wayX, wayY] = [Infinity, 0, 0];
      for (const [fromX, fromY, longX, longY, over] of this.lines) {
        const share = Math.min(1, Math.max(0, ((x - fromX) * longX + (y - fromY) * longY) * over));
        const [offX, offY] = [x - fromX - longX * share, y - fromY - longY * share];
        const far = offX * offX + offY * offY;
        if (far < least) [least, wayX, wayY] = [far, offX, offY];
      }
      const deep = Math.sqrt(least);
      return { deep, way: deep > gap * 0.05 ? [wayX / deep, wayY / deep] : [0, 0] };
    });
    const around = [1, -1, size, -size];
    this.deep = near.map((spot) => spot?.deep ?? 0);
    this.slopes = near.map((spot, index) => {
      if (!spot) return null;
      const friends = around.map((step) => near[index + step]).filter(Boolean);
      return [0, 1].map((axis) => (spot.way[axis] * 2 + friends.reduce((sum, { way }) => sum + way[axis], 0)) / (2 + friends.length));
    });
  }

  profile(deep) {
    const left = 1 - Math.min(1, deep / this.bevel);
    return Math.sqrt(1 - left * left);
  }

  at(index) {
    const { size, gap } = this;
    return [(index % size) * gap - 1, 1 - Math.floor(index / size) * gap];
  }

  spot(index) {
    const { deep, bevel, thick, slopes } = this;
    const high = this.profile(deep[index]);
    const left = 1 - Math.min(1, deep[index] / bevel);
    const [x, y] = slopes[index].map((value) => -value * thick * left);
    const z = bevel * high;
    const long = Math.hypot(x, y, z) || 1;
    return [...this.at(index), thick * high, x / long, y / long, z / long];
  }

  static brim({ at, out: [x, y] }) {
    const long = Math.hypot(x, y) || 1;
    return [...at, 0, x / long, y / long, 0];
  }

  build() {
    const data = [];
    const face = (a, b, c) => {
      data.push(...a, ...c, ...b);
      [a, b, c].forEach(([x, y, z, nx, ny, nz]) => data.push(x, y, -z, nx, ny, -nz));
    };
    this.cells.forEach((cell) => {
      const shape = cell.map((spot) => (spot.at ? BodyShape.brim(spot) : this.spots[spot]));
      for (let index = 2; index < shape.length; index++) face(shape[0], shape[index - 1], shape[index]);
    });
    return new Float32Array(data);
  }

  outline() {
    const { settings: { rim } } = this;
    const brink = [...this.brink.values()].map(({ at }) => at);
    return Array.from({ length: rim }, (_, index) => {
      const [cos, sin] = [Math.cos((index / rim) * TAU), Math.sin((index / rim) * TAU)];
      const far = ([x, y]) => x * cos + y * sin;
      const [x, y] = brink.reduce((best, spot) => (far(spot) > far(best) ? spot : best));
      return [x, y];
    }).filter((spot, index, all) => index === 0 || Math.hypot(spot[0] - all[index - 1][0], spot[1] - all[index - 1][1]) > 1e-4);
  }
}
