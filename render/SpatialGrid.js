const ROW_LIMIT = 1048576;

export class SpatialGrid {
  constructor(items, cellSize) {
    this.cellSize = cellSize;
    this.cells = new Map();
    for (const item of items) {
      const key = this.key(Math.floor(item.x / cellSize), Math.floor(item.y / cellSize));
      if (!this.cells.has(key)) this.cells.set(key, []);
      this.cells.get(key).push(item);
    }
  }

  key(column, row) {
    return column * ROW_LIMIT + row;
  }

  query(view, padding) {
    const size = this.cellSize;
    const found = [];
    const firstColumn = Math.floor((view.left - padding) / size);
    const lastColumn = Math.floor((view.right + padding) / size);
    const firstRow = Math.floor((view.top - padding) / size);
    const lastRow = Math.floor((view.bottom + padding) / size);
    for (let column = firstColumn; column <= lastColumn; column++) {
      for (let row = firstRow; row <= lastRow; row++) {
        const cell = this.cells.get(this.key(column, row));
        if (cell) found.push(...cell);
      }
    }
    return found;
  }
}
