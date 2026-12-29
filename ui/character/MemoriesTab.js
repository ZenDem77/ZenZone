import { MEMORY_PAGE } from '../../data/memories.js';
import { FRIENDS } from '../../data/song.js';
import { MEMORIES_TEXT, PAGE_NOTES } from '../../data/storyText.js';
import { ParchmentRenderer } from '../../guide/ParchmentRenderer.js';
import { FriendRenderer } from '../../render/FriendRenderer.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { PageNote } from '../PageNote.js';
import { UiSounds } from '../UiSounds.js';
import { JOURNAL_ASIDE } from '../../data/journalAside.js';
import { AsidePage } from './AsidePage.js';
import { CharacterTab } from './CharacterTab.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

const IDS = Object.keys(MEMORIES_TEXT.names);

export class MemoriesTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.parchment = new ParchmentRenderer(MEMORY_PAGE.seed);
    this.onOpen();
  }

  onOpen() {
    this.hoveredId = null;
    this.shownId = null;
    this.reading = false;
    this.request = null;
  }

  static seen(id, { quests, story }) {
    if (id === 'list') return quests.finished.includes('pages');
    if (id === 'door') return story.door;
    return id === 'ending' ? story.ended : story.fires.includes(id);
  }

  static known(run) {
    return IDS.filter((id) => MemoriesTab.seen(id, run));
  }

  static any(run) {
    return MemoriesTab.known(run).length > 0;
  }

  takeRequest() {
    const { request } = this;
    this.request = null;
    return request;
  }

  rowRect(rect, index) {
    const { text } = this.settings;
    const { row, gap } = MEMORY_PAGE;
    return { x: rect.x, y: rect.y + text.title + text.heading + MEMORY_PAGE.top + index * (row + gap), width: rect.width, height: row };
  }

  rowAt({ x, y }, rect) {
    return IDS.find((_, index) => {
      const row = this.rowRect(rect, index);
      return x >= row.x && x <= row.x + row.width && y >= row.y && y <= row.y + row.height;
    }) ?? null;
  }

  update(input, rect, { state, readOnly = false }) {
    if (this.reading) {
      if (input.wasPressed('Mouse0')) {
        this.reading = false;
        UiSounds.emit('pageTurn');
      }
      return;
    }
    const id = this.rowAt(input.mouse, rect);
    this.hoveredId = id && MemoriesTab.seen(id, state.game.run) ? id : null;
    this.shownId = this.hoveredId ?? this.shownId;
    if (!this.hoveredId || !input.wasPressed('Mouse0')) return;
    if (id === 'list') {
      this.reading = true;
      UiSounds.emit('pageTurn');
    } else if (readOnly || state.canReplay) {
      this.request = id;
      UiSounds.emit('uiConfirm');
    } else {
      UiSounds.emit('uiFail');
    }
  }

  isHovering() {
    return this.hoveredId !== null || this.reading;
  }

  render(ctx, rect, { state, readOnly = false }) {
    const { run, tutorialProgress } = state.game;
    const pick = (entry, values = {}) => TutorialText.pick(entry, tutorialProgress.simpleMode, values);
    const count = IDS.filter((id) => MemoriesTab.seen(id, run)).length;
    this.heading(ctx, rect, this.label, pick(MEMORIES_TEXT.subtitle, { count, max: IDS.length }));
    if (this.reading) {
      this.renderList(ctx, rect, tutorialProgress.simpleMode);
      return;
    }
    IDS.forEach((id, index) => TouchTargets.add(this.rowRect(rect, index)));
    IDS.forEach((id, index) => this.renderRow(ctx, this.rowRect(rect, index), id, MemoriesTab.seen(id, run), pick));
    if (count === 0) return;
    const { text } = this.settings;
    const hint = readOnly || state.canReplay ? MEMORIES_TEXT.hint : MEMORIES_TEXT.busy;
    this.text(ctx, pick(hint), rect.x + rect.width / 2, rect.y + rect.height - 2, { size: text.small, color: text.muted, align: 'center' });
  }

  get hasAside() {
    return true;
  }

  renderAside(ctx, rect, { state }) {
    const { run, tutorialProgress } = state.game;
    const id = this.shownId ?? MemoriesTab.known(run).at(-1);
    const center = AsidePage.center(rect);
    AsidePage.glow(ctx, center);
    if (id) {
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.scale(JOURNAL_ASIDE.memory.scale, JOURNAL_ASIDE.memory.scale);
      MemoriesTab.icon(ctx, id, 0, 0);
      ctx.restore();
    }
    AsidePage.caption(ctx, rect, { title: TutorialText.pick(id ? MEMORIES_TEXT.names[id] : MEMORIES_TEXT.unseen, tutorialProgress.simpleMode) });
  }

  renderRow(ctx, row, id, seen, pick) {
    const { text } = this.settings;
    const { icon, left, name, blank, wash } = MEMORY_PAGE;
    ctx.save();
    if (!seen) ctx.globalAlpha *= blank;
    this.card(ctx, row.x, row.y, row.width, row.height);
    if (seen && this.hoveredId === id) {
      ctx.save();
      ctx.globalAlpha *= wash;
      ctx.fillStyle = text.accent;
      ctx.beginPath();
      ctx.roundRect(row.x, row.y, row.width, row.height, 8);
      ctx.fill();
      ctx.restore();
    }
    const middle = row.y + row.height / 2;
    if (seen) MemoriesTab.icon(ctx, id, row.x + icon, middle);
    this.text(ctx, pick(seen ? MEMORIES_TEXT.names[id] : MEMORIES_TEXT.unseen), row.x + (seen ? left : icon), middle + 1, { size: seen ? name : text.small, bold: seen, color: seen ? text.color : text.muted, baseline: 'middle' });
    ctx.restore();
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
    } else if (id === 'list') {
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

  renderList(ctx, rect, simple) {
    const { text } = this.settings;
    const { noteWidth, noteGap, top } = MEMORY_PAGE;
    let y = rect.y + text.title + text.heading + top;
    PAGE_NOTES.forEach((note, index) => {
      const x = rect.x + (index % 2 ? rect.width - noteWidth : 0);
      PageNote.draw(ctx, this.parchment, note, x, y, noteWidth, simple);
      y += PageNote.height(ctx, note, noteWidth, simple) + noteGap;
    });
  }
}
