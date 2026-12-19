import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { SaveSlotCard } from '../ui/SaveSlotCard.js';
import { SaveFormat } from '../systems/SaveFormat.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class SlotSelectState extends State {
  constructor(game) {
    super(game);
    const cardWidth = 340;
    const cardHeight = 340;
    const gap = 30;
    const slots = SaveFormat.slots;
    const startX = (CONFIG.canvas.width - (slots.length * cardWidth + (slots.length - 1) * gap)) / 2;
    this.cards = slots.map((slot, index) => new SaveSlotCard(slot, startX + index * (cardWidth + gap), 170, cardWidth, cardHeight));
    this.backButton = new Button({ x: 40, y: 40, width: 140, height: 50, label: 'Back' });
    this.mode = 'load';
    this.classId = null;
    this.pending = null;
    this.busy = false;
    this.failure = null;
  }

  enter(params) {
    this.mode = params.mode;
    this.classId = params.classId ?? null;
    this.pending = null;
    this.busy = false;
    this.failure = null;
    this.refresh();
    this.game.online.loadCharacters();
  }

  refresh() {
    const { online } = this.game;
    this.cards.forEach((card) => {
      card.data = online.character(card.slot);
      card.notice = null;
    });
    if (this.pending) this.pending.card.notice = this.pending.action === 'delete' ? 'Click Delete again to confirm' : 'Click again to overwrite';
    if (this.failure) this.failure.card.notice = OnlineText.pick(this.failure.error, online.simple);
  }

  onSavesChanged() {
    this.refresh();
  }

  isSelectable(card) {
    return !this.busy && (this.mode === 'new' || card.data !== null);
  }

  update() {
    const { input } = this.game;
    if (!this.busy && (this.backButton.isClicked(input) || input.wasPressed('Escape'))) {
      this.game.changeState(this.mode === 'new' ? 'ClassSelect' : 'Menu');
      return;
    }
    if (!this.busy && input.wasPressed('Mouse0')) this.handleClick(input);
    const hovering = this.backButton.isHovered(input.mouse)
      || this.cards.some((card) => (this.isSelectable(card) && card.contains(input.mouse)) || card.deleteButton.isHovered(input.mouse));
    this.game.setPointer(hovering);
  }

  handleClick(input) {
    this.failure = null;
    const deleteCard = this.mode === 'load' ? this.cards.find((card) => card.deleteButton.isClicked(input)) : null;
    if (deleteCard) {
      this.confirmThen(deleteCard, 'delete', () => this.perform(deleteCard, () => this.game.online.deleteCharacter(deleteCard.slot), () => {
        if (!this.game.online.hasCharacters) this.game.changeState('Menu');
      }));
      return;
    }
    const card = this.cards.find((entry) => this.isSelectable(entry) && entry.isClicked(input));
    if (!card) {
      this.pending = null;
      this.refresh();
      return;
    }
    if (this.mode === 'load') {
      this.perform(card, () => this.game.continueRun(card.slot));
      return;
    }
    const start = () => this.perform(card, () => this.game.startRun(this.classId, card.slot));
    if (!card.data) start();
    else this.confirmThen(card, 'overwrite', start);
  }

  async perform(card, action, onSuccess = () => {}) {
    this.busy = true;
    this.pending = null;
    const result = await action();
    this.busy = false;
    if (this.game.currentState !== this) return;
    if (result.ok) onSuccess();
    else this.failure = { card, error: OnlineText.has(result.error) ? result.error : 'unknown' };
    this.refresh();
  }

  confirmThen(card, action, onConfirm) {
    if (this.pending?.card === card && this.pending.action === action) {
      this.pending = null;
      onConfirm();
      return;
    }
    this.pending = { card, action };
    this.refresh();
  }

  render(ctx) {
    const { mouse } = this.game.input;
    this.drawCenteredText(ctx, this.mode === 'new' ? 'Choose a save slot' : 'Load save', 90, 44);
    this.cards.forEach((card) => card.render(ctx, mouse, { selectable: this.isSelectable(card), showDelete: this.mode === 'load' && !this.busy }));
    this.backButton.render(ctx, mouse);
  }
}
