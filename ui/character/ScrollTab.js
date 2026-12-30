import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { KATANA_BOOK } from '../../data/katana/book.js';
import { SCROLL_PAGE } from '../../data/katana/scrollPage.js';
import { COMBO_STRIP } from '../../data/katana/comboPage.js';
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
import { PanelTab } from './PanelTab.js';
import { ComboPage } from './ComboPage.js';
import { ComboStrip } from './ComboStrip.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

const inside = ({ x, y, width, height }, point) => point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;

export class ScrollTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.paper = new ScrollPaper();
    this.book = KATANA_BOOK;
    this.record = null;
    this.chapterId = null;
    this.pageIndex = 0;
    this.row = 0;
    this.stage = null;
    this.time = 0;
    this.shownAt = 0;
    this.hovered = null;
    this.request = null;
  }

  static hasNews(run) {
    return run.scroll.fresh;
  }

  get ownPaper() {
    return true;
  }

  get panelWidth() {
    const { margin, list, scroll } = CHARACTER_VIEW;
    return ScreenFit.right - ScreenFit.edge - margin * 2 - list.width - scroll.gap;
  }

  get hidesFigure() {
    return true;
  }

  get chapter() {
    return ScrollRecord.chapter(this.chapterId);
  }

  get pages() {
    return this.pagesOf(this.chapterId);
  }

  get page() {
    return this.pages[this.pageIndex];
  }

  pagesOf(id) {
    if (id !== undefined && id === this.book.combos?.id) return this.combos;
    return this.record?.pages(id) ?? ScrollRecord.chapter(id).pages;
  }

  get isList() {
    return this.book.combos !== undefined && this.chapterId === this.book.combos.id;
  }

  entries(scroll) {
    const { combos } = this.book;
    const listed = scroll.chapters.filter((chapter) => chapter.listed);
    return [...(combos ? [combos] : []), ...listed, ...scroll.chapters.filter((chapter) => !chapter.listed)];
  }

  read(player) {
    this.combos = ComboPage.known(bookOf(player.classDef.id).combos?.pages ?? [], player.path.length);
    const book = bookOf(player.classDef.id);
    if (book === this.book) return;
    this.book = book;
    this.paper = new ScrollPaper(undefined, book);
    this.chapterId = null;
  }

  onOpen({ state, player }) {
    const { scroll } = state.game.run;
    this.read(player);
    this.record = scroll;
    const known = this.isList || scroll.isOpen(this.chapterId);
    const next = scroll.fresh ? scroll.newest : scroll.unread[0];
    const wanted = known && !scroll.fresh ? this.chapterId : next ?? this.entries(scroll)[0]?.id;
    this.hovered = null;
    this.request = null;
    this.stage = null;
    if (wanted) this.show(wanted, this.startPage(wanted, scroll), player);
  }

  startPage(id, scroll) {
    const secret = scroll.unread.includes(id) ? this.pagesOf(id).findIndex((page) => page.secret) : -1;
    if (secret > 0) return secret;
    return id === this.chapterId ? Math.min(this.pageIndex, this.pagesOf(id).length - 1) : 0;
  }

  show(id, index, player) {
    this.chapterId = id;
    this.pageIndex = index;
    this.shownAt = this.time;
    this.play(0, player);
  }

  play(row, player) {
    this.row = row;
    this.stage = new ScrollStage(this.isList ? this.book.comboKit.script.scene(this.page.rows[row]) : this.book.scenes[this.page.scene], player, STAGE);
  }

  noteRead({ game }) {
    const { scroll } = game.run;
    if ([scroll.look(), scroll.markRead(this.chapterId)].some(Boolean)) game.saveScroll();
  }

  takePractice() {
    const { request } = this;
    this.request = null;
    return request;
  }

  signRow(sheet, chapters) {
    const { margin, signs } = SCROLL_PAGE;
    const last = chapters.length - 1;
    const gap = Math.min(signs.gap, (sheet.width - margin * 2 - signs.hit * 2) / Math.max(1, last));
    return chapters.map(({ id }, index) => ({ id, x: sheet.x + sheet.width / 2 + (index - last / 2) * gap, y: sheet.y + signs.top }));
  }

  layout(sheet, chapters) {
    const { margin, title, body, foot, goal } = SCROLL_PAGE;
    const left = sheet.x + margin;
    const width = sheet.width - margin * 2;
    const signs = this.signRow(sheet, chapters);
    const titleY = sheet.y + SCROLL_PAGE.signs.top + title.gap;
    const top = titleY + body.gap;
    const bottom = sheet.y + sheet.height - foot.bottom - foot.height;
    const under = SCROLL_PAGE.bar.combo + COMBO_STRIP.size + COMBO_STRIP.label.below + COMBO_STRIP.label.size;
    const scale = Math.min(SCROLL_PAGE.video.most, (bottom - goal.gap - goal.size / 2 - SCROLL_PAGE.video.below - under - top) / STAGE.height);
    const stage = { x: left, y: top, width: STAGE.width * scale, height: STAGE.height * scale, scale };
    const words = left + stage.width + body.column;
    return {
      sheet,
      left,
      width,
      center: sheet.x + sheet.width / 2,
      signs,
      titleY,
      top,
      stage,
      words: { left: words, width: left + width - words },
      goal: bottom - goal.gap,
      back: { x: left, y: bottom, width: foot.arrow, height: foot.height },
      next: { x: left + foot.arrow + foot.middle, y: bottom, width: foot.arrow, height: foot.height },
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
    if (this.pageIndex < this.pages.length - 1 && inside(layout.next, mouse)) return { kind: 'next' };
    if (inside(layout.practice, mouse)) return { kind: 'practice', locked: this.practiceLock(context) !== null };
    const row = this.isList ? ComboPage.rowRects(layout, this.page).findIndex((rect) => inside(rect, mouse)) : -1;
    return row === -1 || row === this.row ? null : { kind: 'row', id: row };
  }

  update(input, rect, context, realDt = 0) {
    if (!this.chapterId) return;
    this.time += realDt;
    const { scroll } = context.state.game.run;
    if (scroll.fresh && this.chapterId !== scroll.newest) this.onOpen(context);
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
    if (page >= 0 && page < this.pages.length) this.show(this.chapterId, page, context.player);
    else if (chapters[index + step]) this.show(chapters[index + step].id, step > 0 ? 0 : this.pagesOf(chapters[index + step].id).length - 1, context.player);
    else return;
    UiSounds.emit('pageTurn');
  }

  click({ kind, id, locked }, context) {
    if (kind === 'practice') {
      if (!UiSounds.result(!locked, 'uiConfirm')) return;
      this.request = { id: this.chapterId, page: this.pageIndex };
      return;
    }
    if (kind === 'row') {
      UiSounds.emit('uiTick');
      this.play(id, context.player);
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
    this.renderStage(ctx, layout);
    if (this.isList) this.renderList(ctx, layout, context.player, simple);
    else this.renderLesson(ctx, layout, context.player, simple);
    ctx.restore();
    if (!this.isList) this.renderGoal(ctx, layout, context.player, run.scroll, simple);
    this.renderFoot(ctx, layout, context, simple);
    this.markTargets(layout);
  }

  markTargets(layout) {
    const { signs, back, next, practice } = layout;
    signs.forEach(({ x, y }) => TouchTargets.circle(x, y, SCROLL_PAGE.signs.hit));
    if (this.pageIndex > 0) TouchTargets.add(back);
    if (this.pageIndex < this.pages.length - 1) TouchTargets.add(next);
    TouchTargets.add(practice);
    if (this.isList) ComboPage.rowRects(layout, this.page).forEach((rect) => TouchTargets.add(rect));
  }

  renderList(ctx, layout, player, simple) {
    const hovered = this.hovered?.kind === 'row' ? this.hovered.id : null;
    ComboPage.render(ctx, layout, { page: this.page, chosen: this.row, hovered, pressed: this.stage.pressed, player, simple, book: this.book, family: this.font });
  }

  renderLesson(ctx, layout, player, simple) {
    this.renderBar(ctx, layout, player, simple);
    this.renderText(ctx, layout, player, simple);
  }

  renderSigns(ctx, { signs }, scroll) {
    const { size, chosen, dot, first, rest } = SCROLL_PAGE.signs;
    const lessons = this.book.chapters.filter((chapter) => !chapter.listed);
    const found = signs.filter(({ id }) => lessons.some((chapter) => chapter.id === id));
    this.book.sign.row?.(ctx, found, found.length === lessons.length);
    for (const { id, x, y } of signs) {
      const order = lessons.findIndex((chapter) => chapter.id === id);
      const list = order === -1;
      const active = id === this.chapterId;
      const lit = first + ((1 - first) * order) / (lessons.length - 1);
      ctx.save();
      ctx.translate(x, y);
      if (!active && this.hovered?.id !== id) ctx.globalAlpha *= rest;
      if (list) ComboPage.sign(ctx, size * (active ? chosen : 1), this.book.colors.ink);
      else this.book.sign.chapter(ctx, size * (active ? chosen : 1), lit);
      ctx.restore();
      if (scroll.unread.includes(id)) this.dot(ctx, x + size, y - size, dot, this.book.colors.glow);
    }
  }

  dot(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  renderTitle(ctx, { center, titleY }, simple) {
    const { size } = SCROLL_PAGE.title;
    this.text(ctx, ScrollText.title(this.chapter, simple), center, titleY, { size, bold: true, align: 'center', color: this.book.colors.ink });
  }

  renderStage(ctx, { stage }) {
    ctx.save();
    ctx.translate(stage.x, stage.y);
    ctx.scale(stage.scale, stage.scale);
    this.stage.render(ctx, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = this.book.colors.line;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha *= 0.75;
    ctx.strokeRect(stage.x, stage.y, stage.width, stage.height);
    ctx.restore();
  }

  renderBar(ctx, { left, stage: screen, width: room }, player, simple) {
    const { bar } = this.page;
    if (!bar) return;
    const { gap, combo, height, hit } = SCROLL_PAGE.bar;
    const { width } = screen;
    const top = screen.y + screen.height + gap;
    const box = { x: left + 6, y: top, width: width - 6 - hit, height };
    const { stage, book } = this;
    if (bar === 'combo') {
      ComboStrip.render(ctx, { left, width: room, top: screen.y + screen.height + combo }, { player, stage, simple, colors: book.colors, family: this.font });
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

  renderText(ctx, { words: { left, width }, top, stage, goal }, player, simple) {
    const { text, extra } = SCROLL_PAGE;
    const size = simple ? text.size.simple : text.size.standard;
    const lowest = this.page.bar === 'combo' ? stage.y + stage.height : goal - SCROLL_PAGE.goal.gap;
    const extras = this.pageIndex === this.pages.length - 1 ? ScrollText.extras(this.chapter, player, this.record) : [];
    const room = lowest - top - extras.length * extra.line * 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = this.book.colors.ink;
    const { lines, lineHeight } = TextFit.fillBlock(ctx, ScrollText.pick(this.page.text, player, simple), left, top, width, room, size, { family: this.font, lineGap: text.line, minSize: text.least });
    let y = top + lines.length * lineHeight + extra.gap;
    ctx.fillStyle = this.book.colors.glow;
    for (const entry of extras) {
      for (const line of this.wrap(ctx, ScrollText.pick(entry, player, simple), width, extra.size)) {
        ctx.fillText(line, left, y);
        y += extra.line;
      }
    }
  }

  renderGoal(ctx, { left, width, goal: y }, player, scroll, simple) {
    const { size, mark } = SCROLL_PAGE.goal;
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
    TextFit.fillLine(ctx, ScrollText.goal(this.chapter, player, simple), left + mark * 2 + 9, y, width - mark * 2 - 90, size, { family: this.font });
  }

  renderFoot(ctx, layout, context, simple) {
    const { foot } = SCROLL_PAGE;
    const { button } = this.book;
    const { pages } = this;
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
    TextFit.fillLine(ctx, ScrollText.named(lock ? 'fighting' : 'practice', simple, this.book), x + width / 2, y + height / 2 + 1, width - CONFIG.textFit.buttonPadding * 2, foot.fontSize, { bold: true, family: this.font });
    ctx.restore();
  }

  arrow(ctx, { x, y, width, height }, side, enabled, hovered) {
    ctx.save();
    ctx.globalAlpha *= enabled ? 1 : 0.25;
    ctx.strokeStyle = hovered ? this.book.colors.mark : this.book.colors.soft;
    const { chevron, chevronLine } = SCROLL_PAGE.foot;
    ctx.lineWidth = chevronLine;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + (width - side * chevron) / 2, y + height / 2 - chevron);
    ctx.lineTo(x + (width + side * chevron) / 2, y + height / 2);
    ctx.lineTo(x + (width - side * chevron) / 2, y + height / 2 + chevron);
    ctx.stroke();
    ctx.restore();
  }
}
