import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { MENU_LAYOUT, SAVES_VIEW } from '../data/menuScreens.js';
import { SAVE_TEXT } from '../data/menuText.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Backdrop } from '../ui/Backdrop.js';
import { Button } from '../ui/Button.js';
import { SaveSlotCard } from '../ui/SaveSlotCard.js';
import { ScreenTitle } from '../ui/ScreenTitle.js';
import { CloseButton } from '../ui/character/CloseButton.js';
import { Entrance } from '../ui/menu/Entrance.js';
import { MenuKeys } from '../ui/menu/MenuKeys.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';
import { DeletedPanel } from '../ui/saves/DeletedPanel.js';
import { DeletePrompt } from '../ui/saves/DeletePrompt.js';
import { UiSounds } from '../ui/UiSounds.js';

export class SlotSelectState extends State {
  constructor(game) {
    super(game);
    const { action } = MENU_LAYOUT;
    const { open, deleted } = SAVES_VIEW;
    this.cards = SaveSystem.slots.map((slot) => new SaveSlotCard(slot));
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.mainButton = new Button({ ...MenuLayout.action, label: '', fontSize: action.fontSize, sound: null });
    this.openButton = new Button({ ...MenuLayout.action, label: '', fontSize: open.fontSize, quiet: true, sound: 'uiOpen' });
    this.deletedButton = new Button({ ...MenuLayout.close, label: '', fontSize: deleted.fontSize, quiet: true, sound: 'uiOpen' });
    this.deletedPanel = new DeletedPanel();
    this.deletePrompt = new DeletePrompt();
    this.opening = new Entrance();
    this.deletedCount = 0;
    this.mode = 'load';
    this.classId = null;
    this.slot = SaveSystem.slots[0];
    this.now = 0;
  }

  get backdrop() {
    return 'page';
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  get simple() {
    return this.game.tutorialProgress.simpleMode;
  }

  get card() {
    return this.cards.find(({ slot }) => slot === this.slot);
  }

  get opensBook() {
    return this.mode === 'load' && this.card.data !== null;
  }

  get showsDeleted() {
    return this.mode === 'load' && this.deletedCount > 0;
  }

  get blocked() {
    return this.deletedPanel.active || this.deletePrompt.active;
  }

  get buttons() {
    return [this.closeButton, this.mainButton, ...(this.opensBook ? [this.openButton] : []), ...(this.showsDeleted ? [this.deletedButton] : [])];
  }

  get pointer() {
    return this.blocked ? { x: -1, y: -1 } : this.game.input.mouse;
  }

  enter({ mode, classId = null, slot = null }) {
    this.mode = mode;
    this.classId = classId;
    this.now = this.game.now();
    this.deletedPanel.active = false;
    this.deletePrompt.close();
    this.place();
    this.refresh();
    this.slot = slot ?? this.firstSlot();
    this.opening.start();
  }

  firstSlot() {
    const [first] = SaveSystem.slots;
    return (this.mode === 'new' ? SaveSystem.emptySlot() : SaveSystem.latestSlot()?.slot) ?? first;
  }

  place() {
    const { columns, gap, cards, deleted, open } = SAVES_VIEW;
    const { left, right, close, action } = MenuLayout;
    const width = Math.min(cards.most, (right - left - gap * (columns - 1)) / columns);
    const start = (left + right - width * columns - gap * (columns - 1)) / 2;
    this.cards.forEach((card, index) => card.place({ x: start + (index % columns) * (width + gap), y: cards.top + Math.floor(index / columns) * (cards.height + gap), width, height: cards.height }));
    Object.assign(this.closeButton, close);
    Object.assign(this.mainButton, action);
    Object.assign(this.openButton, { ...action, x: action.x - open.gap - open.width, width: open.width });
    Object.assign(this.deletedButton, { ...close, x: close.x - deleted.gap - deleted.width, width: deleted.width });
  }

  refresh() {
    this.cards.forEach((card) => card.show(SaveSystem.load(card.slot)));
    this.deletedCount = SaveSystem.deletedSaves().length;
  }

  updateDeleted(input) {
    const restored = this.deletedPanel.update(input);
    if (restored !== null) {
      this.refresh();
      if (this.cards.some(({ slot }) => slot === restored)) this.slot = restored;
    }
    this.game.setPointer(this.deletedPanel.active && this.deletedPanel.isHovering(input.mouse));
  }

  updateReplace(input) {
    this.game.setPointer(this.deletePrompt.isHovering(input.mouse));
    const action = this.deletePrompt.update(this.game.step, input);
    if (!action) return;
    this.deletePrompt.close();
    if (action !== 'delete') return;
    UiSounds.emit('uiConfirm');
    this.game.changeState('NameJourney', { classId: this.classId, slot: this.deletePrompt.slot });
  }

  update() {
    const { input } = this.game;
    if (this.deletedPanel.active) {
      this.updateDeleted(input);
      return;
    }
    if (this.deletePrompt.active) {
      this.updateReplace(input);
      return;
    }
    if (this.showsDeleted && this.deletedButton.isClicked(input)) {
      this.deletedPanel.open();
      return;
    }
    if (this.closeButton.isClicked(input) || input.wasPressed('Escape')) {
      this.leave();
      return;
    }
    if (this.opensBook && this.openButton.isClicked(input)) {
      this.game.changeState('SaveDetail', { slot: this.slot });
      return;
    }
    if (this.mainButton.isClicked(input) || input.wasPressed('Enter')) {
      this.confirm();
      return;
    }
    const card = this.cards.find((entry) => entry.isClicked(input));
    if (card) this.select(card.slot);
    else this.move(MenuKeys.across(input), MenuKeys.down(input));
    this.game.setPointer(this.buttons.some((button) => button.isHovered(input.mouse)) || this.cards.some((entry) => entry.contains(input.mouse)));
  }

  move(across, down) {
    const next = this.cards[this.cards.indexOf(this.card) + (across || down * SAVES_VIEW.columns)];
    if (next) this.select(next.slot);
  }

  select(slot) {
    if (slot === this.slot) return;
    this.slot = slot;
    UiSounds.emit('uiTick');
  }

  leave() {
    UiSounds.emit('uiBack');
    if (this.mode === 'new') this.game.changeState('ClassSelect', { classId: this.classId });
    else this.game.changeState('Menu');
  }

  confirm() {
    const { mode, slot, classId, card: { data } } = this;
    if (mode === 'new' && data) {
      this.deletePrompt.open({ slot, data, replaces: true });
      return;
    }
    UiSounds.emit('uiConfirm');
    if (mode === 'new') this.game.changeState('NameJourney', { classId, slot });
    else if (data) this.enterWorld(data);
    else this.game.changeState('ClassSelect', { slot });
  }

  enterWorld(data) {
    const { slot } = this;
    Backdrop.scene.setHero(getClass(data.classId), data.classPath, data);
    this.game.enterWorld(() => this.game.continueRun(slot));
  }

  updateRealtime(realDt) {
    this.opening.update(realDt);
    this.cards.forEach((card) => card.update(realDt, this.pointer, card === this.card));
  }

  get mainText() {
    if (!this.card.data) return SAVE_TEXT.begin;
    return this.mode === 'new' ? SAVE_TEXT.replace : SAVE_TEXT.enter;
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { pointer, simple, now, card: chosen } = this;
    const pick = (entry, values) => TutorialText.pick(entry, simple, values);
    const last = this.showsDeleted ? this.deletedButton : this.closeButton;
    ScreenTitle.render(ctx, pick(this.mode === 'new' ? SAVE_TEXT.newTitle : SAVE_TEXT.title), '', last.x - MenuLayout.left - SAVES_VIEW.gap);
    this.opening.render(ctx, 1, () => {
      this.cards.filter((card) => card !== chosen).forEach((card) => card.render(ctx, pointer, { simple, now, chosen: false }));
      chosen.render(ctx, pointer, { simple, now, chosen: true });
    });
    this.mainButton.quiet = this.mode === 'new' && chosen.data !== null;
    this.mainButton.label = pick(this.mainText);
    this.openButton.label = pick(SAVE_TEXT.open);
    this.deletedButton.label = pick(SAVE_TEXT.deleted, { count: this.deletedCount });
    this.buttons.forEach((button) => button.render(ctx, pointer));
    this.deletedPanel.render(ctx, mouse, { simple, now });
    this.deletePrompt.render(ctx, mouse, simple);
  }
}
