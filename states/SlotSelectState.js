import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { SaveSlotCard } from '../ui/SaveSlotCard.js';
import { SaveSystem } from '../systems/SaveSystem.js';

export class SlotSelectState extends State {
  constructor(game) {
    super(game);
    const cardWidth = 340;
    const cardHeight = 340;
    const gap = 30;
    const slots = SaveSystem.slots;
    const startX = (CONFIG.canvas.width - (slots.length * cardWidth + (slots.length - 1) * gap)) / 2;
    this.cards = slots.map((slot, index) => new SaveSlotCard(slot, startX + index * (cardWidth + gap), 170, cardWidth, cardHeight));
    this.backButton = new Button({ x: 40, y: 40, width: 140, height: 50, label: 'Back' });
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

  onSavesChanged() {
    this.refresh();
  }

  isSelectable(card) {
    return this.mode === 'new' || card.data !== null;
  }

  update() {
    const { input } = this.game;
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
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
        SaveSystem.deleteSlot(deleteCard.slot);
        if (!SaveSystem.hasAnySave()) this.game.changeState('Menu');
      });
      return;
    }
    const card = this.cards.find((entry) => this.isSelectable(entry) && entry.isClicked(input));
    if (!card) {
      this.pending = null;
      this.refresh();
      return;
    }
    if (this.mode === 'load') {
      this.game.continueRun(card.slot);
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
    this.refresh();
  }

  render(ctx) {
    const { mouse } = this.game.input;
    this.drawCenteredText(ctx, this.mode === 'new' ? 'Choose a save slot' : 'Load save', 90, 44);
    this.cards.forEach((card) => card.render(ctx, mouse, { selectable: this.isSelectable(card), showDelete: this.mode === 'load' }));
    this.backButton.render(ctx, mouse);
  }
}
