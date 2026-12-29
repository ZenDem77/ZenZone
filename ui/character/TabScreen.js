import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { BookPages } from '../../systems/BookPages.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { Backdrop } from '../Backdrop.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { CloseButton } from './CloseButton.js';
import { PageList } from './PageList.js';

export class TabScreen {
  constructor(tabs) {
    this.pages = tabs.map((definition) => new definition.tab(definition));
    this.tabs = this.pages;
    this.activeIndex = 0;
    this.phase = 'closed';
    this.time = 0;
    this.shown = 0;
    this.list = new PageList();
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.placeClose();
  }

  get settings() {
    return CONFIG.characterScreen;
  }

  get key() {
    return this.settings.key;
  }

  get view() {
    return CHARACTER_VIEW;
  }

  get sounds() {
    const { open, close } = this.settings.screen;
    return { open: open.sound, close: close.sound };
  }

  get active() {
    return this.phase !== 'closed';
  }

  get activeTab() {
    return this.tabs[this.activeIndex];
  }

  get right() {
    return ScreenFit.right - this.view.margin;
  }

  placeClose() {
    const { size, top } = this.view.close;
    Object.assign(this.closeButton, { x: this.right - size, y: top, width: size, height: size });
  }

  open(context) {
    if (this.phase === 'open' || this.phase === 'opening') return;
    this.phase = 'opening';
    this.time = 0;
    this.placeClose();
    this.tabs = this.pages.filter(({ definition }) => BookPages.isOpen(definition, context.state.game.run, context.player));
    this.tabs.forEach((tab) => { tab.look = tab.definition.looks?.[context.player.classDef.id] ?? tab.definition; });
    this.selectTab(this.startingIndex(context));
    this.tabs.forEach((tab) => tab.onOpen(context));
    this.prepare(context);
    UiSounds.emit(this.sounds.open);
  }

  prepare() {}

  close() {
    if (this.phase !== 'open' && this.phase !== 'opening') return;
    this.phase = 'closing';
    this.time = 0;
    UiSounds.emit(this.sounds.close);
  }

  indexOf(id) {
    return this.tabs.findIndex((tab) => tab.definition.id === id);
  }

  isFresh() {
    return false;
  }

  startingIndex() {
    return 0;
  }

  selectTab(index) {
    this.activeIndex = index;
    this.shown = 0;
  }

  turnTo(index, context) {
    this.selectTab(index);
    this.activeTab.onOpen(context);
    UiSounds.emit('uiPress');
  }

  progress() {
    const { open, close } = this.settings;
    if (this.phase === 'opening') return Math.min(1, this.time / open.duration);
    if (this.phase === 'closing') return 1 - Math.min(1, this.time / close.duration);
    return this.phase === 'open' ? 1 : 0;
  }

  update(realDt, input, context) {
    this.time += realDt;
    if (this.phase === 'opening' && this.time >= this.settings.open.duration) this.phase = 'open';
    if (this.phase === 'closing') {
      if (this.time >= this.settings.close.duration) this.phase = 'closed';
      return;
    }
    if (input.wasPressed('Escape') || input.wasPressed(this.key) || this.closeButton.isClicked(input)) {
      this.close();
      return;
    }
    if (this.phase !== 'open') return;
    this.shown += realDt;
    this.live(realDt, input, context);
  }

  live(realDt, input, context) {
    if (!this.choosePage(input, context)) this.activeTab.update(input, this.contentRect, context, realDt);
  }

  choosePage(input, context) {
    const index = this.list.at(input.mouse, this.tabs.length);
    this.list.hovered = index === this.activeIndex ? null : index;
    if (this.list.hovered === null) return false;
    UiSounds.hover(`page-${index}`);
    if (!input.wasPressed('Mouse0')) return false;
    this.turnTo(index, context);
    return true;
  }

  tabRect(index) {
    return this.list.rect(index);
  }

  isHovering(mouse) {
    if (this.closeButton.contains(mouse)) return true;
    return this.phase === 'open' && (this.list.hovered !== null || this.activeTab.isHovering(mouse));
  }

  render(ctx, context) {
    if (!this.active) return;
    const share = this.progress();
    const away = (1 - share) * this.view.slide;
    TouchTargets.clear();
    ctx.save();
    ctx.globalAlpha = share;
    Backdrop.render(ctx, 'page');
    this.renderMiddle(ctx, context);
    this.shift(ctx, -away, () => {
      this.renderTitle(ctx, context);
      this.list.render(ctx, this.tabs, { active: this.activeIndex, fresh: (tab) => this.isFresh(tab, context) });
    });
    this.shift(ctx, away, () => this.renderPanel(ctx, context));
    this.renderTop(ctx, context);
    ctx.restore();
  }

  renderMiddle() {}

  renderTitle() {}

  renderTop(ctx, { mouse }) {
    this.closeButton.render(ctx, mouse);
  }

  shift(ctx, x, draw) {
    ctx.save();
    ctx.translate(x, 0);
    draw();
    ctx.restore();
  }

  renderPanel(ctx, context) {
    const turned = Math.min(1, this.shown / this.view.turn);
    const { x, y, width, height } = this.panelRect;
    const { activeTab } = this;
    if (!activeTab.ownPaper) ThemePanel.board(ctx, x, y, width, height);
    ctx.save();
    ctx.globalAlpha *= turned;
    ctx.translate((1 - turned) * this.view.slide, 0);
    activeTab.render(ctx, this.contentRect, context);
    ctx.restore();
  }
}
