export class Pond {
  constructor(x, y, radii, rotation, shoreWidth, outlineSteps) {
    this.x = x;
    this.y = y;
    this.radii = radii;
    this.rotation = rotation;
    this.shoreWidth = shoreWidth;
    this.outlineSteps = outlineSteps;
    const samples = Array.from({ length: outlineSteps }, (_, index) => this.radiusAt((index / outlineSteps) * Math.PI * 2));
    this.maxRadius = Math.max(...samples);
    this.minRadius = Math.min(...samples);
  }

  get extent() {
    return this.maxRadius + this.shoreWidth;
  }

  radiusAt(angle) {
    const count = this.radii.length;
    const turn = Math.PI * 2;
    const position = ((((angle - this.rotation) % turn) + turn) % turn) / turn * count;
    const index = Math.floor(position);
    const t = position - index;
    const p0 = this.radii[(index - 1 + count) % count];
    const p1 = this.radii[index % count];
    const p2 = this.radii[(index + 1) % count];
    const p3 = this.radii[(index + 2) % count];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  }

  contains(point, margin = 0) {
    const dx = point.x - this.x;
    const dy = point.y - this.y;
    const distance = Math.hypot(dx, dy);
    if (distance > this.maxRadius + margin) return false;
    return distance < this.radiusAt(Math.atan2(dy, dx)) + margin;
  }

  outline(offset = 0) {
    return Array.from({ length: this.outlineSteps }, (_, index) => {
      const angle = (index / this.outlineSteps) * Math.PI * 2;
      const radius = Math.max(0, this.radiusAt(angle) + offset);
      return { x: this.x + Math.cos(angle) * radius, y: this.y + Math.sin(angle) * radius };
    });
  }
}
