import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { SaveSlotCard } from '../ui/SaveSlotCard.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { UiSounds } from '../ui/UiSounds.js';

export class SlotSelectState extends State {
  constructor(game) {
    super(game);
    const { width, height, gap, y } = CONFIG.menus.slotSelect.card;
    const slots = SaveSystem.slots;
    const startX = (CONFIG.canvas.width - (slots.length * width + (slots.length - 1) * gap)) / 2;
    this.cards = slots.map((slot, index) => new SaveSlotCard(slot, startX + index * (width + gap), y, width, height));
    this.backButton = new Button({ ...CONFIG.menus.backButton, label: 'Back', quiet: true, sound: null });
    this.mode = 'load';
    this.classId = null;
    this.pending = null;
  }

  enter(params) {
    this.mode = params.mode;
    this.classId = params.classId ?? null;
    this.pending = null;
    this.refresh();
  }

  refresh() {
    this.cards.forEach((card) => {
      card.data = SaveSystem.load(card.slot);
      card.notice = null;
    });
    if (this.pending) this.pending.card.notice = this.pending.action === 'delete' ? 'Click Delete again to confirm' : 'Click again to overwrite';
  }

  isSelectable(card) {
    return this.mode === 'new' || card.data !== null;
  }

  update() {
    const { input } = this.game;
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
      UiSounds.emit('uiBack');
      this.game.changeState(this.mode === 'new' ? 'ClassSelect' : 'Menu');
      return;
    }
    if (input.wasPressed('Mouse0')) this.handleClick(input);
    const hovering = this.backButton.isHovered(input.mouse)
      || this.cards.some((card) => (this.isSelectable(card) && card.contains(input.mouse)) || card.deleteButton.isHovered(input.mouse));
    this.game.setPointer(hovering);
  }

  handleClick(input) {
    const deleteCard = this.mode === 'load' ? this.cards.find((card) => card.deleteButton.isClicked(input)) : null;
    if (deleteCard) {
      this.confirmThen(deleteCard, 'delete', () => {
        UiSounds.result(SaveSystem.deleteSlot(deleteCard.slot), 'uiDelete');
        if (!SaveSystem.hasAnySave()) this.game.changeState('Menu');
      });
      return;
    }
    const card = this.cards.find((entry) => this.isSelectable(entry) && entry.isClicked(input));
    if (!card) {
      if (this.cards.some((entry) => entry.isClicked(input))) UiSounds.emit('uiFail');
      this.pending = null;
      this.refresh();
      return;
    }
    if (this.mode === 'load') {
      UiSounds.result(this.game.continueRun(card.slot), 'runStart');
      return;
    }
    if (!card.data) {
      this.game.startRun(this.classId, card.slot);
      return;
    }
    this.confirmThen(card, 'overwrite', () => {
      SaveSystem.deleteSlot(card.slot);
      this.game.startRun(this.classId, card.slot);
    });
  }

  confirmThen(card, action, onConfirm) {
    if (this.pending?.card === card && this.pending.action === action) {
      this.pending = null;
      onConfirm();
      if (this.game.currentState === this) this.refresh();
      return;
    }
    this.pending = { card, action };
    UiSounds.emit('uiWarn');
    this.refresh();
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { title } = CONFIG.menus.slotSelect;
    this.drawCenteredText(ctx, this.mode === 'new' ? 'Choose a save slot' : 'Load save', title.y, title.size);
    this.cards.forEach((card) => card.render(ctx, mouse, { selectable: this.isSelectable(card), showDelete: this.mode === 'load' }));
    this.backButton.render(ctx, mouse);
  }
}
