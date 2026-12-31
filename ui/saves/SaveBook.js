import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { MENU_LAYOUT, SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { SAVE_TABS } from '../../data/saveTabs.js';
import { BookPages } from '../../systems/BookPages.js';
import { PageList } from '../character/PageList.js';
import { Entrance } from '../menu/Entrance.js';
import { MenuLayout } from '../menu/MenuLayout.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';

export class SaveBook {
  constructor() {
    this.pages = SAVE_TABS.map((definition) => new definition.tab(definition));
    this.tabs = this.pages;
    this.activeIndex = 0;
    this.list = new PageList(SAVE_BOOK_VIEW.list);
    this.turning = new Entrance();
  }

  get activeTab() {
    return this.tabs[this.activeIndex];
  }

  get wide() {
    return Boolean(this.activeTab.hidesFigure);
  }

  get panel() {
    if (!this.wide) return MenuLayout.panel;
    const { top, bottom } = CHARACTER_VIEW.panel;
    const { panelWidth: width } = this.activeTab;
    return { x: MenuLayout.right - width, y: top, width, height: CONFIG.canvas.height - top - bottom };
  }

  get content() {
    const { x, y, width, height } = this.panel;
    const { padding } = MENU_LAYOUT.panel;
    return { x: x + padding.x, y: y + padding.y, width: width - padding.x * 2, height: height - padding.y * 2 };
  }

  open({ player, state }) {
    this.tabs = this.pages.filter(({ definition }) => BookPages.isOpen(definition, state.game.run, player));
    this.tabs.forEach((tab) => {
      tab.look = tab.definition.looks?.[player.classDef.id] ?? tab.definition;
      tab.onOpen({ player, state });
    });
    this.selectTab(0);
  }

  indexOf(id) {
    return this.tabs.findIndex((tab) => tab.definition.id === id);
  }

  tabRect(index) {
    return this.list.rect(index);
  }

  selectTab(index) {
    this.activeIndex = index;
    this.turning.start();
  }

  step(by) {
    const next = this.activeIndex + by;
    if (next < 0 || next >= this.tabs.length) return;
    UiSounds.emit('uiPress');
    this.selectTab(next);
  }

  turn(across, down) {
    if (across !== 0 && this.activeTab.turn?.(across)) return;
    if (across + down !== 0) this.step(across || down);
  }

  update(realDt, input, context) {
    const index = this.list.at(input.mouse, this.tabs.length);
    this.list.hovered = index === this.activeIndex ? null : index;
    if (this.list.hovered !== null) {
      UiSounds.hover(`page-${index}`);
      if (input.wasPressed('Mouse0')) {
        UiSounds.emit('uiPress');
        this.selectTab(index);
      }
      return;
    }
    this.activeTab.update(input, this.content, context, realDt);
  }

  updateRealtime(realDt) {
    this.turning.update(realDt);
  }

  isHovering(mouse) {
    return this.list.hovered !== null || this.activeTab.isHovering(mouse);
  }

  renderList(ctx) {
    this.list.render(ctx, this.tabs, { active: this.activeIndex, fresh: () => false });
  }

  renderPanel(ctx, context) {
    const { x, y, width, height } = this.panel;
    ThemePanel.board(ctx, x, y, width, height);
    this.turning.render(ctx, 1, () => this.activeTab.render(ctx, this.content, context));
  }
}
