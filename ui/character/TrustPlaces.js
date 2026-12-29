import { JOURNAL_TEXT } from '../../data/journalText.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { TRUST } from '../../data/quests.js';
import { QUEST_TEXT } from '../../data/questText.js';
import { RESIDENTS } from '../../data/residents.js';
import { SETTLEMENT_STYLES, SETTLEMENT_TEXT, SETTLEMENTS } from '../../data/settlements.js';
import { QuestText } from '../../quests/QuestText.js';
import { ResidentRenderer } from '../../render/ResidentRenderer.js';
import { JournalPart } from './JournalPart.js';
import { JournalStage } from './JournalStage.js';
import { RowList } from './RowList.js';

export class TrustPlaces extends JournalPart {
  constructor(page) {
    super(page);
    this.rows = new RowList(this.look.list);
    this.chosen = TrustPlaces.places[0].id;
  }

  static get places() {
    return Object.keys(SETTLEMENTS).map((id) => ({ id }));
  }

  static facts(place, { quests }, simple) {
    const rank = quests.rank(place);
    const next = TRUST.ranks[rank + 1];
    const { at, bonus } = TRUST.ranks[rank];
    const points = quests.trust[place];
    const { more, most, bonus: earned } = JOURNAL_TEXT.quests;
    return {
      name: SETTLEMENTS[place].name,
      trust: QuestText.trustName(rank, simple),
      share: next ? (points - at) / (next.at - at) : 1,
      note: next ? QuestText.page(more, simple, { progress: points, need: next.at, trust: QuestText.trustName(rank + 1, simple) }) : QuestText.page(most, simple),
      bonus: bonus > 0 ? QuestText.page(earned, simple, { bonusPct: Math.round(bonus * 100) }) : '',
    };
  }

  get id() {
    return 'trust';
  }

  get name() {
    return JOURNAL_TEXT.parts.trust;
  }

  get look() {
    return JOURNAL_VIEW.quests.trust;
  }

  stageKey() {
    return this.chosen;
  }

  update(input, rect) {
    this.chosen = this.rows.update(input, rect, TrustPlaces.places) ?? this.chosen;
  }

  isHovering() {
    return this.rows.hovered !== null;
  }

  render(ctx, rect, { state }) {
    const { run, tutorialProgress: { simpleMode } } = state.game;
    const { page } = this;
    const { words } = page;
    this.rows.render(rect, TrustPlaces.places, ({ id }, row) => {
      page.row(ctx, row, { chosen: id === this.chosen, hovered: id === this.rows.hovered });
      this.renderPlace(ctx, row, TrustPlaces.facts(id, run, simpleMode));
    });
    page.text(ctx, QuestText.page(QUEST_TEXT.page.trustNote, simpleMode, { count: run.quests.completed }), rect.x + rect.width / 2, rect.y + this.look.total, { size: words.small, color: words.muted, align: 'center' });
  }

  renderPlace(ctx, row, { name, trust, share, note, bonus }) {
    const { padding, nameY, name: size, bar, noteY } = this.look;
    const { page } = this;
    const { words } = page;
    const [left, right] = [row.x + padding, row.x + row.width - padding];
    page.text(ctx, name, left, row.y + nameY, { size, bold: true });
    page.text(ctx, trust, right, row.y + nameY, { bold: true, color: words.accent, align: 'right' });
    page.bar(ctx, { x: left, y: row.y + bar.y, width: right - left, height: bar.height }, share);
    page.text(ctx, note, left, row.y + noteY, { size: words.small, color: words.muted });
    if (bonus) page.text(ctx, bonus, right, row.y + noteY, { size: words.small, color: words.good, bold: true, align: 'right' });
  }

  renderStage(ctx, place, { state }, time) {
    const { count, radius, apart, drop, lift, sway } = this.look.people;
    const { y } = JournalStage.look;
    const people = RESIDENTS.filter(({ home }) => home === this.chosen).slice(0, count);
    JournalStage.ground(ctx, place.x);
    [1, 2, 0].map((index) => ({ index, person: people[index] })).filter(({ person }) => person).forEach(({ index, person }) => {
      const side = [0, -1, 1][index];
      ctx.save();
      ctx.translate(place.x + side * apart, y + (index === 0 ? drop : -lift) + JournalStage.sway(time + index, sway));
      ResidentRenderer.figure(ctx, { ...person, tool: 'none' }, radius * (person.size ?? 1), { face: 'happy', time: time + index, speaking: false, gaze: { x: -side * 2, y: 0 }, side: 1 });
      ctx.restore();
    });
    const { name, style } = SETTLEMENTS[this.chosen];
    JournalStage.caption(ctx, place, { title: name, note: this.page.pick(SETTLEMENT_TEXT[SETTLEMENT_STYLES[style].kind], state) });
  }
}
