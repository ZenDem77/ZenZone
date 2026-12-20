import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { Button } from '../ui/Button.js';
import { ClassCard } from '../ui/ClassCard.js';

export class ClassSelectState extends State {
  constructor(game) {
    super(game);
    const cardWidth = 340;
    const cardHeight = 420;
    const gap = 40;
    const totalWidth = CLASSES.length * cardWidth + (CLASSES.length - 1) * gap;
    const startX = (CONFIG.canvas.width - totalWidth) / 2;
    this.cards = CLASSES.map((classDef, index) =>
      new ClassCard(classDef, startX + index * (cardWidth + gap), 140, cardWidth, cardHeight));
    this.backButton = new Button({ x: 40, y: 40, width: 140, height: 50, label: 'Back' });
  }

  update() {
    const { input } = this.game;
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
      this.game.changeState('Menu');
      return;
    }
    const chosen = this.cards.find((card) => card.isClicked(input));
    if (chosen) {
      this.game.changeState('SlotSelect', { mode: 'new', classId: chosen.classDef.id });
      return;
    }
    const hovering = this.backButton.isHovered(input.mouse) || this.cards.some((card) => card.contains(input.mouse));
    this.game.setPointer(hovering);
  }

  render(ctx) {
    const { mouse } = this.game.input;
    this.drawCenteredText(ctx, 'Choose your class', 80, 44);
    this.cards.forEach((card) => card.render(ctx, mouse));
    this.backButton.render(ctx, mouse);
  }
}
