import { CHARACTER_TEXT } from '../../data/characterText.js';
import { CHARACTER_TABS } from '../../data/characterTabs.js';
import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { BookPages } from '../../systems/BookPages.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { LevelSystem } from '../../systems/LevelSystem.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Backdrop } from '../Backdrop.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { CloseButton } from './CloseButton.js';
import { CrystalBar } from './CrystalBar.js';
import { HeroFigure } from './HeroFigure.js';
import { PageList } from './PageList.js';

const NEWS = {
  level: (player) => LevelSystem.canAffordLevel(player),
  class: (player) => ClassSystem.hasUpgrade(player),
};

export class CharacterScreen {
  static lastId = null;

  constructor(tabs = CHARACTER_TABS) {
    this.pages = tabs.map((definition) => new definition.tab(definition));
    this.tabs = this.pages;
    this.activeIndex = 0;
    this.phase = 'closed';
    this.time = 0;
    this.shown = 0;
    this.figureShare = 1;
    this.list = new PageList();
    this.crystals = new CrystalBar();
    this.figure = new HeroFigure();
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.placeClose();
    this.seenPath = null;
    this.openedAtLevel = 0;
    this.seenLevel = 0;
  }

  get settings() {
    return CONFIG.characterScreen;
  }

  get view() {
    return CHARACTER_VIEW;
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

  get panelRect() {
    const { top, bottom } = this.view.panel;
    const width = this.activeTab.panelWidth ?? this.view.panel.width;
    return { x: this.right - width, y: top, width, height: CONFIG.canvas.height - top - bottom };
  }

  get contentRect() {
    const panel = this.panelRect;
    if (this.activeTab.ownPaper) return panel;
    const { x, y } = this.view.panel.padding;
    return { x: panel.x + x, y: panel.y + y, width: panel.width - x * 2, height: panel.height - y * 2 };
  }

  get place() {
    const from = this.list.right;
    const to = this.activeTab.hidesFigure ? this.right - this.view.panel.width : this.panelRect.x;
    return { x: (from + to) / 2, room: to - from };
  }

  get figureArea() {
    const { top, bottom } = this.view.panel;
    const { x, room } = this.place;
    return { x: x - room / 2, y: top, width: room, height: CONFIG.canvas.height - top - bottom };
  }

  get showsCrystals() {
    return this.indexOf(this.settings.classTabId) !== -1;
  }

  placeClose() {
    const { size, top } = this.view.close;
    Object.assign(this.closeButton, { x: this.right - size, y: top, width: size, height: size });
  }

  open(context) {
    if (this.phase === 'open' || this.phase === 'opening') return;
    this.phase = 'opening';
    this.time = 0;
    this.shown = 0;
    this.placeClose();
    this.tabs = this.pages.filter(({ definition }) => BookPages.isOpen(definition, context.state.game.run, context.player));
    this.tabs.forEach((tab) => { tab.look = tab.definition.looks?.[context.player.classDef.id] ?? tab.definition; });
    this.selectTab(this.startingIndex(context));
    this.tabs.forEach((tab) => tab.onOpen(context));
    this.crystals.clear();
    this.figure.reset(context.player);
    this.figure.stand(this.place);
    this.figureShare = this.activeTab.hidesFigure ? 0 : 1;
    this.openedAtLevel = context.player.level;
    this.seenLevel = context.player.level;
    this.seenPath = context.player.path;
    UiSounds.emit(this.settings.screen.open.sound);
  }

  close() {
    if (this.phase !== 'open' && this.phase !== 'opening') return;
    this.phase = 'closing';
    this.time = 0;
    UiSounds.emit(this.settings.screen.close.sound);
  }

  onLevelPage() {
    return this.phase === 'open' && this.activeTab.definition.id === this.settings.levelTabId;
  }

  guideRect(name) {
    return this.onLevelPage() ? this.activeTab.guideRects()?.[name] ?? null : null;
  }

  levelsGained(player) {
    return player.level - this.openedAtLevel;
  }

  indexOf(id) {
    return this.tabs.findIndex((tab) => tab.definition.id === id);
  }

  isFresh(tab, { player, state }) {
    const { definition } = tab;
    return NEWS[definition.id]?.(player) ?? definition.tab.hasNews?.(state.game.run) ?? false;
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
    this.shown = 0;
    CharacterScreen.lastId = this.activeTab.definition.id;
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
    if (input.wasPressed('Escape') || input.wasPressed(this.settings.key) || this.closeButton.isClicked(input)) {
      this.close();
      return;
    }
    if (this.phase !== 'open') return;
    this.shown += realDt;
    this.figure.walk(this.place, realDt);
    this.figureShare = Math.max(0, Math.min(1, this.figureShare + (this.activeTab.hidesFigure ? -1 : 1) * this.view.scroll.fade * realDt));
    if (this.activeTab.hidesFigure) this.figure.hoveredCharacter = false;
    else this.figure.update(realDt, input, { ...context, previewId: this.activeTab.previewId?.() ?? null }, this.figureArea);
    if (this.showsCrystals) this.crystals.update(input, this.closeButton.x);
    if (this.choosePage(input, context)) return;
    this.activeTab.update(input, this.contentRect, context, realDt);
    if (context.player.level > this.seenLevel || context.player.path !== this.seenPath) this.figure.celebrate();
    this.seenPath = context.player.path;
    this.seenLevel = context.player.level;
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
    if (this.phase !== 'open') return false;
    return this.list.hovered !== null || this.figure.hoveredCharacter || this.crystals.hovered !== null || this.activeTab.isHovering(mouse);
  }

  render(ctx, context) {
    if (!this.active) return;
    const share = this.progress();
    const away = (1 - share) * this.view.slide;
    TouchTargets.clear();
    ctx.save();
    ctx.globalAlpha = share;
    Backdrop.render(ctx, 'page');
    this.renderFigure(ctx, context);
    this.shift(ctx, -away, () => {
      this.renderTitle(ctx, context);
      this.list.render(ctx, this.tabs, { active: this.activeIndex, fresh: (tab) => this.isFresh(tab, context) });
    });
    this.shift(ctx, away, () => this.renderPanel(ctx, context));
    if (this.showsCrystals) this.crystals.render(ctx, this.closeButton.x, context);
    this.closeButton.render(ctx, context.mouse);
    if (this.showsCrystals) this.crystals.renderDetails(ctx, this.closeButton.x, context);
    ctx.restore();
  }

  renderFigure(ctx, context) {
    if (this.figureShare === 0) return;
    ctx.save();
    ctx.globalAlpha *= this.figureShare;
    this.figure.render(ctx, context);
    ctx.restore();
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

  renderTitle(ctx, { player, state }) {
    const { title, margin } = this.view;
    const { note } = title;
    const x = ScreenFit.edge + margin;
    const { simpleMode } = state.game.tutorialProgress;
    const difficulty = CONFIG.difficulty.levels[player.difficulty - 1]?.name ?? '';
    this.write(ctx, player.className, x, title, { bold: true, width: title.width });
    this.write(ctx, TutorialText.pick(CHARACTER_TEXT.level, simpleMode, { level: player.level, cap: player.levelCap, difficulty }), x, { ...title, ...note }, { width: title.width });
  }

  write(ctx, value, x, { y, size, line, color, outline }, { bold = false, width }) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.lineWidth = line;
    ctx.fillStyle = color;
    ctx.font = TextFit.font(size, { bold, family: this.settings.font });
    ctx.strokeText(value, x, y, width);
    ctx.fillText(value, x, y, width);
    ctx.restore();
  }
}
