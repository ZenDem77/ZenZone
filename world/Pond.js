export class Pond {
  constructor(x, y, radii, rotation, shoreWidth, outlineSteps) {
    this.x = x;
    this.y = y;
    this.radii = radii;
    this.rotation = rotation;
    this.shoreWidth = shoreWidth;
    this.outlineSteps = outlineSteps;
    this.openings = new Set();
    this.measure();
  }

  measure() {
    const { outlineSteps } = this;
    const samples = Array.from({ length: outlineSteps }, (_, index) => this.radiusAt((index / outlineSteps) * Math.PI * 2));
    this.maxRadius = Math.max(...samples);
    this.minRadius = Math.min(...samples);
    this.edge = samples.map((radius, index) => {
      const angle = (index / outlineSteps) * Math.PI * 2;
      return { angle, radius, cos: Math.cos(angle), sin: Math.sin(angle) };
    });
  }

  widen({ toward, by, wide, soft }) {
    const count = this.radii.length;
    this.radii = this.radii.map((radius, index) => {
      const angle = this.rotation + (index / count) * Math.PI * 2 - toward;
      const away = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
      const share = Math.max(0, Math.min(1, (wide - away) / soft));
      return radius * (1 + by * share * share * (3 - 2 * share));
    });
    this.measure();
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

  innerPoint(random, area, margin = 0) {
    const angle = random.next() * Math.PI * 2;
    const distance = Math.sqrt(random.next()) * (this.minRadius - margin) * area;
    return { x: this.x + Math.cos(angle) * distance, y: this.y + Math.sin(angle) * distance };
  }

  trace(ctx, offset, skipOpenings = false) {
    const gaps = skipOpenings && this.openings.size > 0;
    const offsetAt = typeof offset === 'function' ? offset : () => offset;
    ctx.beginPath();
    this.edge.forEach(({ angle, radius, cos, sin }, index) => {
      const reach = Math.max(0, radius + offsetAt(angle));
      if (index === 0 || (gaps && this.openings.has(index))) ctx.moveTo(this.x + cos * reach, this.y + sin * reach);
      else ctx.lineTo(this.x + cos * reach, this.y + sin * reach);
    });
    if (!gaps) ctx.closePath();
  }

  openToward(rivers, reach) {
    this.edge.forEach(({ radius, cos, sin }, index) => {
      const point = { x: this.x + cos * radius, y: this.y + sin * radius };
      if (rivers.some((river) => river.bankDistance(point) < reach)) this.openings.add(index);
    });
  }

  outline(offset = 0) {
    return Array.from({ length: this.outlineSteps }, (_, index) => {
      const angle = (index / this.outlineSteps) * Math.PI * 2;
      const radius = Math.max(0, this.radiusAt(angle) + offset);
      return { x: this.x + Math.cos(angle) * radius, y: this.y + Math.sin(angle) * radius };
    });
  }
}
