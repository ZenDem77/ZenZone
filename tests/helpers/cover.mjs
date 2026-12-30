const inside = (points, { x, y }) => {
  let hits = 0;
  points.forEach(([ax, ay], index) => {
    const [bx, by] = points[(index + 1) % points.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hits++;
  });
  return hits;
};

export const coverOf = (draw, { from: [start, starts], until: [end, ends], at }) => {
  const covers = [];
  const saved = [];
  let place = [1, 0, 0, 1, 0, 0];
  let alpha = 1;
  let paths = [];
  let on = false;
  let world = null;
  const times = ([a, b, c, d, e, f]) => {
    const [A, B, C, D, E, F] = place;
    place = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F];
  };
  const put = (x, y) => [place[0] * x + place[2] * y + place[4], place[1] * x + place[3] * y + place[5]];
  const add = (x, y) => {
    if (paths.length === 0) paths.push([]);
    paths.at(-1).push(put(x, y));
  };
  const tools = {
    save: () => saved.push([place, alpha]),
    restore: () => { [place, alpha] = saved.pop(); },
    translate: (x, y) => times([1, 0, 0, 1, x, y]),
    rotate: (angle) => times([Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0]),
    scale: (x, y = x) => times([x, 0, 0, y, 0, 0]),
    transform: (...values) => times(values),
    setTransform: (...values) => { place = values.length === 6 ? values : [1, 0, 0, 1, 0, 0]; },
    beginPath: () => { paths = []; },
    moveTo: (x, y) => paths.push([put(x, y)]),
    lineTo: add,
    quadraticCurveTo: (a, b, x, y) => { add(a, b); add(x, y); },
    bezierCurveTo: (a, b, c, d, x, y) => { add(a, b); add(c, d); add(x, y); },
    rect: (x, y, w, h) => paths.push([put(x, y), put(x + w, y), put(x + w, y + h), put(x, y + h)], [put(x, y)]),
    arc: (x, y, radius, first, last) => { for (let step = 0; step <= 16; step++) add(x + Math.cos(first + ((last - first) * step) / 16) * radius, y + Math.sin(first + ((last - first) * step) / 16) * radius); },
    ellipse: (x, y, wide, tall, turn, first, last) => {
      for (let step = 0; step <= 16; step++) {
        const angle = first + ((last - first) * step) / 16;
        const [a, b] = [Math.cos(angle) * wide, Math.sin(angle) * tall];
        add(x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn));
      }
    },
    fill: () => {
      if (!on || !world) return;
      const hits = paths.reduce((sum, points) => sum + inside(points, world), 0);
      if (hits % 2 === 1) covers.push({ alpha, color: String(ctx.fillStyle) });
    },
    fillRect: (x, y, w, h) => {
      if (on && world && inside([put(x, y), put(x + w, y), put(x + w, y + h), put(x, y + h)], world) % 2 === 1) covers.push({ alpha, color: String(ctx.fillStyle) });
    },
    measureText: (text) => ({ width: text.length * 8 }),
  };
  const ctx = new Proxy({}, {
    get: (target, key) => {
      if (key === 'globalAlpha') return alpha;
      if (key === 'canvas') return { width: 1280, height: 720 };
      if (key in target) return target[key];
      if (String(key).startsWith('create')) return () => ({ addColorStop() {} });
      return (...values) => tools[key]?.(...values);
    },
    set: (target, key, value) => {
      if (key === 'globalAlpha') alpha = value;
      else target[key] = value;
      return true;
    },
  });
  const first = start[starts];
  const last = end[ends];
  start[starts] = (...values) => {
    const [x, y] = put(at.x, at.y);
    world = { x, y };
    const result = first.apply(start, values);
    on = true;
    return result;
  };
  end[ends] = (...values) => {
    on = false;
    return last.apply(end, values);
  };
  draw(ctx);
  delete start[starts];
  delete end[ends];
  return covers;
};
