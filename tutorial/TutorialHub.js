import { CHARACTER_VIEW } from '../data/characterScreen.js';
import { CLASSES, getClass } from '../data/classes.js';
import { LESSON_VIEW } from '../data/lessonView.js';
import { MENU_LAYOUT } from '../data/menuScreens.js';
import { TUTORIAL_GROUPS, TUTORIAL_UI } from '../data/tutorial.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { Backdrop } from '../ui/Backdrop.js';
import { Button } from '../ui/Button.js';
import { ScreenTitle } from '../ui/ScreenTitle.js';
import { SwitchButton } from '../ui/SwitchButton.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { UiSounds } from '../ui/UiSounds.js';
import { CloseButton } from '../ui/character/CloseButton.js';
import { PageList } from '../ui/character/PageList.js';
import { ArrowButton } from '../ui/menu/ArrowButton.js';
import { Entrance } from '../ui/menu/Entrance.js';
import { MenuFigure } from '../ui/menu/MenuFigure.js';
import { MenuKeys } from '../ui/menu/MenuKeys.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';
import { GlossaryPage } from './GlossaryPage.js';
import { LessonPage } from './LessonPage.js';
import { TutorialText } from './TutorialText.js';

const OFFERED = CLASSES.filter(({ ownGuide }) => !ownGuide).map(({ id }) => id);

export class TutorialHub {
  constructor(progress) {
    this.progress = progress;
    this.classId = OFFERED[0];
    this.allowClassChange = true;
    this.players = new Map();
    this.pages = [...TUTORIAL_GROUPS.map((group) => new LessonPage(group, progress)), new GlossaryPage(progress)];
    this.page = this.pages[0];
    this.list = new PageList();
    this.figure = new MenuFigure();
    this.opening = new Entrance();
    this.turning = new Entrance();
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.startButton = new Button({ x: 0, y: 0, width: 0, height: 0, label: '', fontSize: MENU_LAYOUT.action.fontSize, sound: 'uiConfirm' });
    this.simpleButton = new SwitchButton({ x: 0, y: 0, ...LESSON_VIEW.simple, label: '' });
    this.classArrows = [-1, 1].map((side) => new ArrowButton(side, { sound: 'uiToggle' }));
    this.place();
  }

  get simple() {
    return this.progress.simpleMode;
  }

  get player() {
    const { players, classId } = this;
    const classDef = getClass(classId);
    if (!players.has(classId)) players.set(classId, new classDef.entity(classDef, 0, 0));
    return players.get(classId);
  }

  get middle() {
    return MenuLayout.between(this.list.right);
  }

  get teaches() {
    return this.page instanceof LessonPage;
  }

  get picksClass() {
    return this.teaches && this.allowClassChange;
  }

  get nextId() {
    return this.pages.map((page) => page.next?.(this.classId)).find(Boolean)?.id ?? null;
  }

  context(mouse = null) {
    return { classId: this.classId, nextId: this.nextId, place: this.middle, values: TutorialText.values(getClass(this.classId)), mouse };
  }

  get buttons() {
    return [this.closeButton, this.simpleButton, ...(this.teaches ? [this.startButton] : []), ...(this.picksClass ? this.classArrows : [])];
  }

  place() {
    const { action, close } = MenuLayout;
    const { y, reach } = LESSON_VIEW.classPick;
    const { x } = this.middle;
    Object.assign(this.closeButton, close);
    Object.assign(this.startButton, action);
    Object.assign(this.simpleButton, { x: MenuLayout.left, y: action.y });
    this.classArrows.forEach((arrow) => Object.assign(arrow, { x: x + arrow.side * reach - arrow.width / 2, y }));
    this.figure.stand(this.middle);
  }

  open({ classId = null, allowClassChange = true } = {}) {
    if (classId) this.classId = classId;
    this.allowClassChange = allowClassChange;
    this.place();
    this.pages.forEach((page) => page.onOpen(this.context()));
    this.page = this.pages.find((page) => page.next?.(this.classId)) ?? this.pages[0];
    this.figure.show(this.player);
    this.opening.start();
    this.turning.start();
  }

  showPage(id) {
    const page = this.pages.find(({ definition }) => definition.id === id);
    if (page === this.page) return;
    this.page = page;
    page.onOpen(this.context());
    this.turning.start();
  }

  turnTo(index) {
    const page = this.pages[index];
    if (!page || page === this.page) return;
    UiSounds.emit('uiPress');
    this.showPage(page.definition.id);
  }

  changeClass(side) {
    this.classId = OFFERED[(OFFERED.indexOf(this.classId) + side + OFFERED.length) % OFFERED.length];
    this.figure.show(this.player);
  }

  isHovering(mouse) {
    return this.list.hovered !== null || this.page.isHovering(mouse) || this.buttons.some((button) => button.isHovered(mouse)) || (this.teaches && this.figure.hoveredCharacter === true);
  }

  update(realDt, input) {
    this.opening.update(realDt);
    this.turning.update(realDt);
    if (this.teaches) this.figure.update(realDt, input, { player: this.player }, MenuLayout.columnArea(this.middle));
    if (input.wasPressed('Escape') || this.closeButton.isClicked(input)) {
      UiSounds.emit('uiClose');
      return { type: 'close' };
    }
    if (this.simpleButton.isClicked(input)) this.progress.setSimpleMode(!this.simple);
    const arrow = this.picksClass && this.classArrows.find((button) => button.isClicked(input));
    if (arrow) this.changeClass(arrow.side);
    if (this.starts(input)) return this.page.act(this.context());
    if (!this.choosePage(input) && !this.useKeys(input)) this.page.update(input, MenuLayout.content, this.context());
    return null;
  }

  starts(input) {
    if (!this.teaches) return false;
    this.startButton.enabled = this.page.action(this.context()).enabled;
    return this.startButton.isClicked(input) ? this.startButton.enabled : input.wasPressed('Enter') !== null && this.startButton.enabled;
  }

  choosePage(input) {
    const index = this.list.at(input.mouse, this.pages.length);
    this.list.hovered = index === this.pages.indexOf(this.page) ? null : index;
    if (this.list.hovered === null) return false;
    UiSounds.hover(`lessons-${index}`);
    if (!input.wasPressed('Mouse0')) return false;
    this.turnTo(index);
    return true;
  }

  useKeys(input) {
    const across = MenuKeys.across(input);
    const down = MenuKeys.down(input);
    if (across !== 0 && !this.page.turn(across)) this.turnTo(this.pages.indexOf(this.page) + across);
    else if (down !== 0) this.page.step(down, this.context());
    return across !== 0 || down !== 0;
  }

  render(ctx, mouse) {
    const { simple, opening, turning } = this;
    const { x, y, width, height } = MenuLayout.panel;
    const context = this.context(mouse);
    TouchTargets.clear();
    ctx.save();
    Backdrop.render(ctx, 'page');
    if (this.teaches) this.renderClass(ctx, mouse);
    else turning.render(ctx, 0, () => this.page.renderStage(ctx, context));
    opening.render(ctx, -1, () => {
      ScreenTitle.render(ctx, TutorialText.pick(TUTORIAL_UI.hubTitle, simple), TutorialText.pick(TUTORIAL_UI.hubSubtitle, simple));
      this.list.render(ctx, this.pages, { active: this.pages.indexOf(this.page), fresh: () => false });
      Object.assign(this.simpleButton, { label: TutorialText.pick(TUTORIAL_UI.simpleMode, simple), on: simple });
      this.simpleButton.render(ctx, mouse);
    });
    opening.render(ctx, 1, () => {
      ThemePanel.board(ctx, x, y, width, height);
      turning.render(ctx, 1, () => this.page.render(ctx, MenuLayout.content, context));
    });
    if (this.teaches) {
      Object.assign(this.startButton, this.page.action(context));
      this.startButton.render(ctx, mouse);
    }
    this.closeButton.render(ctx, mouse);
    ctx.restore();
  }

  renderClass(ctx, mouse) {
    const { name, nameY, reach } = LESSON_VIEW.classPick;
    this.figure.render(ctx, { player: this.player });
    ScreenTitle.write(ctx, getClass(this.classId).name, this.middle.x, { ...CHARACTER_VIEW.title, y: nameY, size: name }, { bold: true, width: reach * 2 - this.classArrows[0].width, align: 'center' });
    if (this.picksClass) this.classArrows.forEach((arrow) => arrow.render(ctx, mouse));
  }
}
