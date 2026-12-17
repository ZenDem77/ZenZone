import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { Button } from '../ui/Button.js';
import { ClassCard } from '../ui/ClassCard.js';
import { FirstTimePrompt } from '../tutorial/FirstTimePrompt.js';
import { TUTORIAL_BASICS } from '../data/tutorial.js';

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
    this.prompt = new FirstTimePrompt(game.tutorialProgress);
    this.promptClassId = null;
  }

  enter() {
    this.promptClassId = null;
    this.prompt.dontShow = false;
  }

  updatePrompt(input) {
    this.game.setPointer(this.prompt.isHovering(input.mouse));
    const choice = this.prompt.handleInput(input);
    const classId = this.promptClassId;
    if (choice === 'basics') this.game.changeState('Tutorial', { lessonId: TUTORIAL_BASICS[0], classId, sequence: TUTORIAL_BASICS, returnTo: 'newGame' });
    if (choice === 'choose') this.game.changeState('TutorialHub', { returnTo: 'newGame', classId });
    if (choice === 'skip') this.game.changeState('SlotSelect', { mode: 'new', classId });
  }

  update() {
    const { input } = this.game;
    if (this.promptClassId) {
      this.updatePrompt(input);
      return;
    }
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
      this.game.changeState('Menu');
      return;
    }
    const chosen = this.cards.find((card) => card.isClicked(input));
    if (chosen && !this.game.tutorialProgress.hidePrompt) {
      this.promptClassId = chosen.classDef.id;
      return;
    }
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
    if (this.promptClassId) this.prompt.render(ctx, mouse);
  }
}
