import { QUEST_PANEL, QUESTS } from '../data/quests.js';
import { QUEST_STORIES, QUEST_TEXT } from '../data/questText.js';
import { QuestText } from '../quests/QuestText.js';
import { StoryFlower } from '../render/StoryFlower.js';
import { TextFit } from './TextFit.js';

export class QuestPanel {
  static render(ctx, quest, distance, simple, petals = 0) {
    const { x, y, width, height, padding, radius, opacity, edgeWidth, title, body, bodyTop, bodyHeight, distance: small, text, metersPerPixel, story } = QUEST_PANEL;
    const chapter = Boolean(QUESTS[quest.id].story);
    const { background, edge, muted } = chapter ? story : QUEST_PANEL;
    const { flower } = story;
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
    TextFit.fillLine(ctx, QuestText.format(QUEST_STORIES[quest.id].name, quest, simple), x + padding, y + padding - 1, inner - (chapter ? flower.right : 0), title, { bold: true });
    ctx.fillStyle = text;
    TextFit.fillBlock(ctx, QuestText.goal(quest, simple), x + padding, y + bodyTop, inner, bodyHeight, body);
    if (chapter) StoryFlower.render(ctx, x + width - flower.right, y + flower.top, flower.radius, { petals, ready: quest.done });
    if (distance !== null) {
      ctx.fillStyle = muted;
      ctx.textBaseline = 'alphabetic';
      TextFit.fillLine(ctx, QuestText.page(QUEST_TEXT.away, simple, { meters: Math.round(distance * metersPerPixel) }), x + padding, y + height - padding * 0.7, inner, small);
    }
    ctx.restore();
  }
}
