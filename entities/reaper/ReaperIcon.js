import { CONFIG } from '../../data/config.js';
import { REAPER_CLASS_COLOR } from '../../data/reaper/figure.js';
import { REAPER_LOOKS } from '../../data/reaper/looks.js';
import { ReaperFigure } from './ReaperFigure.js';
import { ReaperPose } from './ReaperPose.js';

const UP = -Math.PI / 2;
const figures = new Map();

export class ReaperIcon {
  static figure(id) {
    const key = id ?? 'base';
    if (!figures.has(key)) {
      const figure = new ReaperFigure();
      figure.wear(id);
      figures.set(key, { figure, seenAt: null });
    }
    return figures.get(key);
  }

  static render(ctx, id, { x, y, radius, time }) {
    const entry = ReaperIcon.figure(id);
    const body = { x: 0, y: 0, radius: CONFIG.player.radius };
    const pose = { ...ReaperPose.named('home'), look: 0 };
    const gap = entry.seenAt === null ? 0 : Math.min(0.1, Math.max(0, time - entry.seenAt));
    entry.seenAt = time;
    entry.figure.update(gap, body, pose, UP, time);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius / body.radius, radius / body.radius);
    entry.figure.render(ctx, body, pose, UP, { unarmed: true, color: REAPER_LOOKS[id]?.color ?? REAPER_CLASS_COLOR, time, mood: 1 });
    ctx.restore();
  }
}
