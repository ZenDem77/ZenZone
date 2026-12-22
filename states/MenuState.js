import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { SaveSystem } from '../systems/SaveSystem.js';

export class MenuState extends State {
  constructor(game) {
    super(game);
    const { width, height, y, spacing } = CONFIG.menus.main.button;
    const x = (CONFIG.canvas.width - width) / 2;
    this.newGameButton = new Button({ x, y, width, height, label: 'New Game' });
    this.loadButton = new Button({ x, y: y + spacing, width, height, label: 'Load Save', enabled: false });
    this.tutorialButton = new Button({ x, y: y + spacing * 2, width, height, label: 'Tutorial', quiet: true, sound: 'uiOpen' });
  }

  enter() {
    this.loadButton.enabled = SaveSystem.hasAnySave();
    this.newGameButton.quiet = this.loadButton.enabled;
  }

  update() {
    const { input } = this.game;
    if (this.newGameButton.isClicked(input)) this.game.changeState('ClassSelect');
    else if (this.loadButton.isClicked(input)) this.game.changeState('SlotSelect', { mode: 'load' });
    else if (this.tutorialButton.isClicked(input)) this.game.startTutorial();
    this.game.setPointer([this.newGameButton, this.loadButton, this.tutorialButton].some((button) => button.isHovered(input.mouse)));
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { title, subtitle } = CONFIG.menus.main;
    this.drawCenteredText(ctx, 'ZenZone', title.y, title.size);
    this.drawCenteredText(ctx, 'Only One Walks Out', subtitle.y, subtitle.size, CONFIG.theme.textMuted);
    this.newGameButton.render(ctx, mouse);
    this.loadButton.render(ctx, mouse);
    this.tutorialButton.render(ctx, mouse);
  }
}
