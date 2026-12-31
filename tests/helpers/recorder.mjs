import assert from 'node:assert/strict';

export const recorder = () => {
  let place = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  let alpha = 1;
  const saved = [];
  const seen = { round: [], most: 0, count: 0, fills: new Set() };
  let path = [];
  const valid = (name, values) => values.forEach((value) => assert.ok(typeof value !== 'number' || Number.isFinite(value), `${name}(${values.join(', ')})`));
  const times = (n) => {
    const { a, b, c, d, e, f } = place;
    place = { a: a * n.a + c * n.b, b: b * n.a + d * n.b, c: a * n.c + c * n.d, d: b * n.c + d * n.d, e: a * n.e + c * n.f + e, f: b * n.e + d * n.f + f };
  };
  const round = (x, y, radius, from, to) => {
    if (Math.abs(to - from) < Math.PI * 1.7) return;
    path.push({ x: place.a * x + place.c * y + place.e, y: place.b * x + place.d * y + place.f, radius: radius * Math.hypot(place.a, place.b) });
  };
  const paint = () => {
    seen.count++;
    seen.most = Math.max(seen.most, alpha);
  };
  const tools = {
    save: () => saved.push({ place, alpha }),
    restore: () => { ({ place, alpha } = saved.pop()); },
    translate: (x, y) => times({ a: 1, b: 0, c: 0, d: 1, e: x, f: y }),
    rotate: (angle) => times({ a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle), e: 0, f: 0 }),
    scale: (x, y = x) => times({ a: x, b: 0, c: 0, d: y, e: 0, f: 0 }),
    arc: (x, y, radius, from, to) => round(x, y, radius, from, to),
    ellipse: (x, y, wide, tall, turn, from, to) => round(x, y, Math.max(wide, tall), from, to),
    beginPath: () => { path = []; },
    fill: () => {
      seen.fills.add(String(ctx.fillStyle));
      paint();
    },
    stroke: () => {
      seen.round.push(...path);
      paint();
    },
    measureText: (text) => ({ width: text.length * 8 }),
  };
  const ctx = new Proxy({}, {
    get: (target, key) => {
      if (key === 'seen') return seen;
      if (key === 'canvas') return { width: 1280, height: 720 };
      if (key === 'globalAlpha') return alpha;
      if (key in target) return target[key];
      if (String(key).startsWith('create')) return () => ({ addColorStop() {} });
      return (...values) => {
        valid(String(key), values);
        return tools[key]?.(...values);
      };
    },
    set: (target, key, value) => {
      valid(String(key), [value]);
      if (key === 'globalAlpha') alpha = value;
      else target[key] = value;
      return true;
    },
  });
  return ctx;
};
