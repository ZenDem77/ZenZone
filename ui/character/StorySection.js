import { STORY_PAGE, STORY_QUEST_TEXT } from '../../data/storyQuest.js';
import { QuestText } from '../../quests/QuestText.js';
import { StoryText } from '../../quests/StoryText.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { StoryFlower } from '../../render/StoryFlower.js';
import { QuestSystem } from '../../systems/QuestSystem.js';
import { StoryProgress } from '../../systems/StoryProgress.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';

export class StorySection {
  static rect(x, y, width) {
    return { x, y, width, height: STORY_PAGE.height };
  }

  static render(ctx, area, run, { simple, font }) {
    const step = StoryProgress.step(run);
    const petals = StoryProgress.petals(run);
    StorySection.renderPage(ctx, area, run.quests.tracked === step.id);
    const { flower } = STORY_PAGE;
    const over = step.id === 'told';
    StoryFlower.render(ctx, area.x + flower.x, area.y + flower.y, flower.radius, { petals, lighting: step.quest || over ? 0.4 : null, ready: over || Boolean(step.quest?.done), glow: flower.glow });
    StorySection.renderText(ctx, area, step, run, simple, font);
    StorySection.renderChapters(ctx, area, step, petals, simple, font);
  }

  static renderPage(ctx, { x, y, width, height }, tracked) {
    const { radius, background, border, inner, stars } = STORY_PAGE;
    const random = new SeededRandom(stars.seed);
    ctx.save();
    const night = ctx.createLinearGradient(x, y, x, y + height);
    background.forEach((color, index) => night.addColorStop(index, color));
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = night;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = tracked ? 3 : 1.5;
    ctx.stroke();
    ctx.strokeStyle = inner;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, width - 8, height - 8, radius - 3);
    ctx.stroke();
    ctx.fillStyle = stars.color;
    for (let index = 0; index < stars.count; index++) {
      ctx.globalAlpha = random.range(0.12, 0.45);
      ctx.beginPath();
      ctx.arc(x + random.range(8, width - 8), y + random.range(8, height - 8), random.range(...stars.size), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  static renderText(ctx, area, step, run, simple, family) {
    const { text, rows, button } = STORY_PAGE;
    const left = area.x + text.x;
    const inner = area.width - text.x - text.right;
    const goal = StoryText.goal(step, simple);
    const put = (value, y, size, color, options = {}, width = inner) => {
      ctx.fillStyle = color;
      TextFit.fillLine(ctx, value, left, area.y + y, width, size, { family, ...options });
    };
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    put(StoryText.label(step, simple), rows.label, text.line, text.accent, { bold: true }, inner - (step.quest ? button.width * 2 + button.gap * 2 : 0));
    put(StoryText.title(step, simple), rows.title, text.title, text.color, { bold: true });
    if (step.quest) {
      put(goal, rows.body, text.body, step.quest.done ? text.done : text.color);
      put(QuestText.reward(step.quest, QuestSystem.expFor(step.quest, run), simple), rows.reward, text.line, text.reward, { bold: true });
    } else {
      ctx.font = TextFit.font(text.body, { family });
      TextFit.lines(ctx, goal, inner).slice(0, 2).forEach((line, index) => put(line, rows.body + index * rows.lineHeight, text.body, text.color));
    }
    ctx.font = `italic ${text.line}px ${family}`;
    ctx.fillStyle = text.muted;
    ctx.fillText(TextFit.clip(ctx, StoryText.line(step, simple), inner), left, area.y + rows.line);
    ctx.restore();
  }

  static renderChapters(ctx, area, step, petals, simple, family) {
    const { chapters, text } = STORY_PAGE;
    const column = (area.width - chapters.side * 2) / StoryProgress.chapters.length;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    StoryProgress.chapters.forEach((id, index) => {
      const x = area.x + chapters.side + column * (index + 0.5);
      const done = index < petals;
      const current = step.id === id;
      ctx.fillStyle = done ? text.color : current ? text.reward : STORY_PAGE.inner;
      ctx.beginPath();
      ctx.arc(x, area.y + chapters.y, chapters.dot * (done || current ? 0.75 : 0.5), 0, Math.PI * 2);
      ctx.fill();
      const name = done || current ? StoryText.title({ id }, simple) : TutorialText.pick(STORY_QUEST_TEXT.hidden, simple);
      ctx.fillStyle = current ? text.reward : done ? text.muted : STORY_PAGE.inner;
      ctx.font = TextFit.font(text.small, { bold: current, family });
      TextFit.lines(ctx, name, column - 6).slice(0, 3).forEach((line, row) => ctx.fillText(line, x, area.y + chapters.name + row * chapters.lineHeight));
    });
    ctx.restore();
  }
}
