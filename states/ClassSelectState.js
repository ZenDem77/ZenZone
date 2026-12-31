import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { CLASSES, getClass } from '../data/classes.js';
import { CLASS_VIEW, MENU_LAYOUT } from '../data/menuScreens.js';
import { CLASS_SELECT_TEXT } from '../data/menuText.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from '../ui/Button.js';
import { ScreenTitle } from '../ui/ScreenTitle.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { UiSounds } from '../ui/UiSounds.js';
import { CloseButton } from '../ui/character/CloseButton.js';
import { ClassAbout } from '../ui/menu/ClassAbout.js';
import { ClassFigure } from '../ui/menu/ClassFigure.js';
import { ClassList } from '../ui/menu/ClassList.js';
import { ClassUpgrades } from '../ui/menu/ClassUpgrades.js';
import { Entrance } from '../ui/menu/Entrance.js';
import { MenuKeys } from '../ui/menu/MenuKeys.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';
import { Choice } from '../ui/settings/Choice.js';

export class ClassSelectState extends State {
  constructor(game) {
    super(game);
    this.players = new Map(CLASSES.map((classDef) => [classDef.id, new classDef.entity(classDef, 0, 0)]));
    this.list = new ClassList();
    this.figure = new ClassFigure();
    this.panels = { about: new ClassAbout(), upgrades: new ClassUpgrades() };
    this.filter = new Choice({ options: CLASS_SELECT_TEXT.groups });
    this.tabs = new Choice({ options: CLASS_SELECT_TEXT.tabs });
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.chooseButton = new Button({ ...MenuLayout.action, label: '', fontSize: MENU_LAYOUT.action.fontSize, sound: null });
    this.opening = new Entrance();
    this.turning = new Entrance();
    this.tab = CLASS_SELECT_TEXT.tabs[0].value;
    this.slot = null;
    this.order = ClassSelectState.order();
    [this.classDef] = this.order;
  }

  static order() {
    const shown = ClassSystem.shown();
    return CLASS_SELECT_TEXT.groups.flatMap(({ value }) => shown.filter(({ group }) => group === value));
  }

  get backdrop() {
    return 'page';
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  get group() {
    return this.classDef.group;
  }

  get classes() {
    return this.order.filter(({ group }) => group === this.group);
  }

  get player() {
    return this.players.get(this.classDef.id);
  }

  get panel() {
    return this.panels[this.tab];
  }

  get context() {
    return { classDef: this.classDef, player: this.player, previewId: this.panel.previewId?.() ?? null, state: this };
  }

  get filterBox() {
    const { top, height } = CLASS_VIEW.filter;
    return { x: MenuLayout.left, y: top, width: CLASS_VIEW.list.width, height };
  }

  get tabsBox() {
    const { top, height, gap } = CLASS_VIEW.tabs;
    const { x } = MenuLayout.action;
    return { x, y: top, width: MenuLayout.close.x - gap - x, height };
  }

  get place() {
    return MenuLayout.between(this.list.right);
  }

  enter({ slot = null, classId = null } = {}) {
    this.slot = slot;
    this.order = ClassSelectState.order();
    this.tab = CLASS_SELECT_TEXT.tabs[0].value;
    Object.assign(this.closeButton, MenuLayout.close);
    Object.assign(this.chooseButton, MenuLayout.action);
    this.filter.place(this.filterBox);
    this.tabs.place(this.tabsBox);
    this.figure.stand(this.place);
    this.panels.about.onOpen();
    this.opening.start();
    this.select(classId ? getClass(classId) : this.order[0]);
  }

  select(classDef) {
    this.classDef = classDef;
    this.panels.upgrades.onOpen();
    this.figure.show(this.player);
    this.turning.start();
  }

  showGroup(group) {
    this.select(this.order.find((classDef) => classDef.group === group));
  }

  showTab(tab) {
    this.tab = tab;
    this.panels.upgrades.onOpen();
    this.turning.start();
  }

  step(by) {
    const next = this.order[this.order.indexOf(this.classDef) + by];
    if (!next) return;
    UiSounds.emit('uiTick');
    this.select(next);
  }

  update() {
    const { input } = this.game;
    const { mouse } = input;
    if (this.closeButton.isClicked(input) || input.wasPressed('Escape')) {
      this.leave();
      return;
    }
    if (this.chooseButton.isClicked(input) || input.wasPressed('Enter')) {
      this.choose();
      return;
    }
    const by = MenuKeys.step(input);
    if (by !== 0) this.step(by);
    this.filter.handleInput(input, this.group, (group) => this.showGroup(group));
    this.tabs.handleInput(input, this.tab, (tab) => this.showTab(tab));
    const under = this.list.at(mouse, this.classes);
    if (under && under !== this.classDef && input.wasPressed('Mouse0')) {
      UiSounds.emit('uiTick');
      this.select(under);
    }
    this.panel.update(input, MenuLayout.content, this.context, this.game.step);
    this.figure.update(this.game.step, input, this.context, MenuLayout.columnArea(this.place));
    this.game.setPointer(this.isHovering(mouse));
  }

  isHovering(mouse) {
    const buttons = [this.closeButton, this.chooseButton].some((button) => button.isHovered(mouse));
    return buttons || this.filter.contains(mouse) || this.tabs.contains(mouse) || this.list.at(mouse, this.classes) !== null || this.figure.hoveredCharacter || this.panel.isHovering(mouse);
  }

  leave() {
    UiSounds.emit('uiBack');
    if (this.slot) this.game.changeState('SlotSelect', { mode: 'load', slot: this.slot });
    else this.game.changeState('Menu');
  }

  choose() {
    const { slot, classDef: { id: classId } } = this;
    UiSounds.emit('uiConfirm');
    if (slot) this.game.changeState('NameJourney', { classId, slot });
    else this.game.changeState('SlotSelect', { mode: 'new', classId });
  }

  updateRealtime(realDt) {
    this.opening.update(realDt);
    this.turning.update(realDt);
    this.list.update(realDt, this.game.input.mouse, this.classes, this.classDef);
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { simpleMode: simple } = this.game.tutorialProgress;
    const { context } = this;
    this.figure.render(ctx, context);
    this.opening.render(ctx, -1, () => {
      ScreenTitle.render(ctx, TutorialText.pick(CLASS_SELECT_TEXT.title, simple));
      this.filter.draw(ctx, this.filterBox, { value: this.group, mouse, simple, fontSize: CLASS_VIEW.filter.fontSize });
      this.list.render(ctx, this.classes, this.classDef);
    });
    this.opening.render(ctx, 1, () => this.renderPanel(ctx, mouse, simple, context));
    this.closeButton.render(ctx, mouse);
  }

  renderPanel(ctx, mouse, simple, context) {
    const { x, y, width, height } = MenuLayout.panel;
    ThemePanel.board(ctx, x, y, width, height);
    this.tabs.draw(ctx, this.tabsBox, { value: this.tab, mouse, simple, fontSize: CLASS_VIEW.tabs.fontSize });
    this.turning.render(ctx, 1, () => this.panel.render(ctx, MenuLayout.content, context));
    this.chooseButton.label = TutorialText.pick(CLASS_SELECT_TEXT.choose, simple, { name: this.classDef.name });
    this.chooseButton.render(ctx, mouse);
  }
}
