import { JOURNAL_TEXT } from '../../data/journalText.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { QUEST_RULES, QUESTS } from '../../data/quests.js';
import { QUEST_STORIES, QUEST_TEXT } from '../../data/questText.js';
import { RESIDENTS } from '../../data/residents.js';
import { SETTLEMENTS } from '../../data/settlements.js';
import { STORY_PAGE } from '../../data/storyQuest.js';
import { QuestText } from '../../quests/QuestText.js';
import { StoryText } from '../../quests/StoryText.js';
import { ResidentRenderer } from '../../render/ResidentRenderer.js';
import { StoryFlower } from '../../render/StoryFlower.js';
import { QuestSystem } from '../../systems/QuestSystem.js';
import { StoryProgress } from '../../systems/StoryProgress.js';
import { UiSounds } from '../UiSounds.js';
import { JournalPart } from './JournalPart.js';
import { JournalStage } from './JournalStage.js';
import { NightPlate } from './NightPlate.js';
import { RowList } from './RowList.js';
import { StoryStage } from './StoryStage.js';

export class QuestList extends JournalPart {
  constructor(page) {
    super(page);
    this.rows = new RowList(this.look.list);
    this.chosen = null;
    this.asked = false;
  }

  get id() {
    return 'list';
  }

  get name() {
    return JOURNAL_TEXT.parts.list;
  }

  get look() {
    return JOURNAL_VIEW.quests;
  }

  static isStory({ id }) {
    return Boolean(QUESTS[id].story);
  }

  static giver({ id }) {
    return RESIDENTS.find((resident) => resident.id === QUESTS[id].giver);
  }

  static entries(run) {
    const { active } = run.quests;
    const step = StoryProgress.step(run);
    const others = active.filter((quest) => !QuestList.isStory(quest)).map((quest) => ({ id: quest.id, quest }));
    const free = Array.from({ length: QUEST_RULES.maxActive - active.length }, () => ({}));
    return [{ id: step.id, step, quest: step.quest ?? null }, ...others, ...free];
  }

  onOpen({ state }) {
    this.rows.clear();
    this.choose(state.game.run.quests.tracked);
  }

  choose(id) {
    this.chosen = id;
    this.asked = false;
  }

  shown(run) {
    const entries = QuestList.entries(run);
    return entries.find(({ id }) => id !== undefined && id === this.chosen) ?? entries[0];
  }

  stageKey({ state }) {
    return this.shown(state.game.run).id;
  }

  update(input, rect, { state }) {
    const id = this.rows.update(input, rect, QuestList.entries(state.game.run));
    if (id) this.choose(id);
    else if (input.wasPressed('Mouse0')) this.asked = false;
  }

  isHovering() {
    return this.rows.hovered !== null;
  }

  action({ state }) {
    const { quests } = state.game.run;
    const { quest } = this.shown(state.game.run);
    if (!quest) return null;
    const tracked = quests.tracked === quest.id;
    return { label: this.page.pick(tracked ? QUEST_TEXT.page.tracked : QUEST_TEXT.page.track, state), enabled: !tracked };
  }

  act({ state }) {
    const { run } = state.game;
    run.quests.tracked = this.shown(run).quest.id;
    UiSounds.emit('uiConfirm');
  }

  drop({ state }) {
    if (!this.shown(state.game.run).quest) return null;
    return { label: this.page.pick(this.asked ? QUEST_TEXT.page.sure : QUEST_TEXT.page.abandon, state) };
  }

  dropNow({ state }) {
    const { run } = state.game;
    if (!this.asked) {
      this.asked = true;
      UiSounds.emit('uiWarn');
      return;
    }
    run.quests.abandon(this.shown(run).quest.id);
    this.choose(run.quests.tracked);
    UiSounds.emit('pageTurn');
  }

  render(ctx, rect, { state }) {
    const { run, tutorialProgress: { simpleMode: simple } } = state.game;
    const shown = this.shown(run);
    this.rows.render(rect, QuestList.entries(run), (entry, row) => {
      const mood = { chosen: entry.id === shown.id, hovered: entry.id !== undefined && entry.id === this.rows.hovered };
      if (entry.step) this.renderStory(ctx, row, entry, mood, run, simple);
      else if (entry.quest) this.renderQuest(ctx, row, entry, mood, run, simple);
      else this.renderFree(ctx, row, simple);
    });
    this.renderDetail(ctx, rect, shown, run, simple);
  }

  write(ctx, row, { name, note, ink, faint }) {
    const { textX, nameY, name: size, noteY } = this.look.row;
    const { page } = this;
    page.text(ctx, name, row.x + textX, row.y + nameY, { size, bold: true, color: ink });
    page.text(ctx, note, row.x + textX, row.y + noteY, { size: page.words.small, color: faint });
  }

  mark(ctx, row, quest, run, simple, { good, accent }) {
    const { right, nameY, mark } = this.look.row;
    const { page } = this;
    const { small } = page.words;
    const x = row.x + row.width - right;
    const tracked = run.quests.tracked === quest?.id;
    if (quest && tracked) page.tick(ctx, x - mark.size, row.y + nameY - mark.size * 0.7, mark.size, accent, 3.2);
    if (quest?.done) page.text(ctx, QuestText.page(JOURNAL_TEXT.quests.done, simple), x - (tracked ? mark.size * 2 + mark.gap : 0), row.y + nameY, { size: small, bold: true, color: good, align: 'right' });
  }

  renderStory(ctx, row, { step }, mood, run, simple) {
    const { icon, flower } = this.look.row;
    const { color, muted, done, reward } = STORY_PAGE.text;
    NightPlate.render(ctx, row, mood);
    StoryFlower.render(ctx, row.x + icon, row.y + row.height / 2, flower, { petals: StoryProgress.petals(run), ready: step.id === 'told' || Boolean(step.quest?.done) });
    this.write(ctx, row, { name: StoryText.title(step, simple), note: StoryText.label(step, simple), ink: color, faint: muted });
    this.mark(ctx, row, step.quest, run, simple, { good: done, accent: reward });
  }

  renderQuest(ctx, row, { quest }, mood, run, simple) {
    const { icon, head } = this.look.row;
    const { color, muted, good, accent } = this.page.words;
    this.page.row(ctx, row, mood);
    ctx.save();
    ctx.translate(row.x + icon, row.y + row.height / 2 + 2);
    ResidentRenderer.figure(ctx, { ...QuestList.giver(quest), tool: 'none' }, head, { face: 'talk', time: 0, speaking: false, gaze: { x: 2, y: 0 }, side: 1 });
    ctx.restore();
    this.write(ctx, row, { name: QuestText.format(QUEST_STORIES[quest.id].name, quest, simple), note: QuestText.format(QUEST_TEXT.page.from, quest, simple), ink: color, faint: muted });
    this.mark(ctx, row, quest, run, simple, { good, accent });
  }

  renderFree(ctx, row, simple) {
    const { page } = this;
    ctx.save();
    ctx.globalAlpha *= this.look.row.free;
    page.plate(ctx, row);
    page.text(ctx, QuestText.page(JOURNAL_TEXT.quests.free, simple), row.x + row.width / 2, row.y + row.height / 2 + 1, { size: page.words.small, color: page.words.muted, align: 'center', baseline: 'middle' });
    ctx.restore();
  }

  renderDetail(ctx, rect, { step, quest }, run, simple) {
    const { y, padding, textY, line, gap } = this.look.detail;
    const { page } = this;
    const { words } = page;
    const [x, top, width] = [rect.x + padding, rect.y + y, rect.width - padding * 2];
    page.plate(ctx, { x: rect.x, y: top, width: rect.width, height: rect.height - y });
    const next = page.paragraph(ctx, step ? StoryText.goal(step, simple) : QuestText.goal(quest, simple), x, top + textY, width, line, { color: quest?.done ? words.good : words.color });
    if (quest) page.paragraph(ctx, QuestText.reward(quest, QuestSystem.expFor(quest, run), simple), x, next + gap, width, line, { color: words.accent });
  }

  renderStage(ctx, place, { state }, time) {
    const { run, tutorialProgress: { simpleMode: simple } } = state.game;
    const { step, quest } = this.shown(run);
    if (step) {
      StoryStage.render(ctx, place, run, simple, time);
      return;
    }
    const { radius, sway } = this.look.giver;
    const giver = QuestList.giver(quest);
    JournalStage.ground(ctx, place.x);
    ctx.save();
    ctx.translate(place.x, JournalStage.look.y + JournalStage.sway(time, sway));
    ResidentRenderer.figure(ctx, giver, radius, { face: quest.done ? 'happy' : 'talk', time, speaking: false, gaze: { x: 2, y: 0 }, side: 1 });
    ctx.restore();
    JournalStage.caption(ctx, place, { title: giver.name, note: this.page.pick(giver.role, state), lines: [`${SETTLEMENTS[giver.home].name}: ${QuestText.trustName(run.quests.rank(giver.home), simple)}`] });
  }
}
