import { QUEST_PANEL } from '../data/quests.js';
import { QUEST_STORIES, QUEST_TEXT } from '../data/questText.js';
import { QuestText } from '../quests/QuestText.js';
import { TextFit } from './TextFit.js';

export class QuestPanel {
  static render(ctx, quest, distance, simple) {
    const { x, y, width, height, padding, radius, background, opacity, edge, edgeWidth, title, body, bodyTop, bodyHeight, distance: small, text, muted, metersPerPixel } = QUEST_PANEL;
    const inner = width - padding * 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = background;
    ctx.fill();
    ctx.globalAlpha /= opacity;
    ctx.strokeStyle = edge;
    ctx.lineWidth = edgeWidth;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = muted;
    TextFit.fillLine(ctx, QuestText.format(QUEST_STORIES[quest.id].name, quest, simple), x + padding, y + padding - 1, inner, title, { bold: true });
    ctx.fillStyle = text;
    TextFit.fillBlock(ctx, QuestText.goal(quest, simple), x + padding, y + bodyTop, inner, bodyHeight, body);
    if (distance !== null) {
      ctx.fillStyle = muted;
      ctx.textBaseline = 'alphabetic';
      TextFit.fillLine(ctx, QuestText.page(QUEST_TEXT.away, simple, { meters: Math.round(distance * metersPerPixel) }), x + padding, y + height - padding * 0.7, inner, small);
    }
    ctx.restore();
  }
}
