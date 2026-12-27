import { MOON } from '../data/katana/moon.js';
import { MoonShape } from '../render/MoonShape.js';

const SHAPE = { colors: MOON.colors, tilt: MOON.gauge.tilt, line: 1.3 };

export class MoonSign {
  static chapter(ctx, size, lit) {
    MoonShape.render(ctx, size, lit, { ...SHAPE, back: 0.95 });
  }

  static goal(ctx, size, done) {
    MoonShape.render(ctx, size, done ? 0.32 : 0, { ...SHAPE, back: 0.9, opacity: done ? 1 : 0.7 });
  }

  static phase(ctx, size, index, reached) {
    MoonShape.render(ctx, size, MOON.lit[MOON.phases[index].points], { ...SHAPE, back: 0.95, opacity: reached ? 1 : 0.55 });
  }

  static dot(ctx, radius) {
    MoonShape.render(ctx, radius, 0.3, { colors: MOON.colors, tilt: -0.5, line: 1.1, back: 1 });
  }

  static mark(ctx, size, { lit, tilt }) {
    MoonShape.render(ctx, size, lit, { colors: MOON.colors, tilt, line: 1.3, back: 0.9 });
  }

  static get light() {
    return MOON.colors.light;
  }
}
