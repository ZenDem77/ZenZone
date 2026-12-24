import { QUEST_PAGE, QUEST_RULES, TRUST } from '../../data/quests.js';
import { QUEST_STORIES, QUEST_TEXT } from '../../data/questText.js';
import { SETTLEMENTS } from '../../data/settlements.js';
import { QuestText } from '../../quests/QuestText.js';
import { QuestSystem } from '../../systems/QuestSystem.js';
import { StoryProgress } from '../../systems/StoryProgress.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { UiSounds } from '../UiSounds.js';
import { CharacterTab } from './CharacterTab.js';

export class QuestsTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.asked = null;
  }

  onOpen() {
    this.asked = null;
  }

  top(rect) {
    const { text } = this.settings;
    return rect.y + text.title + text.heading + 4;
  }

  cardRect(rect, index) {
    const { height, gap } = QUEST_PAGE.card;
    return { x: rect.x, y: this.top(rect) + index * (height + gap), width: rect.width, height };
  }

  buttons(rect, quest, index, log, simple) {
    const { width, height, gap, fontSize } = QUEST_PAGE.button;
    const { padding } = QUEST_PAGE.card;
    const card = this.cardRect(rect, index);
    const x = card.x + card.width - padding - width;
    const y = card.y + card.height - padding - height;
    const tracked = log.tracked === quest.id;
    const { page } = QUEST_TEXT;
    return {
      track: this.button({ x: x - width - gap, y, width, height, fontSize, enabled: !tracked, label: QuestText.page(tracked ? page.tracked : page.track, simple), sound: 'uiTick' }),
      abandon: this.button({ x, y, width, height, fontSize, label: QuestText.page(this.asked === quest.id ? page.sure : page.abandon, simple), sound: 'uiBack' }),
    };
  }

  update(input, rect, { state }) {
    const { run, tutorialProgress } = state.game;
    for (const [index, quest] of run.quests.active.entries()) {
      const { track, abandon } = this.buttons(rect, quest, index, run.quests, tutorialProgress.simpleMode);
      if (track.enabled && track.isClicked(input)) run.quests.tracked = quest.id;
      else if (abandon.isClicked(input)) this.giveUp(quest, run.quests);
      else continue;
      return;
    }
    if (this.asked && input.wasPressed('Mouse0')) this.asked = null;
  }

  giveUp(quest, log) {
    if (this.asked !== quest.id) {
      this.asked = quest.id;
      return;
    }
    this.asked = null;
    log.abandon(quest.id);
    UiSounds.emit('pageTurn');
  }

  isHovering() {
    return false;
  }

  render(ctx, rect, { state, mouse }) {
    const { run, tutorialProgress } = state.game;
    const { simpleMode } = tutorialProgress;
    const { quests } = run;
    const { page } = QUEST_TEXT;
    const open = run.difficulty >= QUEST_RULES.difficulty;
    this.heading(ctx, rect, this.label, open ? QuestText.page(page.subtitle, simpleMode, { count: quests.active.length }) : null);
    if (!open) {
      this.note(ctx, rect, QuestText.page(page.locked, simpleMode));
      return;
    }
    if (quests.active.length === 0) this.note(ctx, rect, QuestText.page(page.empty, simpleMode));
    quests.active.forEach((quest, index) => this.renderQuest(ctx, rect, quest, index, run, mouse, simpleMode));
    const pointer = StoryProgress.pointer(run);
    if (pointer) this.renderPointer(ctx, rect, quests, pointer, simpleMode);
    else this.renderNextStory(ctx, rect, quests, simpleMode);
    this.renderTrust(ctx, rect, quests, simpleMode);
  }

  renderNextStory(ctx, rect, quests, simple) {
    const id = quests.nextStory;
    if (!id || quests.isFull) return;
    const { text } = this.settings;
    const y = this.cardRect(rect, Math.max(1, quests.active.length)).y + 22;
    this.text(ctx, QuestText.format(QUEST_TEXT.page.next, { id, stage: 0, count: 0, fallen: [] }, simple), rect.x, y, { size: text.small, bold: true, color: text.accent });
  }

  renderPointer(ctx, rect, quests, pointer, simple) {
    if (quests.isFull) return;
    const { text } = this.settings;
    this.text(ctx, TutorialText.pick(pointer, simple, TutorialText.values()), rect.x, this.cardRect(rect, Math.max(1, quests.active.length)).y + 22, { size: text.small, bold: true, color: text.accent });
  }

  note(ctx, rect, value) {
    const { text } = this.settings;
    this.wrap(ctx, value, rect.width).forEach((line, index) => this.text(ctx, line, rect.x, this.top(rect) + 20 + index * (text.body + 7), { color: text.muted }));
  }

  renderQuest(ctx, rect, quest, index, run, mouse, simple) {
    const { text } = this.settings;
    const { padding, title, small, lineHeight, trackedWidth } = QUEST_PAGE.card;
    const card = this.cardRect(rect, index);
    const left = card.x + padding;
    const inner = card.width - padding * 2;
    this.card(ctx, card.x, card.y, card.width, card.height);
    if (run.quests.tracked === quest.id) {
      ctx.strokeStyle = text.accent;
      ctx.lineWidth = trackedWidth;
      ctx.beginPath();
      ctx.roundRect(card.x, card.y, card.width, card.height, this.settings.card.cornerRadius);
      ctx.stroke();
    }
    this.text(ctx, QuestText.format(QUEST_STORIES[quest.id].name, quest, simple), left, card.y + padding + title * 0.8, { size: title, bold: true });
    this.text(ctx, QuestText.format(QUEST_TEXT.page.from, quest, simple), left + inner, card.y + padding + title * 0.8, { size: small, color: text.muted, align: 'right' });
    this.wrap(ctx, QuestText.goal(quest, simple), inner, small).forEach((line, row) => this.text(ctx, line, left, card.y + padding + title + 18 + row * lineHeight, { size: small, color: quest.done ? text.good : text.color }));
    this.wrap(ctx, QuestText.reward(quest, QuestSystem.expFor(quest, run), simple), inner - QUEST_PAGE.button.width * 2 - QUEST_PAGE.button.gap * 2, small)
      .reverse()
      .forEach((line, row) => this.text(ctx, line, left, card.y + card.height - padding - 2 - row * lineHeight, { size: small, bold: true, color: text.accent }));
    Object.values(this.buttons(rect, quest, index, run.quests, simple)).forEach((button) => button.render(ctx, mouse));
  }

  renderTrust(ctx, rect, quests, simple) {
    const { text, level } = this.settings;
    const { height, row, title, bar } = QUEST_PAGE.trust;
    const y = rect.y + rect.height - height;
    this.text(ctx, QuestText.page(QUEST_TEXT.page.trust, simple), rect.x, y + title * 0.8, { size: title, bold: true });
    this.text(ctx, QuestText.page(QUEST_TEXT.page.trustNote, simple, { count: quests.completed }), rect.x + rect.width, y + title * 0.8, { size: text.small, color: text.muted, align: 'right' });
    Object.entries(SETTLEMENTS).forEach(([place, { name }], index) => {
      const rank = quests.rank(place);
      const next = TRUST.ranks[rank + 1];
      const from = TRUST.ranks[rank].at;
      const share = next ? (quests.trust[place] - from) / (next.at - from) : 1;
      const base = y + title + 20 + index * row;
      this.text(ctx, name, rect.x, base, { bold: true });
      ctx.fillStyle = level.barBack;
      ctx.beginPath();
      ctx.roundRect(rect.x + bar.left, base - bar.height, bar.width, bar.height, bar.height / 2);
      ctx.fill();
      if (share > 0) {
        ctx.fillStyle = level.barColor;
        ctx.beginPath();
        ctx.roundRect(rect.x + bar.left, base - bar.height, Math.max(bar.height, bar.width * share), bar.height, bar.height / 2);
        ctx.fill();
      }
      this.text(ctx, QuestText.trustName(rank, simple), rect.x + rect.width, base, { size: text.small, align: 'right' });
    });
  }
}
