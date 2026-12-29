import { CONFIG } from '../../data/config.js';
import { PHONE_BOOK } from '../../data/phoneSizes.js';
import { CHARACTER_TEXT } from '../../data/characterText.js';
import { TOUCH } from '../../data/touch.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { BigPage } from '../BigPage.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { NewsDot } from '../NewsDot.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';

export class PhoneBook {
  constructor(screen, { columns = 2, hero = true, look = PHONE_BOOK } = {}) {
    Object.assign(this, { screen, columns, look, showsHero: hero });
    this.hero = false;
    this.heroPage = new BigPage();
    this.tabPage = new BigPage();
    this.fit();
  }

  fit() {
    this.heroPage.fit(this.screen.book.pages.left, this.view);
    this.tabPage.fit(this.pageRect, this.view);
  }

  get pageRect() {
    const { right } = this.screen.book.pages;
    return this.look.scale ? { ...right, width: this.view.width / this.look.scale } : right;
  }

  get fixed() {
    return this.showsHero ? 2 : 1;
  }

  get columnWidth() {
    const { tile, gap } = this.look;
    return tile.width * this.columns + gap * (this.columns - 1);
  }

  get view() {
    const { margin, between, widest } = this.look;
    const { width, height } = CONFIG.canvas;
    const room = width - (ScreenFit.edge + margin) * 2 - between - this.columnWidth;
    const wide = Math.min(widest, room);
    return { x: (width - wide - between - this.columnWidth) / 2, y: margin, width: wide, height: height - margin * 2 };
  }

  get columnX() {
    const { x, width } = this.view;
    return x + width + this.look.between;
  }

  get shown() {
    return this.hero ? this.heroPage : this.tabPage;
  }

  slot(index) {
    const { tile, gap, margin } = this.look;
    return { x: this.columnX + (index % this.columns) * (tile.width + gap), y: margin + Math.floor(index / this.columns) * (tile.height + gap), width: tile.width, height: tile.height };
  }

  get heroRect() {
    return this.slot(0);
  }

  get closeRect() {
    return this.slot(this.fixed - 1);
  }

  tabRect(index) {
    return this.slot(index + this.fixed);
  }

  actionRects(rows) {
    const { gap, margin, tile, action } = this.look;
    let y = margin + Math.ceil((this.screen.tabs.length + this.fixed) / this.columns) * (tile.height + gap);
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
    this.fit();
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
    if (this.showsHero && TouchTargets.holding(this.heroRect, input.mouse)) {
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
    const { border, radius } = this.look;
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

  renderTiles(ctx, context) {
    const { screen } = this;
    const { news } = this.look;
    const { simpleMode } = context.state.game.tutorialProgress;
    if (this.showsHero) this.renderTile(ctx, this.heroRect, { label: TutorialText.pick(CHARACTER_TEXT.hero, simpleMode), icon: PHONE_BOOK.hero.icon, color: PHONE_BOOK.hero.color, active: this.hero });
    screen.tabs.forEach((tab, index) => {
      const rect = this.tabRect(index);
      this.renderTile(ctx, rect, { label: tab.label, icon: tab.look.icon, color: tab.look.ribbonColor, active: !this.hero && index === (screen.turn?.to ?? screen.activeIndex) });
      if (screen.hasNews(tab, context)) NewsDot.render(ctx, rect.x + rect.width - news, rect.y + news, this.look.dot);
    });
  }

  renderTile(ctx, rect, { label, icon, color, active }) {
    const { tile } = this.look;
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
