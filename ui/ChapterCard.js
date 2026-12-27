import { CONFIG } from '../data/config.js';
import { CHAPTER_CARD, STORY_FLOWER, STORY_QUEST_TEXT } from '../data/storyQuest.js';
import { Easing } from '../cinematics/Easing.js';
import { QuestText } from '../quests/QuestText.js';
import { StoryText } from '../quests/StoryText.js';
import { StoryFlower } from '../render/StoryFlower.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from './TextFit.js';

export class ChapterCard {
  constructor() {
    this.clear();
  }

  clear() {
    this.quest = null;
    this.age = 0;
  }

  show(quest) {
    this.quest = quest;
    this.age = 0;
  }

  update(realDt) {
    if (!this.quest) return;
    this.age += realDt;
    if (this.age >= CHAPTER_CARD.duration) this.clear();
  }

  get shown() {
    const { duration, enter, leave } = CHAPTER_CARD;
    return Easing.inOut(Easing.clamp01(Math.min(this.age / enter, (duration - this.age) / leave)));
  }

  render(ctx, simple) {
    if (!this.quest) return;
    const { lightAt, light, flower, label, title, goal } = CHAPTER_CARD;
    const { width } = CONFIG.canvas;
    const center = width / 2;
    const chapter = StoryProgress.chapters.indexOf(this.quest.id);
    const lit = Easing.clamp01((this.age - lightAt) / light);
    ctx.save();
    ctx.globalAlpha *= this.shown;
    this.renderShade(ctx);
    const burst = Math.sin(Math.PI * Easing.clamp01((this.age - lightAt) / (light * 2.4)));
    StoryFlower.render(ctx, center, flower.y, flower.radius * (1 + burst * 0.1), { petals: chapter, lighting: Easing.out(lit), glow: flower.glow + flower.burst * burst, turn: -(chapter / STORY_FLOWER.petals) * Math.PI * 2 * Easing.inOut(Easing.clamp01(this.age / lightAt)) });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    this.line(ctx, TutorialText.pick(STORY_QUEST_TEXT.chapter, simple, { number: chapter + 1 }), center, width, label);
    this.line(ctx, StoryText.title(this.quest, simple), center, title.width, title);
    ctx.globalAlpha *= lit;
    this.line(ctx, QuestText.goal(this.quest, simple), center, goal.width, goal);
    ctx.restore();
  }

  line(ctx, text, x, width, { y, size, color }) {
    ctx.fillStyle = color;
    TextFit.fillLine(ctx, text, x, y, width, size, { bold: true });
  }

  renderShade(ctx) {
    const { shade, flower } = CHAPTER_CARD;
    const { width, height } = CONFIG.canvas;
    const dark = ctx.createRadialGradient(width / 2, height / 2, shade.inner, width / 2, height / 2, shade.outer);
    dark.addColorStop(0, `rgba(${shade.color}, ${shade.opacity * 0.45})`);
    dark.addColorStop(1, `rgba(${shade.color}, ${shade.opacity})`);
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, width, height);
    const behind = ctx.createRadialGradient(width / 2, flower.y + 80, 0, width / 2, flower.y + 80, 420);
    behind.addColorStop(0, `rgba(${shade.color}, ${shade.opacity * 0.8})`);
    behind.addColorStop(1, `rgba(${shade.color}, 0)`);
    ctx.fillStyle = behind;
    ctx.fillRect(0, 0, width, height);
  }
}
