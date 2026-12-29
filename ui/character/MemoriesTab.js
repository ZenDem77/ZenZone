import { JOURNAL_VIEW } from '../../data/journalView.js';
import { MEMORY_PAGE } from '../../data/memories.js';
import { FRIENDS } from '../../data/song.js';
import { MEMORIES_TEXT, PAGE_NOTES } from '../../data/storyText.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { ParchmentRenderer } from '../../guide/ParchmentRenderer.js';
import { FriendRenderer } from '../../render/FriendRenderer.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { PageNote } from '../PageNote.js';
import { UiSounds } from '../UiSounds.js';
import { JournalStage } from './JournalStage.js';
import { PanelTab } from './PanelTab.js';
import { RowList } from './RowList.js';

const IDS = Object.keys(MEMORIES_TEXT.names);
const LIST = 'list';

export class MemoriesTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.parchment = new ParchmentRenderer(MEMORY_PAGE.seed);
    this.rows = new RowList(this.page.list);
    this.chosen = null;
    this.reading = false;
    this.request = null;
  }

  static get ids() {
    return IDS;
  }

  static seen(id, { quests, story }) {
    if (id === LIST) return quests.finished.includes('pages');
    if (id === 'door') return story.door;
    return id === 'ending' ? story.ended : story.fires.includes(id);
  }

  static known(run) {
    return IDS.filter((id) => MemoriesTab.seen(id, run));
  }

  static any(run) {
    return MemoriesTab.known(run).length > 0;
  }

  static entries(run) {
    return IDS.map((id) => (MemoriesTab.seen(id, run) ? { id } : {}));
  }

  get page() {
    return JOURNAL_VIEW.memories;
  }

  onOpen({ state }) {
    this.rows.clear();
    this.chosen = MemoriesTab.known(state.game.run).at(-1) ?? null;
    this.reading = false;
    this.request = null;
  }

  takeRequest() {
    const { request } = this;
    this.request = null;
    return request;
  }

  stageKey() {
    return this.chosen;
  }

  update(input, rect, { state }) {
    if (this.reading) {
      if (input.wasPressed('Mouse0') && TouchTargets.holding(rect, input.mouse)) this.putAway();
      return;
    }
    this.chooseRow(this.rows.update(input, rect, MemoriesTab.entries(state.game.run)));
  }

  chooseRow(id) {
    this.chosen = id ?? this.chosen;
  }

  putAway() {
    this.reading = false;
    UiSounds.emit('pageTurn');
  }

  open(id) {
    this.reading = id === LIST;
    this.request = this.reading ? null : id;
    this.rows.clear();
    UiSounds.emit(this.reading ? 'pageTurn' : 'uiConfirm');
  }

  isHovering() {
    return this.rows.hovered !== null || this.reading;
  }

  action({ state }) {
    if (!this.chosen) return null;
    const say = (entry, look = {}) => ({ label: this.pick(entry, state), ...look });
    if (this.reading) return say(MEMORIES_TEXT.close, { quiet: true });
    if (this.chosen === LIST) return say(MEMORIES_TEXT.read);
    return state.canReplay ? say(MEMORIES_TEXT.play) : say(MEMORIES_TEXT.busy, { enabled: false });
  }

  act() {
    if (this.reading) this.putAway();
    else this.open(this.chosen);
  }

  render(ctx, rect, { state }) {
    const { run, tutorialProgress } = state.game;
    this.heading(ctx, rect, this.label, this.pick(MEMORIES_TEXT.subtitle, state, { count: MemoriesTab.known(run).length, max: IDS.length }));
    if (this.reading) {
      this.renderNotes(ctx, rect, tutorialProgress.simpleMode);
      return;
    }
    this.rows.render(rect, MemoriesTab.entries(run), ({ id }, row) => this.renderRow(ctx, row, id, state));
  }

  renderRow(ctx, row, id, state) {
    const { icon, left, name, blank } = this.page;
    const { words } = this;
    const middle = row.y + row.height / 2;
    ctx.save();
    if (!id) ctx.globalAlpha *= blank;
    this.row(ctx, row, { chosen: Boolean(id) && id === this.chosen, hovered: Boolean(id) && id === this.rows.hovered });
    if (id) MemoriesTab.icon(ctx, id, row.x + icon, middle);
    this.text(ctx, this.pick(id ? MEMORIES_TEXT.names[id] : MEMORIES_TEXT.unseen, state), row.x + left, middle + 1, { size: id ? name : words.small, bold: Boolean(id), color: id ? words.color : words.muted, baseline: 'middle' });
    ctx.restore();
  }

  renderNotes(ctx, rect, simple) {
    const { note } = this.page;
    TouchTargets.add(rect);
    PAGE_NOTES.reduce((y, entry, index) => {
      PageNote.draw(ctx, this.parchment, entry, rect.x + (index % 2 ? rect.width - note.width : 0), y, note.width, simple, note);
      return y + PageNote.height(ctx, entry, note.width, simple, note) + note.gap;
    }, rect.y + this.page.list.top);
  }

  renderStage(ctx, place, { state }, time) {
    const { scale, glow, opacity, sway } = this.page.stage;
    const { y } = JournalStage.look;
    const { chosen } = this;
    JournalStage.ground(ctx, place.x);
    if (chosen) {
      GlowDisc.render(ctx, place.x, y, glow, FRIENDS.includes(chosen) ? FriendRenderer.light(chosen) : MEMORY_PAGE.colors.light, opacity);
      ctx.save();
      ctx.translate(place.x, y + JournalStage.sway(time, sway));
      ctx.scale(scale, scale);
      MemoriesTab.icon(ctx, chosen, 0, 0);
      ctx.restore();
    }
    JournalStage.caption(ctx, place, { title: this.pick(chosen ? MEMORIES_TEXT.names[chosen] : MEMORIES_TEXT.unseen, state) });
  }

  static icon(ctx, id, x, y) {
    const { ink, paper, light } = MEMORY_PAGE.colors;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = ink;
    ctx.fillStyle = paper;
    ctx.lineWidth = 2;
    if (FRIENDS.includes(id)) {
      ctx.fillStyle = FriendRenderer.light(id);
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(13, 0, 7, 9);
      ctx.quadraticCurveTo(0, 15, -7, 9);
      ctx.quadraticCurveTo(-13, 0, 0, -15);
      ctx.fill();
      ctx.stroke();
    } else if (id === LIST) {
      ctx.beginPath();
      ctx.rect(-10, -14, 20, 28);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      [-7, -1, 5].forEach((line) => { ctx.moveTo(-6, line); ctx.lineTo(6, line); });
      ctx.stroke();
    } else if (id === 'door') {
      ctx.fillStyle = ink;
      ctx.fillRect(-12, -15, 24, 30);
      ctx.fillStyle = light;
      ctx.fillRect(1, -11, 6, 26);
    } else {
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(-3, 5, 4, 0, Math.PI * 2);
      ctx.arc(5, 1, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
