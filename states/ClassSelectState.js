import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { CLASS_SELECT_TEXT, MENU_TEXT } from '../data/menuText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from '../ui/Button.js';
import { ClassCard } from '../ui/ClassCard.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { UiSounds } from '../ui/UiSounds.js';

export class ClassSelectState extends State {
  constructor(game) {
    super(game);
    const { width, height, gap, y } = CONFIG.menus.classSelect.card;
    const startX = (CONFIG.canvas.width - CLASSES.length * width - (CLASSES.length - 1) * gap) / 2;
    this.cards = CLASSES.map((classDef, index) => new ClassCard(classDef, startX + index * (width + gap), y, width, height));
    this.backButton = new Button({ ...CONFIG.menus.backButton, label: '', quiet: true, sound: null });
    this.slot = null;
  }

  get backdrop() {
    return 'page';
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  enter({ slot = null } = {}) {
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
    const chosen = this.cards.find((card) => card.isClicked(input));
    if (chosen) {
      UiSounds.emit('uiConfirm');
      const classId = chosen.classDef.id;
      if (this.slot) this.game.changeState('NameJourney', { classId, slot: this.slot });
      else this.game.changeState('SlotSelect', { mode: 'new', classId });
      return;
    }
    this.game.setPointer(this.backButton.isHovered(input.mouse) || this.cards.some((card) => card.contains(input.mouse)));
  }

  updateRealtime(realDt) {
    this.cards.forEach((card) => card.update(realDt, this.game.input.mouse));
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const simple = this.game.tutorialProgress.simpleMode;
    ThemePanel.heading(ctx, TutorialText.pick(CLASS_SELECT_TEXT.title, simple), CONFIG.menus.classSelect.titleY, TutorialText.pick(CLASS_SELECT_TEXT.subtitle, simple));
    this.cards.forEach((card) => card.render(ctx, mouse, simple));
    this.backButton.label = TutorialText.pick(MENU_TEXT.back, simple);
    this.backButton.render(ctx, mouse);
  }
}
