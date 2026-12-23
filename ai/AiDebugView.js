import { CONFIG } from '../data/config.js';

export class AiDebugView {
  static render(ctx, enemy) {
    const view = CONFIG.aiDebugView;
    const { brain } = enemy;
    ctx.save();
    AiDebugView.renderRanges(ctx, enemy, view);
    AiDebugView.renderLock(ctx, brain, enemy, view);
    ctx.font = `bold ${view.font}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = view.labelOutline;
    ctx.fillStyle = view.labelColor;
    const label = enemy.state === 'chasing' || brain.heavyDodge.active ? brain.mode : enemy.state;
    const y = enemy.y - enemy.radius - view.labelOffset;
    ctx.strokeText(label, enemy.x, y);
    ctx.fillText(label, enemy.x, y);
    ctx.restore();
  }

  static renderRanges(ctx, enemy, view) {
    const range = enemy.attackStyle ? enemy.brain.profile.ranges?.[enemy.attackStyle] : null;
    if (range === undefined || range === null) return;
    const radii = (Array.isArray(range) ? range : [range]).filter((radius) => Number.isFinite(radius) && radius > 0);
    ctx.globalAlpha = view.rangeOpacity;
    ctx.strokeStyle = view.rangeColor;
    ctx.lineWidth = view.rangeWidth;
    for (const radius of radii) {
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  static renderLock(ctx, brain, enemy, view) {
    const marker = brain.lockMarker;
    if (!marker) return;
    const age = enemy.time - marker.at;
    if (age < 0 || age > view.lockMarkerTime) return;
    const size = view.lockSize;
    ctx.globalAlpha = 1 - age / view.lockMarkerTime;
    ctx.strokeStyle = view.lockColor;
    ctx.lineWidth = view.lockWidth;
    ctx.beginPath();
    ctx.moveTo(marker.x - size, marker.y - size);
    ctx.lineTo(marker.x + size, marker.y + size);
    ctx.moveTo(marker.x + size, marker.y - size);
    ctx.lineTo(marker.x - size, marker.y + size);
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(marker.x, marker.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
