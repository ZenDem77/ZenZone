import { CONFIG } from '../../data/config.js';
import { DAGGER_CLASS_COLOR } from '../../data/dagger/figure.js';
import { DAGGER_LOOKS } from '../../data/dagger/looks.js';
import { DaggerFigure } from './DaggerFigure.js';
import { DaggerPose } from './DaggerPose.js';

const UP = -Math.PI / 2;
const figures = new Map();

export class DaggerIcon {
  static figure(id) {
    const key = id ?? 'base';
    if (!figures.has(key)) {
      const figure = new DaggerFigure();
      figure.wear(id);
      figures.set(key, { figure, seenAt: null });
    }
    return figures.get(key);
  }

  static render(ctx, id, { x, y, radius, time }) {
    const entry = DaggerIcon.figure(id);
    const body = { x: 0, y: 0, radius: CONFIG.player.radius };
    const pose = { ...DaggerPose.named('home'), look: 0, pace: 0 };
    const gap = entry.seenAt === null ? 0 : Math.min(0.1, Math.max(0, time - entry.seenAt));
    entry.seenAt = time;
    entry.figure.update(gap, body, pose, UP, time);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius / body.radius, radius / body.radius);
    entry.figure.render(ctx, body, pose, UP, { unarmed: true, color: DAGGER_LOOKS[id]?.color ?? DAGGER_CLASS_COLOR, share: 0.6, time });
    ctx.restore();
  }
}
