import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { AccountIndicator } from '../ui/online/AccountIndicator.js';
import { PlayerList } from '../ui/online/PlayerList.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class MenuState extends State {
  constructor(game) {
    super(game);
    const width = 280;
    const height = 60;
    const x = (CONFIG.canvas.width - width) / 2;
    this.newGameButton = new Button({ x, y: 380, width, height, label: 'New Game' });
    this.loadButton = new Button({ x, y: 460, width, height, label: 'Load Save', enabled: false });
    this.loginButton = new Button({ x, y: 420, width, height, label: '' });
    this.tutorialButton = new Button({ x, y: 540, width, height, label: 'Tutorial' });
    this.accountIndicator = new AccountIndicator();
    this.playerList = new PlayerList();
  }

  get showsPlayers() {
    return this.game.online.signedIn;
  }

  enter() {
    this.onSavesChanged();
  }

  onSavesChanged() {
    const { online } = this.game;
    this.newGameButton.enabled = online.canPlay;
    this.loadButton.enabled = online.canPlay && online.hasCharacters;
  }

  get buttons() {
    if (!this.game.online.signedIn) return [this.loginButton, this.tutorialButton];
    return [this.newGameButton, this.loadButton, this.tutorialButton];
  }

  update() {
    const { input, online } = this.game;
    if (online.route()) return;
    this.onSavesChanged();
    const account = this.accountIndicator.update(input, online);
    if (account === 'login' || (!online.signedIn && this.loginButton.isClicked(input))) {
      this.game.changeState('Account', { mode: 'login' });
      return;
    }
    if (account === 'account') {
      this.game.changeState('AccountManage');
      return;
    }
    const picked = this.showsPlayers ? this.playerList.update(input, online.social) : null;
    if (picked?.action === 'invite') online.social.invite(picked.userId);
    if (picked?.action === 'challenge') online.social.challenge(picked.userId);
    if (online.signedIn && this.newGameButton.isClicked(input)) this.game.changeState('ClassSelect');
    else if (online.signedIn && this.loadButton.isClicked(input)) this.game.changeState('SlotSelect', { mode: 'load' });
    else if (this.tutorialButton.isClicked(input)) this.game.startTutorial();
    const overList = this.showsPlayers && this.playerList.isHovered(input.mouse);
    this.game.setPointer(overList || this.buttons.some((button) => button.isHovered(input.mouse)) || this.accountIndicator.isHovered(input.mouse));
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { online } = this.game;
    this.drawCenteredText(ctx, 'ZenZone', 220, 84);
    this.drawCenteredText(ctx, 'Only One Walks Out', 290, 28, CONFIG.theme.textMuted);
    this.loginButton.label = OnlineText.pick('loginIndicatorButton', online.simple);
    this.buttons.forEach((button) => button.render(ctx, mouse));
    this.accountIndicator.render(ctx, mouse, online, online.simple);
    if (this.showsPlayers) this.playerList.render(ctx, mouse, online);
  }
}
