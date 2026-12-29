import { QUEST_PAGE, QUEST_RULES, QUESTS, TRUST } from '../../data/quests.js';
import { STORY_PAGE } from '../../data/storyQuest.js';
import { QUEST_STORIES, QUEST_TEXT } from '../../data/questText.js';
import { SETTLEMENTS } from '../../data/settlements.js';
import { QuestText } from '../../quests/QuestText.js';
import { QuestSystem } from '../../systems/QuestSystem.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { JOURNAL_ASIDE } from '../../data/journalAside.js';
import { StoryText } from '../../quests/StoryText.js';
import { StoryFlower } from '../../render/StoryFlower.js';
import { StoryProgress } from '../../systems/StoryProgress.js';
import { AsidePage } from './AsidePage.js';
import { CharacterTab } from './CharacterTab.js';
import { StorySection } from './StorySection.js';

export class QuestsTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.asked = null;
    this.time = 0;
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
    return { x: rect.x, y: this.top(rect) + STORY_PAGE.height + 8 + index * (height + gap), width: rect.width, height };
  }

  static isStory({ id }) {
    return Boolean(QUESTS[id].story);
  }

  static row(quest, log) {
    return log.active.filter((entry) => !QuestsTab.isStory(entry)).indexOf(quest);
  }

  buttons(rect, quest, log, simple) {
    const story = QuestsTab.isStory(quest);
    const { width, height, gap, fontSize } = story ? STORY_PAGE.button : QUEST_PAGE.button;
    const { padding } = QUEST_PAGE.card;
    const card = story ? StorySection.rect(rect.x, this.top(rect), rect.width) : this.cardRect(rect, QuestsTab.row(quest, log));
    const x = card.x + card.width - padding - width;
    const y = story ? card.y + STORY_PAGE.button.top : card.y + card.height - padding + 2 - height;
    const tracked = log.tracked === quest.id;
    const { page } = QUEST_TEXT;
    const buttons = {
      track: this.button({ x: x - width - gap, y, width, height, fontSize, enabled: !tracked, label: QuestText.page(tracked ? page.tracked : page.track, simple), sound: 'uiTick' }),
      abandon: this.button({ x, y, width, height, fontSize, label: QuestText.page(this.asked === quest.id ? page.sure : page.abandon, simple), sound: 'uiBack' }),
    };
    if (story) Object.values(buttons).forEach((button) => { button.style = STORY_PAGE.button.style; });
    return buttons;
  }

  update(input, rect, { state }, realDt = 0) {
    this.time += realDt;
    const { run, tutorialProgress } = state.game;
    for (const quest of run.quests.active) {
      const { track, abandon } = this.buttons(rect, quest, run.quests, tutorialProgress.simpleMode);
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

  get hasAside() {
    return true;
  }

  renderAside(ctx, rect, { state }) {
    const { run, tutorialProgress } = state.game;
    const { simpleMode } = tutorialProgress;
    const { radius, glow, turn } = JOURNAL_ASIDE.flower;
    const step = StoryProgress.step(run);
    const over = step.id === 'told';
    const { x, y } = AsidePage.center(rect);
    StoryFlower.render(ctx, x, y, radius, { petals: StoryProgress.petals(run), lighting: step.quest || over ? StoryFlower.PULSE : null, ready: over || Boolean(step.quest?.done), glow, time: this.time, turn: Math.sin(this.time * 0.5) * turn });
    AsidePage.caption(ctx, rect, { title: StoryText.title(step, simpleMode), note: StoryText.label(step, simpleMode), lines: [StoryText.line(step, simpleMode)] });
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
    StorySection.render(ctx, StorySection.rect(rect.x, this.top(rect), rect.width), run, { simple: simpleMode, font: this.font });
    const others = quests.active.filter((quest) => !QuestsTab.isStory(quest));
    if (others.length === 0) this.note(ctx, rect, QuestText.page(page.empty, simpleMode), this.cardRect(rect, 0).y + 20);
    others.forEach((quest, index) => this.renderQuest(ctx, rect, quest, index, run, mouse, simpleMode));
    quests.active.flatMap((quest) => Object.values(this.buttons(rect, quest, quests, simpleMode))).forEach((button) => button.render(ctx, mouse));
    this.renderTrust(ctx, rect, quests, simpleMode);
  }

  note(ctx, rect, value, y = this.top(rect) + 20) {
    const { text } = this.settings;
    this.wrap(ctx, value, rect.width).forEach((line, index) => this.text(ctx, line, rect.x, y + index * (text.body + 7), { color: text.muted }));
  }

  renderQuest(ctx, rect, quest, index, run, mouse, simple) {
    const { text } = this.settings;
    const { padding, title, goal, small, lineHeight, trackedWidth } = QUEST_PAGE.card;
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
    ctx.textAlign = 'left';
    ctx.fillStyle = quest.done ? text.good : text.color;
    TextFit.fillLine(ctx, QuestText.goal(quest, simple), left, card.y + goal, inner, small, { family: this.font });
    this.wrap(ctx, QuestText.reward(quest, QuestSystem.expFor(quest, run), simple), inner - QUEST_PAGE.button.width * 2 - QUEST_PAGE.button.gap * 2, small)
      .reverse()
      .forEach((line, row) => this.text(ctx, line, left, card.y + card.height - padding - 2 - row * lineHeight, { size: small, bold: true, color: text.accent }));
  }

  renderTrust(ctx, rect, quests, simple) {
    const { text, level } = this.settings;
    const { height, title, row, gap, bar } = QUEST_PAGE.trust;
    const y = rect.y + rect.height - height;
    const places = Object.entries(SETTLEMENTS);
    const width = (rect.width - gap * (places.length - 1)) / places.length;
    this.text(ctx, QuestText.page(QUEST_TEXT.page.trust, simple), rect.x, y + title * 0.8, { size: title, bold: true });
    this.text(ctx, QuestText.page(QUEST_TEXT.page.trustNote, simple, { count: quests.completed }), rect.x + rect.width, y + title * 0.8, { size: text.small, color: text.muted, align: 'right' });
    places.forEach(([place, { name }], index) => {
      const rank = quests.rank(place);
      const next = TRUST.ranks[rank + 1];
      const from = TRUST.ranks[rank].at;
      const share = next ? (quests.trust[place] - from) / (next.at - from) : 1;
      const x = rect.x + index * (width + gap);
      this.text(ctx, name, x, y + row, { size: text.small, bold: true });
      this.text(ctx, QuestText.trustName(rank, simple), x + width, y + row, { size: text.small, color: text.muted, align: 'right' });
      this.trustBar(ctx, x, y + bar.top, width, bar.height, level.barBack);
      if (share > 0) this.trustBar(ctx, x, y + bar.top, Math.max(bar.height, width * share), bar.height, level.barColor);
    });
  }

  trustBar(ctx, x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.fill();
  }
}
