import { CONFIG } from '../../data/config.js';
import { KATANA_LOOKS } from '../../data/katana/looks.js';
import { KATANA_CLASS_COLOR } from '../../data/katana/figure.js';
import { KatanaFigure } from './KatanaFigure.js';
import { KatanaPose } from './KatanaPose.js';

const UP = -Math.PI / 2;
const figures = new Map();

export class KatanaIcon {
  static figure(id) {
    const key = id ?? 'base';
    if (!figures.has(key)) {
      const figure = new KatanaFigure();
      figure.wear(id);
      figures.set(key, { figure, seenAt: null });
    }
    return figures.get(key);
  }

  static render(ctx, id, { x, y, radius, time }) {
    const entry = KatanaIcon.figure(id);
    const body = { x: 0, y: 0, radius: CONFIG.player.radius };
    const pose = KatanaPose.named('home');
    const gap = entry.seenAt === null ? 0 : Math.min(0.1, Math.max(0, time - entry.seenAt));
    entry.seenAt = time;
    entry.figure.update(gap, body, pose, UP, time);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius / body.radius, radius / body.radius);
    entry.figure.render(ctx, body, pose, UP, { unarmed: true, color: KATANA_LOOKS[id]?.color ?? KATANA_CLASS_COLOR, time });
    ctx.restore();
  }
}
