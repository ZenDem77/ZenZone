import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { AccountIndicator } from '../ui/online/AccountIndicator.js';

export class MenuState extends State {
  constructor(game) {
    super(game);
    const width = 280;
    const height = 60;
    const x = (CONFIG.canvas.width - width) / 2;
    this.newGameButton = new Button({ x, y: 380, width, height, label: 'New Game' });
    this.loadButton = new Button({ x, y: 460, width, height, label: 'Load Save', enabled: false });
    this.tutorialButton = new Button({ x, y: 540, width, height, label: 'Tutorial' });
    this.accountIndicator = new AccountIndicator();
    this.signingOut = false;
  }

  enter() {
    this.onSavesChanged();
  }

  onSavesChanged() {
    this.loadButton.enabled = SaveSystem.hasAnySave();
  }

  update() {
    const { input, online } = this.game;
    if (!this.signingOut && online.route()) return;
    const account = this.signingOut ? null : this.accountIndicator.update(input, online);
    if (account === 'login') {
      this.game.changeState('Account', { mode: 'login' });
      return;
    }
    if (account === 'logout') {
      this.logout();
      return;
    }
    if (this.newGameButton.isClicked(input)) this.game.changeState('ClassSelect');
    else if (this.loadButton.isClicked(input)) this.game.changeState('SlotSelect', { mode: 'load' });
    else if (this.tutorialButton.isClicked(input)) this.game.startTutorial();
    this.game.setPointer([this.newGameButton, this.loadButton, this.tutorialButton].some((button) => button.isHovered(input.mouse)) || this.accountIndicator.isHovered(input.mouse));
  }

  async logout() {
    this.signingOut = true;
    await this.game.online.signOut();
    this.signingOut = false;
    this.onSavesChanged();
  }

  render(ctx) {
    const { mouse } = this.game.input;
    this.drawCenteredText(ctx, 'ZenZone', 220, 84);
    this.drawCenteredText(ctx, 'Only One Walks Out', 290, 28, CONFIG.theme.textMuted);
    this.newGameButton.render(ctx, mouse);
    this.loadButton.render(ctx, mouse);
    this.tutorialButton.render(ctx, mouse);
    this.accountIndicator.render(ctx, mouse, this.game.online, this.game.online.simple);
  }
}
