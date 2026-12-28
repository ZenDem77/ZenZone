import { DUNGEON_RANKS, DUNGEON_VIEW, STORY_GATE } from '../data/dungeons.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { WorldPortal } from '../effects/WorldPortal.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { KeyGateRenderer } from './KeyGateRenderer.js';

export class GateRenderer {
  static render(ctx, gate, { time, progress, turning = null }) {
    const { portal, color } = DUNGEON_RANKS[gate.rank];
    const opening = KeyGateRenderer.opening(turning);
    if (turning !== null) KeyGateRenderer.cracks(ctx, gate, turning);
    WorldPortal.render(ctx, gate, opening, time + gate.id, gate.story ? STORY_GATE.portal : portal);
    if (gate.extra) KeyGateRenderer.teeth(ctx, gate, time, opening);
    if (turning !== null) KeyGateRenderer.key(ctx, gate, turning);
    GateRenderer.ring(ctx, gate, progress, color, DUNGEON_VIEW.gate.ring);
  }

  static renderLabel(ctx, gate, { near, simple }) {
    const { rooms } = DUNGEON_RANKS[gate.rank];
    const { labelLift, labelSize, subSize, subGap } = DUNGEON_VIEW.gate;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = [gate.story ? DUNGEON_TEXT.gate.story : DUNGEON_TEXT.gate.name, ...(near ? [DUNGEON_TEXT.gate.label, DUNGEON_TEXT.gate.locked, DUNGEON_TEXT.gate.enter] : [])];
    const top = gate.y - labelLift - (lines.length - 1) * subGap;
    lines.forEach((line, index) => {
      OutlinedText.render(ctx, TutorialText.pick(line, simple, { rank: gate.rank, level: gate.level, rooms }), gate.x, top + index * subGap, index === 0 ? labelSize : subSize);
    });
    ctx.restore();
  }

  static ring(ctx, { x, y }, progress, color, { radius, width }) {
    if (progress <= 0) return;
    ctx.save();
    ctx.strokeStyle = DUNGEON_VIEW.outline;
    ctx.lineWidth = width + 4;
    ctx.lineCap = 'round';
    for (const [stroke, size] of [[DUNGEON_VIEW.outline, width + 4], [color, width]]) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
