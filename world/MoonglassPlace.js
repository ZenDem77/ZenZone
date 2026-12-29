export class MoonglassPlace {
  constructor(spec) {
    Object.assign(this, spec);
  }

  distance({ x, y }) {
    return Math.hypot(x - this.x, y - this.y);
  }

  contains(point, margin = 0) {
    return this.distance(point) < this.clear + margin;
  }

  isBare(point) {
    return this.distance(point) < this.pool + this.shore;
  }

  onWater(point) {
    return this.distance(point) < this.pool;
  }

  get edge() {
    return { x: this.x, y: this.y + this.pool + this.shore };
  }

  stoneSpots(count) {
    const { from, to } = this.arc;
    return Array.from({ length: count }, (_, index) => {
      const angle = from + (to - from) * ((index + 0.5) / count);
      return { x: this.x + Math.cos(angle) * this.stones, y: this.y + Math.sin(angle) * this.stones * this.flat };
    });
  }
}
