import { CONFIG } from '../../data/config.js';
import { KATANA_BOOK } from '../../data/katana/book.js';
import { SCROLL_PAGE } from '../../data/katana/scrollPage.js';
import { STAGE } from '../../data/katana/scrollScenes.js';
import { bookOf } from '../../data/scrollBooks.js';
import { ScrollPaper } from '../../scroll/ScrollPaper.js';
import { ScrollRecord } from '../../scroll/ScrollRecord.js';
import { ScrollStage } from '../../scroll/ScrollStage.js';
import { ScrollText } from '../../scroll/ScrollText.js';
import { LevelSystem } from '../../systems/LevelSystem.js';
import { SpilledBar } from '../SpilledBar.js';
import { TextFit } from '../TextFit.js';
import { TimingBar } from '../TimingBar.js';
import { UiSounds } from '../UiSounds.js';
import { CharacterTab } from './CharacterTab.js';
import { ComboPage } from './ComboPage.js';
import { ComboStrip } from './ComboStrip.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

const inside = ({ x, y, width, height }, point) => point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;

export class ScrollTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.paper = new ScrollPaper();
    this.book = KATANA_BOOK;
    this.chapterId = null;
    this.pageIndex = 0;
    this.stage = null;
    this.time = 0;
    this.shownAt = 0;
    this.hovered = null;
    this.request = null;
  }

  static hasNews(run) {
    return run.scroll.unread.length > 0;
  }

  get chapter() {
    return ScrollRecord.chapter(this.chapterId);
  }

  get page() {
    return this.chapter.pages[this.pageIndex];
  }

  get isList() {
    return this.book.combos !== undefined && this.chapterId === this.book.combos.id;
  }

  entries(scroll) {
    return this.book.combos ? [this.book.combos, ...scroll.chapters] : scroll.chapters;
  }

  read(player) {
    const book = bookOf(player.classDef.id);
    if (book === this.book) return;
    this.book = book;
    this.paper = new ScrollPaper(undefined, book);
    this.chapterId = null;
  }

  onOpen({ state, player }) {
    const { scroll } = state.game.run;
    this.read(player);
    const [fresh] = scroll.unread;
    const wanted = fresh ?? (this.isList || scroll.isOpen(this.chapterId) ? this.chapterId : scroll.chapters.at(-1)?.id);
    this.hovered = null;
    this.request = null;
    this.stage = null;
    if (wanted) this.show(wanted, wanted === this.chapterId && !fresh ? this.pageIndex : 0, player);
  }

  show(id, index, player) {
    this.chapterId = id;
    this.pageIndex = index;
    this.shownAt = this.time;
    this.stage = this.isList ? null : new ScrollStage(this.book.scenes[this.page.scene], player, STAGE);
  }

  noteRead({ game }) {
    if (game.run.scroll.markRead(this.chapterId)) game.saveScroll();
  }

  takePractice() {
    const { request } = this;
    this.request = null;
    return request;
  }

  sheet(rect) {
    const { inset } = SCROLL_PAGE.sheet;
    return { x: rect.x + inset, y: rect.y + inset, width: rect.width - inset * 2, height: rect.height - inset * 2 };
  }

  layout(rect, chapters) {
    const sheet = this.sheet(rect);
    const { margin, signs, stage, foot } = SCROLL_PAGE;
    const left = sheet.x + margin;
    const width = sheet.width - margin * 2;
    const row = (chapters.length - 1) * signs.gap;
    const bottom = sheet.y + sheet.height - foot.bottom - foot.height;
    return {
      sheet,
      left,
      width,
      center: sheet.x + sheet.width / 2,
      signs: chapters.map(({ id }, index) => ({ id, x: sheet.x + sheet.width / 2 - row / 2 + index * signs.gap, y: sheet.y + signs.top })),
      stage: { x: sheet.x + (sheet.width - STAGE.width) / 2, y: sheet.y + stage.top },
      back: { x: left, y: bottom, width: foot.arrow, height: foot.height },
      next: { x: left + foot.arrow + 74, y: bottom, width: foot.arrow, height: foot.height },
      practice: { x: left + width - foot.width, y: bottom, width: foot.width, height: foot.height },
      foot: bottom + foot.height / 2,
    };
  }

  practiceLock({ player, state }) {
    return LevelSystem.battleLock(player, state, state.game.clock);
  }

  hoverAt(mouse, layout, context) {
    const sign = layout.signs.find(({ x, y }) => Math.hypot(mouse.x - x, mouse.y - y) <= SCROLL_PAGE.signs.hit);
    if (sign) return sign.id === this.chapterId ? null : { kind: 'sign', id: sign.id };
    if (this.pageIndex > 0 && inside(layout.back, mouse)) return { kind: 'back' };
    if (this.pageIndex < this.chapter.pages.length - 1 && inside(layout.next, mouse)) return { kind: 'next' };
    if (inside(layout.practice, mouse)) return { kind: 'practice', locked: this.practiceLock(context) !== null };
    return null;
  }

  update(input, rect, context, realDt = 0) {
    if (!this.chapterId) return;
    this.time += realDt;
    this.noteRead(context.state);
    this.stage?.update(realDt);
    const layout = this.layout(rect, this.entries(context.state.game.run.scroll));
    const before = this.hovered;
    this.hovered = this.hoverAt(input.mouse, layout, context);
    if (this.hovered && !this.hovered.locked && (before?.kind !== this.hovered.kind || before?.id !== this.hovered.id)) UiSounds.hover(`scroll-${this.hovered.kind}-${this.hovered.id ?? ''}`);
    if (input.wasPressed('ArrowLeft')) this.turn(-1, context);
    if (input.wasPressed('ArrowRight')) this.turn(1, context);
    if (this.hovered && input.wasPressed('Mouse0')) this.click(this.hovered, context);
  }

  turn(step, context) {
    const chapters = this.entries(context.state.game.run.scroll);
    const index = chapters.findIndex(({ id }) => id === this.chapterId);
    const page = this.pageIndex + step;
    if (page >= 0 && page < this.chapter.pages.length) this.show(this.chapterId, page, context.player);
    else if (chapters[index + step]) this.show(chapters[index + step].id, step > 0 ? 0 : chapters[index + step].pages.length - 1, context.player);
    else return;
    UiSounds.emit('pageTurn');
  }

  click({ kind, id, locked }, context) {
    if (kind === 'practice') {
      if (!UiSounds.result(!locked, 'uiConfirm')) return;
      this.request = { id: this.chapterId, page: this.pageIndex };
      return;
    }
    UiSounds.emit('pageTurn');
    if (kind === 'sign') this.show(id, 0, context.player);
    else this.show(this.chapterId, this.pageIndex + (kind === 'next' ? 1 : -1), context.player);
  }

  isHovering() {
    return this.hovered !== null && !this.hovered.locked;
  }

  render(ctx, rect, context) {
    if (!this.chapterId) return;
    const { run, tutorialProgress } = context.state.game;
    const simple = tutorialProgress.simpleMode;
    const layout = this.layout(rect, this.entries(run.scroll));
    const { sheet } = layout;
    this.paper.render(ctx, sheet.x, sheet.y, sheet.width, sheet.height);
    this.renderSigns(ctx, layout, run.scroll);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, 0.25 + ((this.time - this.shownAt) / SCROLL_PAGE.turn) * 0.75);
    this.renderTitle(ctx, layout, simple);
    if (this.isList) ComboPage.render(ctx, layout, { page: this.page, player: context.player, simple, colors: this.book.colors, family: this.font });
    else this.renderLesson(ctx, layout, context.player, simple);
    ctx.restore();
    if (!this.isList) this.renderGoal(ctx, layout, context.player, run.scroll, simple);
    this.renderFoot(ctx, layout, context, simple);
    this.markTargets(layout);
  }

  markTargets({ signs, back, next, practice }) {
    signs.forEach(({ x, y }) => TouchTargets.circle(x, y, SCROLL_PAGE.signs.hit));
    if (this.pageIndex > 0) TouchTargets.add(back);
    if (this.pageIndex < this.chapter.pages.length - 1) TouchTargets.add(next);
    if (!this.isList) TouchTargets.add(practice);
  }

  renderLesson(ctx, layout, player, simple) {
    this.renderStage(ctx, layout);
    this.renderBar(ctx, layout, player, simple);
    this.renderText(ctx, layout, player, simple);
  }

  renderSigns(ctx, { signs }, scroll) {
    const { size, chosen, dot, first, rest } = SCROLL_PAGE.signs;
    for (const { id, x, y } of signs) {
      const { chapters, combos } = this.book;
      const order = chapters.findIndex((chapter) => chapter.id === id);
      const list = id === combos?.id || chapters[order].listed === true;
      const active = id === this.chapterId;
      const lit = first + ((1 - first) * order) / (chapters.length - 1);
      ctx.save();
      ctx.translate(x, y);
      if (!active && this.hovered?.id !== id) ctx.globalAlpha *= rest;
      if (list) ComboPage.sign(ctx, size * (active ? chosen : 1), this.book.colors.ink);
      else this.book.sign.chapter(ctx, size * (active ? chosen : 1), lit);
      ctx.restore();
      if (!list && !scroll.read.includes(id)) this.dot(ctx, x + size, y - size, dot, this.book.colors.glow);
    }
  }

  dot(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  renderTitle(ctx, { center, sheet }, simple) {
    const { top, size } = SCROLL_PAGE.title;
    this.text(ctx, ScrollText.title(this.chapter, simple), center, sheet.y + top, { size, bold: true, align: 'center', color: this.book.colors.ink });
  }

  renderStage(ctx, { stage }) {
    this.stage.render(ctx, stage.x, stage.y);
    ctx.save();
    ctx.strokeStyle = this.book.colors.line;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha *= 0.75;
    ctx.strokeRect(stage.x, stage.y, STAGE.width, STAGE.height);
    ctx.restore();
  }

  renderBar(ctx, { left, width, sheet }, player, simple) {
    const { bar } = this.page;
    if (!bar) return;
    const { top, height } = SCROLL_PAGE.bar;
    const box = { x: left + 6, y: sheet.y + top, width: width - 46, height };
    const { stage, book } = this;
    if (bar === 'combo') {
      ComboStrip.render(ctx, { left, width, sheet }, { player, stage, simple, colors: book.colors, family: this.font });
      return;
    }
    if (bar === 'blood') {
      SpilledBar.renderPage(ctx, { ...box, width: width - 12 }, stage.player, book.colors);
      return;
    }
    if (bar === 'charge') {
      const { heavy } = stage.player;
      TimingBar.renderCharge(ctx, { ...box, width: width - 12 }, { phases: heavy.phases, elapsed: heavy.charging ? heavy.elapsed(stage.clock) : null, reached: heavy.phase(stage.clock), book });
      return;
    }
    TimingBar.renderHit(ctx, box, { kind: bar, left: stage.timeToHit, marks: stage.marks, simple, slip: ScrollText.slipTime(player), book });
  }

  renderText(ctx, { left, width, sheet }, player, simple) {
    const { text, extra, goal } = SCROLL_PAGE;
    const size = simple ? text.size.simple : text.size.standard;
    const top = sheet.y + (this.page.bar ? text.topBar : text.top);
    const lowest = sheet.y + sheet.height - goal.bottom - 26;
    const extras = this.pageIndex === this.chapter.pages.length - 1 ? ScrollText.extras(this.chapter, player) : [];
    const room = lowest - top - extras.length * extra.line;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = this.book.colors.ink;
    const { lines, lineHeight } = TextFit.fillBlock(ctx, ScrollText.pick(this.page.text, player, simple), left, top, width, room, size, { family: this.font, lineGap: text.line, minSize: 13 });
    let y = top + lines.length * lineHeight + extra.gap;
    ctx.fillStyle = this.book.colors.glow;
    for (const entry of extras) {
      TextFit.fillLine(ctx, ScrollText.pick(entry, player, simple), left, y, width, extra.size, { family: this.font });
      y += extra.line;
    }
  }

  renderGoal(ctx, { left, width, sheet }, player, scroll, simple) {
    const { bottom, size, mark } = SCROLL_PAGE.goal;
    const y = sheet.y + sheet.height - bottom;
    const done = scroll.isDone(this.chapterId);
    const { count } = this.chapter.goal;
    ctx.save();
    ctx.translate(left + mark, y);
    this.book.sign.goal(ctx, mark, done);
    ctx.restore();
    const tally = `${scroll.goals[this.chapterId]} / ${count}`;
    this.text(ctx, tally, left + width, y, { size, bold: true, align: 'right', baseline: 'middle', color: done ? this.book.colors.ink : this.book.colors.soft });
    ctx.textAlign = 'left';
    ctx.fillStyle = done ? this.book.colors.ink : this.book.colors.soft;
    TextFit.fillLine(ctx, ScrollText.goal(this.chapter, player, simple), left + mark * 2 + 9, y, width - mark * 2 - 60, size, { family: this.font });
  }

  renderFoot(ctx, layout, context, simple) {
    const { foot } = SCROLL_PAGE;
    const { button } = this.book;
    const { pages } = this.chapter;
    const lock = this.practiceLock(context);
    this.arrow(ctx, layout.back, -1, this.pageIndex > 0, this.hovered?.kind === 'back');
    this.arrow(ctx, layout.next, 1, this.pageIndex < pages.length - 1, this.hovered?.kind === 'next');
    const middle = (layout.back.x + layout.next.x + foot.arrow) / 2;
    pages.forEach((_, index) => this.dot(ctx, middle + (index - (pages.length - 1) / 2) * foot.dotGap, layout.foot, foot.dot, index === this.pageIndex ? this.book.colors.ink : this.book.colors.faint));
    const { x, y, width, height } = layout.practice;
    ctx.save();
    ctx.fillStyle = lock ? button.disabled : this.hovered?.kind === 'practice' ? button.hover : button.fill;
    ctx.strokeStyle = button.outline;
    ctx.lineWidth = button.lineWidth;
    if (lock) ctx.globalAlpha *= 0.7;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, button.radius);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = button.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    TextFit.fillLine(ctx, ScrollText.named(lock ? 'fighting' : 'practice', simple, this.book), x + width / 2, y + height / 2 + 1, width - CONFIG.textFit.buttonPadding * 2, 15, { bold: true, family: this.font });
    ctx.restore();
  }

  arrow(ctx, { x, y, width, height }, side, enabled, hovered) {
    ctx.save();
    ctx.globalAlpha *= enabled ? 1 : 0.25;
    ctx.strokeStyle = hovered ? this.book.colors.mark : this.book.colors.soft;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + width / 2 - side * 4, y + height / 2 - 8);
    ctx.lineTo(x + width / 2 + side * 4, y + height / 2);
    ctx.lineTo(x + width / 2 - side * 4, y + height / 2 + 8);
    ctx.stroke();
    ctx.restore();
  }
}
