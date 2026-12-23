export class Shatter {
  static cells(boundary, sites) {
    return sites.map((site, index) => {
      let points = boundary;
      for (let other = 0; other < sites.length && points.length > 2; other++) if (other !== index) points = Shatter.nearer(points, site, sites[other]);
      return { site, points };
    }).filter(({ points }) => points.length > 2);
  }

  static nearer(points, site, other) {
    const nx = other.x - site.x;
    const ny = other.y - site.y;
    const limit = (other.x ** 2 + other.y ** 2 - site.x ** 2 - site.y ** 2) / 2;
    const side = ({ x, y }) => x * nx + y * ny - limit;
    const kept = [];
    points.forEach((point, index) => {
      const next = points[(index + 1) % points.length];
      const a = side(point);
      const b = side(next);
      if (a <= 0) kept.push(point);
      if ((a < 0 && b > 0) || (a > 0 && b < 0)) {
        const share = a / (a - b);
        kept.push({ x: point.x + (next.x - point.x) * share, y: point.y + (next.y - point.y) * share });
      }
    });
    return kept;
  }

  static center(points) {
    let area = 0;
    let x = 0;
    let y = 0;
    points.forEach((point, index) => {
      const next = points[(index + 1) % points.length];
      const cross = point.x * next.y - next.x * point.y;
      area += cross;
      x += (point.x + next.x) * cross;
      y += (point.y + next.y) * cross;
    });
    return { x: x / (area * 3), y: y / (area * 3), area: Math.abs(area / 2) };
  }

  static circle(radius, steps, x = 0, y = 0) {
    return Array.from({ length: steps }, (_, index) => ({ x: x + Math.cos((index / steps) * Math.PI * 2) * radius, y: y + Math.sin((index / steps) * Math.PI * 2) * radius }));
  }

  static trace(ctx, points) {
    points.forEach(({ x, y }, index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }
}
