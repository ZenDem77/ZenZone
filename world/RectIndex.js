const ROW_LIMIT = 1048576;
const NOTHING = Object.freeze([]);

export class RectIndex {
  constructor(rects, cell, pad) {
    this.cell = cell;
    this.cells = new Map();
    for (const rect of rects) {
      for (let column = this.at(rect.x - pad); column <= this.at(rect.x + rect.width + pad); column++) {
        for (let row = this.at(rect.y - pad); row <= this.at(rect.y + rect.height + pad); row++) {
          const key = column * ROW_LIMIT + row;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key).push(rect);
        }
      }
    }
  }

  at(value) {
    return Math.floor(value / this.cell);
  }

  near(point) {
    return this.cells.get(this.at(point.x) * ROW_LIMIT + this.at(point.y)) ?? NOTHING;
  }
}
