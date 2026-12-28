import { CONFIG } from '../../data/config.js';
import { CHARACTER_TABS } from '../../data/characterTabs.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { LevelSystem } from '../../systems/LevelSystem.js';
import { BookPages } from '../../systems/BookPages.js';
import { BookRenderer } from './BookRenderer.js';
import { CharacterPortrait } from './CharacterPortrait.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { CloseButton } from './CloseButton.js';
import { UiSounds } from '../UiSounds.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { PhoneSizes } from '../../systems/PhoneSizes.js';
import { PHONE_BOOK } from '../../data/phoneSizes.js';
import { PhoneBook } from './PhoneBook.js';

export class CharacterScreen {
  static lastId = null;

  constructor(tabs = CHARACTER_TABS) {
    this.pages = tabs.map((definition) => new definition.tab(definition));
    this.tabs = this.pages;
    this.activeIndex = 0;
    this.phase = 'closed';
    this.time = 0;
    this.hoveredRibbon = null;
    this.turn = null;
    this.book = new BookRenderer();
    this.portrait = new CharacterPortrait();
    this.closeButton = new CloseButton(this.book.rect);
    this.phone = PhoneSizes.on ? new PhoneBook(this) : null;
    if (this.phone) Object.assign(this.closeButton, this.phone.closeRect);
    this.seenPath = null;
    this.openedAtLevel = 0;
    this.seenLevel = 0;
  }

  get settings() {
    return CONFIG.characterScreen;
  }

  get active() {
    return this.phase !== 'closed';
  }

  get rect() {
    return this.book.rect;
  }

  get contentRect() {
    const { right } = this.book.pages;
    const { padding } = this.settings.book.page;
    return { x: right.x + padding, y: right.y + padding, width: right.width - padding * 2, height: right.height - padding * 2 };
  }

  get activeTab() {
    return this.tabs[this.activeIndex];
  }

  open(context) {
    if (this.phase === 'open' || this.phase === 'opening') return;
    this.phase = 'opening';
    this.time = 0;
    this.turn = null;
    this.tabs = this.pages.filter(({ definition }) => BookPages.isOpen(definition, context.state.game.run, context.player));
    this.tabs.forEach((tab) => { tab.look = tab.definition.looks?.[context.player.classDef.id] ?? tab.definition; });
    this.portrait.showsTitles = this.indexOf('titles') !== -1;
    this.selectTab(this.startingIndex(context));
    this.tabs.forEach((tab) => tab.onOpen(context));
    this.portrait.reset(context.player);
    this.phone?.open();
    this.openedAtLevel = context.player.level;
    this.seenLevel = context.player.level;
    this.seenPath = context.player.path;
    UiSounds.emit(this.settings.open.sound);
  }

  onLevelPage() {
    return this.phase === 'open' && !this.turn && this.activeTab.definition.id === this.settings.levelTabId;
  }

  levelGuideRects() {
    if (!this.onLevelPage()) return null;
    return this.activeTab.guideRects();
  }

  guideRect(name, reveal = false) {
    const rect = this.levelGuideRects()?.[name];
    if (!rect || !this.phone) return rect ?? null;
    if (reveal) this.phone.tabPage.reveal(rect);
    return this.phone.hero ? null : this.phone.tabPage.toScreen(rect);
  }

  levelsGained(player) {
    return player.level - this.openedAtLevel;
  }

  indexOf(id) {
    return this.tabs.findIndex((tab) => tab.definition.id === id);
  }

  startingIndex({ player, state }) {
    const classIndex = this.indexOf(this.settings.classTabId);
    if (classIndex !== -1 && ClassSystem.hasUpgrade(player) && !LevelSystem.battleLock(player, state, state.game.clock)) return classIndex;
    const levelIndex = this.indexOf(this.settings.levelTabId);
    const ready = LevelSystem.canAffordLevel(player) && !LevelSystem.levelLock(player, state, state.game.clock);
    if (ready && levelIndex !== -1) return levelIndex;
    const fresh = this.tabs.findIndex((tab) => tab.definition.tab.hasNews?.(state.game.run));
    return fresh !== -1 ? fresh : Math.max(0, this.indexOf(CharacterScreen.lastId));
  }

  selectTab(index) {
    this.activeIndex = index;
    CharacterScreen.lastId = this.activeTab.definition.id;
  }

  close() {
    if (this.phase !== 'open' && this.phase !== 'opening') return;
    this.phase = 'closing';
    this.time = 0;
    UiSounds.emit(this.settings.close.sound);
  }

  progress() {
    const { open, close } = this.settings;
    if (this.phase === 'opening') return Math.min(1, this.time / open.duration);
    if (this.phase === 'closing') return 1 - Math.min(1, this.time / close.duration);
    return this.phase === 'open' ? 1 : 0;
  }

  offsetY() {
    const { open, close } = this.settings;
    if (this.phase === 'opening') {
      const t = Math.min(1, this.time / open.duration) - 1;
      const eased = 1 + (open.overshoot + 1) * t ** 3 + open.overshoot * t ** 2;
      return open.rise * (1 - eased);
    }
    if (this.phase === 'closing') return close.drop * Math.min(1, this.time / close.duration);
    return 0;
  }

  startTurn(index) {
    this.turn = { to: index, time: 0, swapped: false };
    UiSounds.emit(this.settings.pageTurn.sound);
  }

  updateTurn(realDt, context) {
    const { half } = this.settings.pageTurn;
    this.turn.time += realDt;
    if (!this.turn.swapped && this.turn.time >= half) {
      this.turn.swapped = true;
      this.selectTab(this.turn.to);
      this.activeTab.onOpen(context);
      this.phone?.tabPage.top();
    }
    if (this.turn.time >= half * 2) this.turn = null;
  }

  turnScale() {
    if (!this.turn) return 1;
    const { half } = this.settings.pageTurn;
    const t = this.turn.time;
    return t < half ? 1 - t / half : Math.min(1, (t - half) / half);
  }

  update(realDt, input, context) {
    this.time += realDt;
    if (this.phase === 'opening' && this.time >= this.settings.open.duration) this.phase = 'open';
    if (this.phase === 'closing') {
      if (this.time >= this.settings.close.duration) this.phase = 'closed';
      return;
    }
    if (input.wasPressed('Escape') || input.wasPressed(this.settings.key) || this.closeButton.isClicked(input)) {
      this.close();
      return;
    }
    if (this.phase !== 'open') return;
    const { left, right } = this.phone?.update(realDt, input) ?? { left: input, right: input };
    this.portrait.update(realDt, left, this.book.pages.left, { ...context, previewId: this.activeTab.previewId?.() });
    if (this.turn) {
      this.updateTurn(realDt, context);
      this.hoveredRibbon = null;
      return;
    }
    if (this.phone?.choose(input)) return;
    this.hoveredRibbon = this.ribbonAt(input.mouse);
    if (this.hoveredRibbon !== null && this.hoveredRibbon !== this.activeIndex) UiSounds.hover(`ribbon-${this.hoveredRibbon}`);
    if (this.hoveredRibbon !== null && this.hoveredRibbon !== this.activeIndex && input.wasPressed('Mouse0')) {
      this.startTurn(this.hoveredRibbon);
      return;
    }
    const wanted = this.portrait.hoveredTab ? this.indexOf(this.portrait.hoveredTab) : this.activeIndex;
    if (this.portrait.hoveredTab && input.wasPressed('Mouse0')) this.phone?.showHero(false);
    if (wanted !== this.activeIndex && input.wasPressed('Mouse0')) {
      this.startTurn(wanted);
      return;
    }
    this.activeTab.update(right, this.contentRect, context, realDt);
    const wantedRect = this.activeTab.takeReveal(this.contentRect);
    if (wantedRect) this.phone?.tabPage.reveal(wantedRect);
    if (context.player.level > this.seenLevel || context.player.path !== this.seenPath) this.portrait.celebrate();
    this.seenPath = context.player.path;
    this.seenLevel = context.player.level;
  }

  ribbonRect(index) {
    if (this.phone) return this.phone.tabRect(index);
    const { rect } = this;
    const { ribbons } = this.settings;
    const out = index === this.activeIndex ? ribbons.activeOut : ribbons.out;
    const x = rect.x + rect.width - ribbons.inset;
    return { x, y: rect.y + ribbons.top + index * (ribbons.height + ribbons.gap), width: ribbons.inset + out, height: ribbons.height };
  }

  ribbonAt(point) {
    const index = this.tabs.findIndex((_, i) => {
      const ribbon = this.ribbonRect(i);
      return point.x >= ribbon.x && point.x <= ribbon.x + ribbon.width && point.y >= ribbon.y && point.y <= ribbon.y + ribbon.height;
    });
    return index === -1 ? null : index;
  }

  isHovering(mouse) {
    if (this.closeButton.contains(mouse)) return true;
    if (this.phase !== 'open') return false;
    if (this.portrait.isHovering() || (this.ribbonAt(mouse) !== null && this.ribbonAt(mouse) !== this.activeIndex)) return true;
    return !this.turn && this.activeTab.isHovering(mouse);
  }

  render(ctx, context) {
    if (!this.active) return;
    const settings = this.settings;
    const opacity = this.progress();
    TouchTargets.clear();
    ctx.save();
    ctx.globalAlpha = opacity * (this.phone ? PHONE_BOOK.dim : settings.dim);
    ctx.fillStyle = settings.dimColor;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.globalAlpha = opacity;
    ctx.translate(0, this.offsetY());
    if (this.phone) {
      this.renderOnPhone(ctx, context);
      ctx.restore();
      return;
    }
    this.renderRibbons(ctx, true, context);
    this.book.render(ctx);
    this.renderRibbons(ctx, false, context);
    this.portrait.render(ctx, this.book.pages.left, context);
    if (this.turn) this.renderTurningPage(ctx, context);
    else this.activeTab.render(ctx, this.contentRect, context);
    this.closeButton.render(ctx, context.mouse);
    this.portrait.renderOverlay(ctx, context.mouse, context);
    if (this.hoveredRibbon !== null) this.renderRibbonLabel(ctx, this.hoveredRibbon);
    ctx.restore();
  }

  renderOnPhone(ctx, context) {
    const { left } = this.book.pages;
    this.phone.render(ctx, context, {
      hero: (local) => {
        this.book.render(ctx);
        this.portrait.render(ctx, left, local);
        this.portrait.renderOverlay(ctx, local.mouse, local, left);
      },
      tab: (local) => {
        this.book.render(ctx);
        if (this.turn) this.renderTurningPage(ctx, local);
        else this.activeTab.render(ctx, this.contentRect, local);
      },
    });
    this.closeButton.render(ctx, context.mouse);
  }

  renderTurningPage(ctx, context) {
    const { shadowOpacity, edgeShadowWidth } = this.settings.pageTurn;
    const { right } = this.book.pages;
    const spine = this.book.spineX;
    const scale = Math.max(0.001, this.turnScale());
    const edge = spine + right.width * scale;
    const darkness = shadowOpacity * (1 - scale);
    const shadow = ctx.createLinearGradient(edge, 0, edge + edgeShadowWidth, 0);
    shadow.addColorStop(0, `rgba(0, 0, 0, ${darkness})`);
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.fillStyle = shadow;
    ctx.fillRect(edge, right.y, edgeShadowWidth, right.height);
    ctx.translate(spine, 0);
    ctx.scale(scale, 1);
    ctx.translate(-spine, 0);
    this.book.renderRightPage(ctx);
    this.activeTab.render(ctx, this.contentRect, context);
    ctx.fillStyle = `rgba(0, 0, 0, ${darkness})`;
    ctx.fillRect(right.x, right.y, right.width, right.height);
    ctx.restore();
  }

  renderRibbons(ctx, behind, { state }) {
    const { ribbons } = this.settings;
    this.tabs.forEach((tab, index) => {
      const ribbon = this.ribbonRect(index);
      const tail = ribbon.x + ribbon.width;
      if (!behind) TouchTargets.add(ribbon);
      ctx.save();
      if (behind) {
        ctx.fillStyle = ribbons.shadow;
        ctx.fillRect(ribbon.x, ribbon.y + 3, ribbon.width - ribbons.notch, ribbon.height);
        ctx.restore();
        return;
      }
      ctx.fillStyle = tab.look.ribbonColor;
      ctx.beginPath();
      ctx.moveTo(ribbon.x, ribbon.y);
      ctx.lineTo(tail, ribbon.y);
      ctx.lineTo(tail - ribbons.notch, ribbon.y + ribbon.height / 2);
      ctx.lineTo(tail, ribbon.y + ribbon.height);
      ctx.lineTo(ribbon.x, ribbon.y + ribbon.height);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.translate(ribbon.x + ribbons.inset + (ribbon.width - ribbons.inset - ribbons.notch) / 2, ribbon.y + ribbon.height / 2);
      GlyphRenderer.draw(ctx, tab.look.icon, ribbons.iconSize / 2, { color: ribbons.iconColor, lineWidth: ribbons.iconLineWidth });
      ctx.restore();
      if (tab.definition.tab.hasNews?.(state.game.run)) this.renderNews(ctx, tail - ribbons.notch, ribbon.y);
    });
  }

  renderNews(ctx, x, y) {
    const { radius, color, outline } = this.settings.ribbons.news;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y + 3, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  renderRibbonLabel(ctx, index) {
    const { label } = this.settings.ribbons;
    const ribbon = this.ribbonRect(index);
    const value = this.tabs[index].label;
    ctx.save();
    ctx.font = `bold ${label.size}px ${this.settings.font}`;
    const width = ctx.measureText(value).width + label.paddingX * 2;
    const x = ribbon.x - label.gap - width;
    const y = ribbon.y + (ribbon.height - label.height) / 2;
    ctx.fillStyle = label.background;
    ctx.strokeStyle = label.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, width, label.height, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = label.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x + width / 2, y + label.height / 2 + 1);
    ctx.restore();
  }
}
