import { KIYO_BODY } from '../../data/kiyo/body.js';

const { smooth: STEPS, skin } = KIYO_BODY;
const KEYS = ['x', 'y', 'radius', 'z', 'along'];
const MIXED = [...KEYS, 'nx', 'ny', 'fx', 'fy', 'half', 'lit'];
const ENDS = [0.4, 0.7, 0.88, 0.97, 1];

export class KiyoCurve {
  static half(radius, z) {
    if (z <= -1) return 0;
    return z >= 0 ? radius * (1 + z * skin.tall) : radius * Math.sqrt(1 - z * z);
  }

  static of(stations, steps = STEPS) {
    if (stations.length < 2) return [];
    const points = [];
    for (let index = 0; index < stations.length - 1; index++) {
      const a = stations[Math.max(0, index - 1)];
      const b = stations[index];
      const c = stations[index + 1];
      const d = stations[Math.min(stations.length - 1, index + 2)];
      for (let step = 0; step < steps; step++) {
        const t = step / steps;
        const point = { dry: b.dry };
        for (const key of KEYS) point[key] = 0.5 * (2 * b[key] + (c[key] - a[key]) * t + (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key]) * t * t + (3 * b[key] - a[key] - 3 * c[key] + d[key]) * t * t * t);
        points.push(point);
      }
    }
    points.push({ ...stations.at(-1) });
    return KiyoCurve.sided(points);
  }

  static sided(points) {
    const { light } = skin;
    points.forEach((point, index) => {
      const before = points[Math.max(0, index - 1)];
      const after = points[Math.min(points.length - 1, index + 1)];
      const length = Math.hypot(before.x - after.x, before.y - after.y) || 1;
      point.fx = (before.x - after.x) / length;
      point.fy = (before.y - after.y) / length;
      point.nx = -point.fy;
      point.ny = point.fx;
      point.half = KiyoCurve.half(Math.max(0, point.radius), point.z);
      point.lit = point.nx * light.x + point.ny * light.y;
    });
    return points;
  }

  static runs(points, keep) {
    const runs = [];
    let run = null;
    for (const point of points) {
      if (!keep(point)) run = null;
      else if (run) run.push(point);
      else runs.push(run = [point]);
    }
    return runs.filter(({ length }) => length > 1);
  }

  static risen(points) {
    const runs = [];
    let run = null;
    points.forEach((point, index) => {
      const before = points[index - 1];
      if (point.z > -1) {
        if (!run) runs.push(run = before ? KiyoCurve.shore(point, before).reverse() : []);
        run.push(point);
      } else if (run) {
        run.push(...KiyoCurve.shore(before, point));
        run = null;
      }
    });
    return runs.filter(({ length }) => length > 1);
  }

  static shore(dry, sunk) {
    const reach = (dry.z + 1) / (dry.z - sunk.z);
    return ENDS.map((share) => {
      const point = KiyoCurve.mix(dry, sunk, reach * share);
      point.half = KiyoCurve.half(point.radius, point.z);
      return point;
    });
  }

  static mix(from, to, share) {
    const mixed = { ...from };
    for (const key of MIXED) mixed[key] = from[key] + (to[key] - from[key]) * share;
    return mixed;
  }

  static at(run, along) {
    let index = 1;
    while (index < run.length - 1 && run[index].along < along) index++;
    const from = run[index - 1];
    const to = run[index];
    const share = Math.max(0, Math.min(1, (along - from.along) / (to.along - from.along || 1)));
    return KiyoCurve.mix(from, to, share);
  }

  static side(ctx, run, away, start = true) {
    run.forEach((point, index) => {
      const reach = away(point, index);
      const x = point.x + point.nx * reach;
      const y = point.y + point.ny * reach;
      if (index === 0 && start) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
  }

  static ribbon(ctx, run, left, right) {
    KiyoCurve.side(ctx, run, left);
    for (let index = run.length - 1; index >= 0; index--) {
      const point = run[index];
      const reach = right(point, index);
      ctx.lineTo(point.x + point.nx * reach, point.y + point.ny * reach);
    }
    ctx.closePath();
  }
}
