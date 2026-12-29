import { JOURNAL_TEXT } from '../../data/journalText.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { STORY_FLOWER, STORY_QUEST_TEXT } from '../../data/storyQuest.js';
import { StoryText } from '../../quests/StoryText.js';
import { StoryFlower } from '../../render/StoryFlower.js';
import { StoryProgress } from '../../systems/StoryProgress.js';
import { JournalPart } from './JournalPart.js';
import { RowList } from './RowList.js';
import { StoryStage } from './StoryStage.js';

export class StoryChapters extends JournalPart {
  constructor(page) {
    super(page);
    this.rows = new RowList(this.look.list);
    this.chosen = null;
  }

  static entries(run) {
    const step = StoryProgress.step(run);
    const petals = StoryProgress.petals(run);
    return StoryProgress.chapters.map((chapter, index) => {
      const done = index < petals;
      const current = step.id === chapter;
      return done || current ? { id: chapter, done, current } : {};
    });
  }

  get id() {
    return 'story';
  }

  get name() {
    return JOURNAL_TEXT.parts.story;
  }

  get look() {
    return JOURNAL_VIEW.quests.chapters;
  }

  onOpen({ state }) {
    this.rows.clear();
    this.chosen = StoryChapters.entries(state.game.run).findLast(({ id }) => id)?.id ?? null;
  }

  stageKey() {
    return this.chosen;
  }

  update(input, rect, { state }) {
    this.chosen = this.rows.update(input, rect, StoryChapters.entries(state.game.run)) ?? this.chosen;
  }

  isHovering() {
    return this.rows.hovered !== null;
  }

  render(ctx, rect, { state }) {
    this.rows.render(rect, StoryChapters.entries(state.game.run), (chapter, row, index) => this.renderChapter(ctx, row, chapter, index, state));
  }

  renderChapter(ctx, row, { id, done, current }, index, state) {
    const { icon, petal, textX, titleY, noteY, title: size, right, tick, hidden } = this.look;
    const { page } = this;
    const { words } = page;
    const x = row.x + textX;
    const edge = row.x + row.width - right;
    ctx.save();
    if (!id) ctx.globalAlpha *= hidden;
    page.row(ctx, row, { chosen: Boolean(id) && id === this.chosen, hovered: Boolean(id) && id === this.rows.hovered });
    this.renderPetal(ctx, row.x + icon, row.y + row.height / 2, petal, done);
    page.text(ctx, id ? StoryText.title({ id }, state.game.tutorialProgress.simpleMode) : page.pick(STORY_QUEST_TEXT.hidden, state), x, row.y + titleY, { size, bold: Boolean(id), color: id ? words.color : words.muted });
    page.text(ctx, page.pick(STORY_QUEST_TEXT.chapter, state, { number: index + 1 }), x, row.y + noteY, { size: words.small, color: words.muted });
    if (done) page.tick(ctx, edge - tick, row.y + row.height / 2, tick, words.good, 3.4);
    else if (current) page.text(ctx, page.pick(JOURNAL_TEXT.quests.now, state), edge, row.y + row.height / 2 + 1, { size: words.small, bold: true, color: words.accent, align: 'right', baseline: 'middle' });
    ctx.restore();
  }

  renderPetal(ctx, x, y, size, lit) {
    const { colors } = STORY_FLOWER;
    ctx.save();
    ctx.translate(x, y + size * 0.56);
    StoryFlower.tracePetal(ctx, size);
    ctx.fillStyle = lit ? colors.edge : colors.dim;
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  renderStage(ctx, place, { state }, time) {
    StoryStage.render(ctx, place, state.game.run, state.game.tutorialProgress.simpleMode, time, this.chosen);
  }
}
