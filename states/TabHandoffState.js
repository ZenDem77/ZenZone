import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class TabHandoffState extends State {
  constructor(game) {
    super(game);
    const ui = CONFIG.online.ui;
    this.continueButton = new Button({
      x: (CONFIG.canvas.width - ui.panelWidth) / 2,
      y: ui.manage.buttonsY,
      width: ui.panelWidth,
      height: ui.linkHeight,
      label: '',
      fontSize: ui.linkFontSize,
      style: ui.linkStyle,
    });
  }

  update() {
    const { input } = this.game;
    this.game.setPointer(this.continueButton.isHovered(input.mouse));
    if (this.continueButton.isClicked(input)) this.game.changeState('Menu');
  }

  render(ctx) {
    const ui = CONFIG.online.ui;
    const simple = this.game.online.simple;
    this.drawCenteredText(ctx, OnlineText.pick('handoffTitle', simple), ui.titleY, ui.titleSize);
    ctx.fillStyle = CONFIG.theme.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    TextFit.fillBlock(ctx, OnlineText.pick('handoffText', simple), CONFIG.canvas.width / 2, ui.subtitleY - ui.subtitleSize / 2, ui.subtitleMaxWidth, ui.subtitleHeight, ui.subtitleSize);
    this.continueButton.label = OnlineText.pick('handoffContinue', simple);
    this.continueButton.render(ctx, this.game.input.mouse);
  }
}
