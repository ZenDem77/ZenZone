const OUTER = 12;
const INNER = 24;
const TIP = OUTER;

export class ScytheShape {
  static curve({ head, blade: { reach, back, bulge, heel } }) {
    const points = [[head - 2, -heel], [head + bulge, reach * 0.16], [head + bulge * 0.72, reach * 0.72], [head - back, reach]];
    return (t) => {
      const u = 1 - t;
      const weights = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
      const slopes = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t];
      const mix = (list, axis) => points.reduce((sum, point, index) => sum + point[axis] * list[index], 0);
      const [dx, dy] = [mix(slopes, 0), mix(slopes, 1)];
      const length = Math.hypot(dx, dy) || 1;
      return { x: mix(weights, 0), y: mix(weights, 1), nx: dy / length, ny: -dx / length, tx: dx / length, ty: dy / length };
    };
  }

  static depth({ blade: { thick, notches } }, t) {
    const body = thick * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.7 * (1 - t) ** 0.42 * 1.35 * Math.min(1, 0.3 + t * 5);
    return Math.max(0, body - (notches.some((at) => Math.abs(at - t) < 0.022) ? 4 : 0));
  }

  static inside(settings, t, share) {
    const { x, y, nx, ny } = ScytheShape.curve(settings)(t);
    const deep = ScytheShape.depth(settings, t) * share;
    return [x - nx * deep, y - ny * deep];
  }

  static back(settings) {
    return Array.from({ length: OUTER + 1 }, (_, index) => ScytheShape.inside(settings, index / OUTER, 0));
  }

  static front(settings, share = 1) {
    return Array.from({ length: INNER + 1 }, (_, index) => ScytheShape.inside(settings, 1 - index / INNER, share));
  }

  static blade(settings, share = 1) {
    return [...ScytheShape.back(settings), ...ScytheShape.front(settings, share).slice(1)];
  }

  static tip(settings) {
    return ScytheShape.back(settings)[TIP];
  }

  static bladeBones(settings) {
    const { bones, along, thorn, reach } = settings.blade;
    const at = ScytheShape.curve(settings);
    const long = ((reach * along * 1.12) / bones) * 0.46;
    return Array.from({ length: bones }, (_, index) => {
      const share = (bones - 1 - index) / bones;
      const { x, y, nx, ny, tx, ty } = at(0.07 + share * along);
      const small = 1 - share * 0.55;
      const place = (forward, out) => [x + tx * forward * long + nx * out * small, y + ty * forward * long + ny * out * small];
      return {
        outline: [place(-1, -3.4), place(-1, 2.2), place(-0.5, 4), place(-1.1, 4 + thorn), place(0.55, 4), place(1, 2.2), place(1, -3.4), place(0, -5.6)],
        light: [place(-0.6, 2), place(0.55, 2)],
        crack: [place(0, 0.4), place(0, -4)],
      };
    });
  }

  static poleBones({ pole: { width, spine: [from, to], step, thorn } }) {
    const half = width / 2;
    const long = step * 0.86;
    const count = Math.max(0, Math.floor((to - from + step * 0.2) / step));
    return Array.from({ length: count }, (_, index) => {
      const x = from + index * step;
      return {
        outline: [[x, -half * 0.9], [x + long * 0.2, -half - 2.2], ...(thorn > 0 ? [[x - long * 0.1, -half - 2.2 - thorn]] : []), [x + long * 0.8, -half - 2.2], [x + long, -half * 0.9], [x + long, half * 0.9], [x + long * 0.8, half + 1.8], [x + long * 0.2, half + 1.8], [x, half * 0.9]],
        crack: [[x + long * 0.5, -half * 0.5], [x + long * 0.5, half * 0.8]],
      };
    });
  }

  static joint({ head, blade: { heel } }) {
    return [[head - 9, -5], [head - 4, -heel * 0.7], [head - 9, -heel - 9], [head + 5, -heel * 0.8], [head + 10, -3], [head + 9, 6], [head - 1, 10], [head - 10, 5]];
  }

  static spike({ butt, pole: { width } }) {
    const half = width / 2 + 2.4;
    return [[butt - 13, 0], [butt, -half], [butt + 6, 0], [butt, half]];
  }

  static second({ head, blade: { heel }, second: { reach, back, thick } }) {
    const root = -heel * 0.3;
    const bend = (a, b, c) => Array.from({ length: 9 }, (_, index) => {
      const t = index / 8;
      const u = 1 - t;
      return [0, 1].map((axis) => u * u * a[axis] + 2 * u * t * b[axis] + t * t * c[axis]);
    });
    const tip = [head - back, root - reach];
    const outer = bend([head + 6, root], [head + 12, root - reach * 0.6], tip);
    const inner = bend(tip, [head + 1 - thick * 0.4, root - reach * 0.55], [head - thick, root]);
    return { outline: [...outer, ...inner.slice(1)], inner };
  }
}
