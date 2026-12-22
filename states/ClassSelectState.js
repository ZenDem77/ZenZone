import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { Button } from '../ui/Button.js';
import { ClassCard } from '../ui/ClassCard.js';
import { UiSounds } from '../ui/UiSounds.js';

export class ClassSelectState extends State {
  constructor(game) {
    super(game);
    const { width, height, gap, y } = CONFIG.menus.classSelect.card;
    const totalWidth = CLASSES.length * width + (CLASSES.length - 1) * gap;
    const startX = (CONFIG.canvas.width - totalWidth) / 2;
    this.cards = CLASSES.map((classDef, index) =>
      new ClassCard(classDef, startX + index * (width + gap), y, width, height));
    this.backButton = new Button({ ...CONFIG.menus.backButton, label: 'Back', quiet: true, sound: null });
  }

  update() {
    const { input } = this.game;
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
      UiSounds.emit('uiBack');
      this.game.changeState('Menu');
      return;
    }
    const chosen = this.cards.find((card) => card.isClicked(input));
    if (chosen) {
      UiSounds.emit('uiConfirm');
      this.game.changeState('SlotSelect', { mode: 'new', classId: chosen.classDef.id });
      return;
    }
    const hovering = this.backButton.isHovered(input.mouse) || this.cards.some((card) => card.contains(input.mouse));
    this.game.setPointer(hovering);
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { title } = CONFIG.menus.classSelect;
    this.drawCenteredText(ctx, 'Choose your class', title.y, title.size);
    this.cards.forEach((card) => card.render(ctx, mouse));
    this.backButton.render(ctx, mouse);
  }
}
