import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { CLASS_SELECT_TEXT, MENU_TEXT } from '../data/menuText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from '../ui/Button.js';
import { CardPager } from '../ui/CardPager.js';
import { ClassCard } from '../ui/ClassCard.js';
import { PhoneShelf } from '../ui/PhoneShelf.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { UiSounds } from '../ui/UiSounds.js';
import { Choice } from '../ui/settings/Choice.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class ClassSelectState extends State {
  constructor(game) {
    super(game);
    const { width, height, y } = CONFIG.menus.classSelect.card;
    this.groups = Object.fromEntries(CLASS_SELECT_TEXT.groups.map(({ value }) => {
      const cards = CLASSES.filter(({ group }) => group === value).map((classDef) => new ClassCard(classDef, 0, y, width, height));
      return [value, { cards, pager: new CardPager(cards, CONFIG.menus.classSelect) }];
    }));
    this.group = CLASS_SELECT_TEXT.groups[0].value;
    this.filter = new Choice({ options: CLASS_SELECT_TEXT.groups });
    this.filter.place(this.filterBox);
    this.backButton = new Button({ ...CONFIG.menus.backButton, x: ScreenFit.edge + CONFIG.menus.backButton.x, label: '', quiet: true, sound: null });
    this.slot = null;
    const { perPage } = CONFIG.menus.classSelect.pager;
    this.shelf = new PhoneShelf('classes');
    this.shelf.fit(this.cards, { across: perPage * width + (perPage - 1) * CONFIG.menus.classSelect.card.gap });
  }

  get cards() {
    return this.groups[this.group].cards;
  }

  get pager() {
    return this.groups[this.group].pager;
  }

  get filterBox() {
    const { width, height, y, right } = CONFIG.menus.classSelect.filter;
    return { x: right === null ? ScreenFit.middle - width / 2 : ScreenFit.right - right - width, y, width, height };
  }

  showGroup(group) {
    this.group = group;
    this.shelf.open();
  }

  get backdrop() {
    return 'page';
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  enter({ slot = null } = {}) {
    this.shelf.open();
    this.slot = slot;
  }

  update() {
    const { input } = this.game;
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
      UiSounds.emit('uiBack');
      if (this.slot) this.game.changeState('SlotSelect', { mode: 'load' });
      else this.game.changeState('Menu');
      return;
    }
    this.game.setPointer(this.backButton.isHovered(input.mouse) || this.filter.contains(input.mouse) || this.pager.isHovering(input.mouse) || this.cards.some((card) => card.contains(this.shelf.mouse(input.mouse))));
    if (this.filter.contains(input.mouse) && input.wasPressed('Mouse0') !== null) {
      this.filter.handleInput(input, this.group, (group) => this.showGroup(group));
      return;
    }
    if (this.pager.update(input)) return;
    const shelfInput = this.shelf.input(input);
    const chosen = this.cards.find((card) => card.isClicked(shelfInput));
    if (!chosen) return;
    if (this.pager.isOpen(chosen)) this.choose(chosen.classDef.id);
    else if (this.pager.turn(this.pager.sideOf(chosen))) UiSounds.emit('pageTurn');
  }

  choose(classId) {
    UiSounds.emit('uiConfirm');
    if (this.slot) this.game.changeState('NameJourney', { classId, slot: this.slot });
    else this.game.changeState('SlotSelect', { mode: 'new', classId });
  }

  updateRealtime(realDt) {
    this.pager.updateRealtime(realDt);
    this.shelf.update(realDt);
    const mouse = this.shelf.mouse(this.game.input.mouse);
    this.cards.forEach((card) => card.update(realDt, mouse));
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const simple = this.game.tutorialProgress.simpleMode;
    if (!PhoneSizes.on) ThemePanel.heading(ctx, TutorialText.pick(CLASS_SELECT_TEXT.title, simple), CONFIG.menus.classSelect.titleY, TutorialText.pick(CLASS_SELECT_TEXT.subtitle, simple));
    this.shelf.render(ctx, mouse, (point) => this.pager.renderCards(ctx, (card) => card.render(ctx, point, simple)));
    this.pager.render(ctx, mouse);
    this.filter.draw(ctx, this.filterBox, { value: this.group, mouse, simple, fontSize: CONFIG.menus.classSelect.filter.fontSize });
    this.backButton.label = TutorialText.pick(MENU_TEXT.back, simple);
    this.backButton.render(ctx, mouse);
  }
}
