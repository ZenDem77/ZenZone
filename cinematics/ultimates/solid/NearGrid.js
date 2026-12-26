export class NearGrid {
  constructor(size) {
    this.size = size;
    this.columns = new Map();
    this.count = 0;
  }

  spot([x, z]) {
    return [Math.floor(x / this.size), Math.floor(z / this.size)];
  }

  add(item, at) {
    const [column, row] = this.spot(at);
    if (!this.columns.has(column)) this.columns.set(column, new Map());
    const rows = this.columns.get(column);
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row).push({ item, order: this.count++ });
  }

  around(at) {
    const [column, row] = this.spot(at);
    const found = [-1, 0, 1].flatMap((across) => {
      const rows = this.columns.get(column + across);
      return rows ? [-1, 0, 1].flatMap((along) => rows.get(row + along) ?? []) : [];
    });
    return found.sort((a, b) => a.order - b.order).map(({ item }) => item);
  }
}
