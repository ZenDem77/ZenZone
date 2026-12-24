import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { MENU_TEXT, SAVE_TEXT } from '../data/menuText.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from '../ui/Button.js';
import { SaveSlotCard } from '../ui/SaveSlotCard.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { UiSounds } from '../ui/UiSounds.js';

export class SlotSelectState extends State {
  constructor(game) {
    super(game);
    const { width, height, gap, y } = CONFIG.menus.slotSelect.card;
    const { slots } = SaveSystem;
    const columns = Math.ceil(slots.length / 2);
    const startX = (CONFIG.canvas.width - columns * width - (columns - 1) * gap) / 2;
    this.cards = slots.map((slot, index) => new SaveSlotCard(slot, startX + (index % columns) * (width + gap), y + Math.floor(index / columns) * (height + gap), width, height));
    this.backButton = new Button({ ...CONFIG.menus.backButton, label: '', quiet: true, sound: null });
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
    this.cards.forEach((card) => { card.data = SaveSystem.load(card.slot); });
    this.warn(null);
  }

  warn(warned) {
    this.cards.forEach((card) => { card.warned = card === warned; });
  }

  update() {
    const { input } = this.game;
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
      UiSounds.emit('uiBack');
      this.game.changeState(this.mode === 'new' ? 'ClassSelect' : 'Menu');
      return;
    }
    const card = this.cards.find((entry) => entry.isClicked(input));
    if (card) this.choose(card);
    else if (input.wasPressed('Mouse0')) this.warn(null);
    if (this.game.currentState !== this) return;
    this.game.setPointer(this.backButton.isHovered(input.mouse) || this.cards.some((entry) => entry.contains(input.mouse)));
  }

  choose(card) {
    const { slot } = card;
    if (this.mode === 'new' && card.data && !card.warned) {
      UiSounds.emit('uiWarn');
      this.warn(card);
      return;
    }
    UiSounds.emit(card.data && this.mode === 'load' ? 'uiOpen' : 'uiConfirm');
    if (this.mode === 'new') this.game.changeState('NameJourney', { classId: this.classId, slot });
    else if (card.data) this.game.changeState('SaveDetail', { slot });
    else this.game.changeState('ClassSelect', { slot });
  }

  updateRealtime(realDt) {
    this.cards.forEach((card) => card.update(realDt, this.game.input.mouse));
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const simple = this.game.tutorialProgress.simpleMode;
    const pick = (entry) => TutorialText.pick(entry, simple, { slotCount: CONFIG.save.slotCount });
    const [title, subtitle] = this.mode === 'new' ? [SAVE_TEXT.newTitle, SAVE_TEXT.newSubtitle] : [SAVE_TEXT.title, SAVE_TEXT.subtitle];
    ThemePanel.heading(ctx, pick(title), CONFIG.menus.slotSelect.titleY, pick(subtitle));
    this.cards.forEach((card) => card.render(ctx, mouse, { simple, now: this.now }));
    this.backButton.label = pick(MENU_TEXT.back);
    this.backButton.render(ctx, mouse);
  }
}
