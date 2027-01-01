const STEP = 10;
const SMOOTH = 40;

export class BladePath {
  constructor(points, map) {
    const reach = map.floor - STEP / 2;
    this.points = BladePath.even(points.map((point) => map.hold(point, reach)));
    this.length = (this.points.length - 1) * STEP;
  }

  static even(points) {
    const result = [points[0]];
    let left = STEP;
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1];
      const to = points[index];
      const size = Math.hypot(to.x - from.x, to.y - from.y);
      let along = left;
      while (along <= size) {
        result.push({ x: from.x + ((to.x - from.x) * along) / size, y: from.y + ((to.y - from.y) * along) / size });
        along += STEP;
      }
      left = along - size;
    }
    const last = points.at(-1);
    if (result.length < 2 || Math.hypot(result.at(-1).x - last.x, result.at(-1).y - last.y) > 1) result.push({ x: last.x, y: last.y });
    return result;
  }

  static curve(from, control, to) {
    return Array.from({ length: SMOOTH + 1 }, (_, index) => {
      const t = index / SMOOTH;
      const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      return { x: a * from.x + b * control.x + c * to.x, y: a * from.y + b * control.y + c * to.y };
    });
  }

  static line(from, to, map) {
    return new BladePath([from, to], map);
  }

  static through(from, middle, to, map) {
    return new BladePath(BladePath.curve(from, { x: 2 * middle.x - (from.x + to.x) / 2, y: 2 * middle.y - (from.y + to.y) / 2 }, to), map);
  }

  static turning(from, middle, to, past, map) {
    const angle = Math.atan2(middle.y - from.y, middle.x - from.x);
    return new BladePath([from, ...BladePath.curve(middle, { x: middle.x + Math.cos(angle) * past, y: middle.y + Math.sin(angle) * past }, to)], map);
  }

  at(distance) {
    const place = Math.max(0, Math.min(this.points.length - 1, distance / STEP));
    const index = Math.min(this.points.length - 2, Math.floor(place));
    const from = this.points[index];
    const to = this.points[index + 1];
    const share = place - index;
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, angle: Math.atan2(to.y - from.y, to.x - from.x) };
  }

  reach(target, radius, traveled = 0) {
    for (let index = Math.floor(traveled / STEP); index < this.points.length; index++) {
      const { x, y } = this.points[index];
      if (Math.hypot(target.x - x, target.y - y) < radius + target.radius) return Math.max(0, index * STEP - traveled);
    }
    return Infinity;
  }

  trace(ctx, traveled = 0, until = this.length) {
    ctx.beginPath();
    const start = this.at(traveled);
    ctx.moveTo(start.x, start.y);
    for (let index = Math.floor(traveled / STEP) + 1; index * STEP < until && index < this.points.length; index += 2) ctx.lineTo(this.points[index].x, this.points[index].y);
    const end = this.at(until);
    ctx.lineTo(end.x, end.y);
  }
}
