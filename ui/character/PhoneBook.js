import { CONFIG } from '../../data/config.js';
import { PHONE_BOOK } from '../../data/phoneSizes.js';
import { CHARACTER_TEXT } from '../../data/characterText.js';
import { TOUCH } from '../../data/touch.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { BigPage } from '../BigPage.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';

const FIXED_TILES = 2;

export class PhoneBook {
  constructor(screen) {
    this.screen = screen;
    this.hero = false;
    this.heroPage = new BigPage();
    this.tabPage = new BigPage();
    const { left, right } = screen.book.pages;
    this.heroPage.fit(left, this.view);
    this.tabPage.fit(right, this.view);
  }

  get columnWidth() {
    const { tile, gap } = PHONE_BOOK;
    return tile.width * 2 + gap;
  }

  get view() {
    const { margin, between, widest } = PHONE_BOOK;
    const { width, height } = CONFIG.canvas;
    const room = width - (ScreenFit.edge + margin) * 2 - between - this.columnWidth;
    const wide = Math.min(widest, room);
    return { x: (width - wide - between - this.columnWidth) / 2, y: margin, width: wide, height: height - margin * 2 };
  }

  get columnX() {
    const { x, width } = this.view;
    return x + width + PHONE_BOOK.between;
  }

  get shown() {
    return this.hero ? this.heroPage : this.tabPage;
  }

  slot(index) {
    const { tile, gap, margin } = PHONE_BOOK;
    return { x: this.columnX + (index % 2) * (tile.width + gap), y: margin + Math.floor(index / 2) * (tile.height + gap), width: tile.width, height: tile.height };
  }

  get heroRect() {
    return this.slot(0);
  }

  get closeRect() {
    return this.slot(1);
  }

  tabRect(index) {
    return this.slot(index + FIXED_TILES);
  }

  actionRects(rows) {
    const { gap, margin, tile, action } = PHONE_BOOK;
    let y = margin + Math.ceil((this.screen.tabs.length + FIXED_TILES) / 2) * (tile.height + gap);
    return rows.map((count, row) => {
      const height = row === 0 ? action.tall : action.height;
      const width = (this.columnWidth - gap * (count - 1)) / count;
      const rects = Array.from({ length: count }, (_, index) => ({ x: this.columnX + index * (width + gap), y, width, height }));
      y += height + gap;
      return rects;
    }).flat();
  }

  open() {
    this.hero = false;
    this.heroPage.top();
    this.tabPage.top();
  }

  update(realDt, input) {
    this.shown.update(realDt);
    const away = { ...TOUCH.away, buttons: input.mouse.buttons };
    const nowhere = new Proxy(input, { get: (target, key) => (key === 'mouse' ? away : typeof target[key] === 'function' ? target[key].bind(target) : target[key]) });
    return { left: this.hero ? this.heroPage.input(input) : nowhere, right: this.hero ? nowhere : this.tabPage.input(input) };
  }

  showHero(hero) {
    if (this.hero === hero) return;
    this.hero = hero;
    this.shown.top();
    UiSounds.emit(CONFIG.characterScreen.pageTurn.sound);
  }

  choose(input) {
    if (!input.wasPressed('Mouse0')) return false;
    if (TouchTargets.holding(this.heroRect, input.mouse)) {
      this.showHero(true);
      return true;
    }
    if (!this.hero || this.screen.ribbonAt(input.mouse) === null) return false;
    this.showHero(false);
    return this.screen.ribbonAt(input.mouse) === this.screen.activeIndex;
  }

  render(ctx, context, { hero, tab }) {
    this.renderCover(ctx);
    this.shown.render(ctx, context.mouse, (mouse) => (this.hero ? hero : tab)({ ...context, mouse }));
    this.renderTiles(ctx, context);
  }

  renderCover(ctx) {
    const { cover } = CONFIG.characterScreen.book;
    const { border, radius } = PHONE_BOOK;
    const { x, y, width, height } = this.view;
    ctx.save();
    ctx.fillStyle = cover.color;
    ctx.strokeStyle = cover.edge;
    ctx.lineWidth = border / 2;
    ctx.beginPath();
    ctx.roundRect(x - border, y - border, width + border * 2, height + border * 2, radius);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  renderTiles(ctx, { state }) {
    const { screen } = this;
    const { simpleMode } = state.game.tutorialProgress;
    this.renderTile(ctx, this.heroRect, { label: TutorialText.pick(CHARACTER_TEXT.hero, simpleMode), icon: PHONE_BOOK.hero.icon, color: PHONE_BOOK.hero.color, active: this.hero });
    screen.tabs.forEach((tab, index) => {
      const rect = this.tabRect(index);
      this.renderTile(ctx, rect, { label: tab.label, icon: tab.look.icon, color: tab.look.ribbonColor, active: !this.hero && index === (screen.turn?.to ?? screen.activeIndex) });
      if (tab.definition.tab.hasNews?.(state.game.run)) screen.renderNews(ctx, rect.x + rect.width - PHONE_BOOK.news, rect.y + PHONE_BOOK.news);
    });
  }

  renderTile(ctx, rect, { label, icon, color, active }) {
    const { tile } = PHONE_BOOK;
    const { ribbons, font } = CONFIG.characterScreen;
    const { x, y, width, height } = rect;
    TouchTargets.add(rect);
    ctx.save();
    ctx.font = TextFit.font(tile.label, { bold: true, family: font });
    const room = width - tile.padding * 2;
    const lines = TextFit.lines(ctx, label, room);
    const look = lines.length > 1 ? tile.tall : tile;
    ctx.fillStyle = color;
    ctx.strokeStyle = active ? tile.active : tile.edge;
    ctx.lineWidth = active ? tile.activeLine : tile.line;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, tile.radius);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(x + width / 2, y + look.iconY);
    GlyphRenderer.draw(ctx, icon, look.icon, { color: ribbons.iconColor, lineWidth: tile.iconLine });
    ctx.restore();
    ctx.fillStyle = ribbons.iconColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, row) => TextFit.fillLine(ctx, line, x + width / 2, y + look.labelY + row * tile.tall.lineHeight, room, look.label, { bold: true, family: font }));
    ctx.restore();
  }
}
