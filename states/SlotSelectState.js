import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { MENU_TEXT, SAVE_TEXT } from '../data/menuText.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from '../ui/Button.js';
import { SaveSlotCard } from '../ui/SaveSlotCard.js';
import { PhoneShelf } from '../ui/PhoneShelf.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { DeletedPanel } from '../ui/saves/DeletedPanel.js';
import { DeletePrompt } from '../ui/saves/DeletePrompt.js';
import { UiSounds } from '../ui/UiSounds.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class SlotSelectState extends State {
  constructor(game) {
    super(game);
    const { width, height, gap, y } = CONFIG.menus.slotSelect.card;
    const { slots } = SaveSystem;
    const { columns } = CONFIG.menus.slotSelect;
    const startX = (CONFIG.canvas.width - columns * width - (columns - 1) * gap) / 2;
    this.cards = slots.map((slot, index) => new SaveSlotCard(slot, startX + (index % columns) * (width + gap), y + Math.floor(index / columns) * (height + gap), width, height));
    this.shelf = new PhoneShelf('saves');
    this.shelf.fit(this.cards, { across: columns * width + (columns - 1) * gap });
    this.backButton = new Button({ ...CONFIG.menus.backButton, x: ScreenFit.edge + CONFIG.menus.backButton.x, label: '', quiet: true, sound: null });
    const { deleted } = CONFIG.menus.slotSelect;
    this.deletedButton = new Button({ x: ScreenFit.right - deleted.right - deleted.width, y: deleted.y, width: deleted.width, height: deleted.height, label: '', fontSize: deleted.fontSize, quiet: true, sound: 'uiOpen' });
    this.deletedPanel = new DeletedPanel();
    this.deletePrompt = new DeletePrompt();
    this.deletedCount = 0;
    this.mode = 'load';
    this.classId = null;
    this.now = 0;
  }

  get backdrop() {
    return 'page';
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  enter({ mode, classId = null }) {
    this.mode = mode;
    this.classId = classId;
    this.now = this.game.now();
    this.deletedPanel.active = false;
    this.deletePrompt.close();
    this.shelf.open();
    this.refresh();
  }

  refresh() {
    this.cards.forEach((card) => { card.data = SaveSystem.load(card.slot); });
    this.deletedCount = SaveSystem.deletedSaves().length;
  }

  get showsDeleted() {
    return this.mode === 'load' && this.deletedCount > 0;
  }

  get blocked() {
    return this.deletedPanel.active || this.deletePrompt.active;
  }

  updateDeleted(input) {
    if (this.deletedPanel.update(input) !== null) this.refresh();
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
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
      UiSounds.emit('uiBack');
      this.game.changeState(this.mode === 'new' ? 'ClassSelect' : 'Menu');
      return;
    }
    const shelfInput = this.shelf.input(input);
    const card = this.cards.find((entry) => entry.isClicked(shelfInput));
    if (card) this.choose(card);
    if (this.game.currentState !== this) return;
    this.game.setPointer(this.backButton.isHovered(input.mouse) || (this.showsDeleted && this.deletedButton.isHovered(input.mouse)) || this.cards.some((entry) => entry.contains(shelfInput.mouse)));
  }

  choose(card) {
    const { slot } = card;
    if (this.mode === 'new' && card.data) {
      this.deletePrompt.open({ slot, data: card.data, replaces: true });
      return;
    }
    UiSounds.emit(card.data && this.mode === 'load' ? 'uiOpen' : 'uiConfirm');
    if (this.mode === 'new') this.game.changeState('NameJourney', { classId: this.classId, slot });
    else if (card.data) this.game.changeState('SaveDetail', { slot });
    else this.game.changeState('ClassSelect', { slot });
  }

  get pointer() {
    return this.blocked ? { x: -1, y: -1 } : this.game.input.mouse;
  }

  updateRealtime(realDt) {
    this.shelf.update(realDt);
    const mouse = this.shelf.mouse(this.pointer);
    this.cards.forEach((card) => card.update(realDt, mouse));
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { pointer } = this;
    const simple = this.game.tutorialProgress.simpleMode;
    const pick = (entry) => TutorialText.pick(entry, simple, { slotCount: CONFIG.save.slotCount });
    const [title, subtitle] = this.mode === 'new' ? [SAVE_TEXT.newTitle, SAVE_TEXT.newSubtitle] : [SAVE_TEXT.title, SAVE_TEXT.subtitle];
    ThemePanel.heading(ctx, pick(title), CONFIG.menus.slotSelect.titleY, PhoneSizes.on ? null : pick(subtitle));
    this.shelf.render(ctx, pointer, (point) => this.cards.forEach((card) => card.render(ctx, point, { simple, now: this.now })));
    this.backButton.label = pick(MENU_TEXT.back);
    this.backButton.render(ctx, pointer);
    if (this.showsDeleted) {
      this.deletedButton.label = TutorialText.pick(SAVE_TEXT.deleted, simple, { count: this.deletedCount });
      this.deletedButton.render(ctx, pointer);
    }
    this.deletedPanel.render(ctx, mouse, { simple, now: this.now });
    this.deletePrompt.render(ctx, mouse, simple);
  }
}
