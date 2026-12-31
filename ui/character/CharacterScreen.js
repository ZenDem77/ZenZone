import { CHARACTER_TEXT } from '../../data/characterText.js';
import { CHARACTER_TABS } from '../../data/characterTabs.js';
import { CONFIG } from '../../data/config.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { LevelSystem } from '../../systems/LevelSystem.js';
import { SkillNews } from '../../systems/SkillNews.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { ScreenTitle } from '../ScreenTitle.js';
import { CrystalBar } from './CrystalBar.js';
import { HeroFigure } from './HeroFigure.js';
import { TabScreen } from './TabScreen.js';

const NEWS = {
  level: (player) => LevelSystem.canAffordLevel(player),
  class: (player) => ClassSystem.hasUpgrade(player),
  skills: (player, { game }) => SkillNews.any(game.run ?? player, player),
};

export class CharacterScreen extends TabScreen {
  static lastId = null;

  constructor(tabs = CHARACTER_TABS) {
    super(tabs);
    this.figureShare = 1;
    this.crystals = new CrystalBar();
    this.figure = new HeroFigure();
    this.seenPath = null;
    this.openedAtLevel = 0;
    this.seenLevel = 0;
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

  prepare({ player }) {
    this.crystals.clear();
    this.figure.reset(player);
    this.figure.stand(this.place);
    this.figureShare = this.activeTab.hidesFigure ? 0 : 1;
    this.openedAtLevel = player.level;
    this.seenLevel = player.level;
    this.seenPath = player.path;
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

  isFresh(tab, { player, state }) {
    const { definition } = tab;
    return NEWS[definition.id]?.(player, state) ?? definition.tab.hasNews?.(state.game.run) ?? false;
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
    super.selectTab(index);
    CharacterScreen.lastId = this.activeTab.definition.id;
  }

  live(realDt, input, context) {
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

  isHovering(mouse) {
    return super.isHovering(mouse) || (this.phase === 'open' && (this.figure.hoveredCharacter || this.crystals.hovered !== null));
  }

  renderMiddle(ctx, context) {
    if (this.figureShare === 0) return;
    ctx.save();
    ctx.globalAlpha *= this.figureShare;
    this.figure.render(ctx, context);
    ctx.restore();
  }

  renderTop(ctx, context) {
    if (this.showsCrystals) this.crystals.render(ctx, this.closeButton.x, context);
    super.renderTop(ctx, context);
    if (this.showsCrystals) this.crystals.renderDetails(ctx, this.closeButton.x, context);
  }

  renderTitle(ctx, { player, state }) {
    const { simpleMode } = state.game.tutorialProgress;
    const difficulty = CONFIG.difficulty.levels[player.difficulty - 1]?.name ?? '';
    const { width, wideLift } = this.view.title;
    ScreenTitle.render(ctx, player.className, TutorialText.pick(CHARACTER_TEXT.level, simpleMode, { level: player.level, cap: player.levelCap, difficulty }), width, this.activeTab.hidesFigure ? wideLift : 0);
  }
}
