export class BossEntrance {
  constructor({ x, y, radius, exitOffset }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.exitOffset = exitOffset;
  }

  get exitPoint() {
    return { x: this.x, y: this.y + this.radius + this.exitOffset };
  }

  touches(entity) {
    return Math.hypot(entity.x - this.x, entity.y - this.y) < this.radius + entity.radius * 0.5;
  }
}
