import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { ConflictCard } from '../ui/online/ConflictCard.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class SaveConflictState extends State {
  static kindText = { guest: 'conflictGuest', account: 'conflictAccount', stash: 'conflictStash' };

  constructor(game) {
    super(game);
    const settings = CONFIG.online.ui.conflict;
    const startX = (CONFIG.canvas.width - (settings.cardWidth * 2 + settings.cardGap)) / 2;
    const cloudX = startX + settings.cardWidth + settings.cardGap;
    this.localCard = new ConflictCard(startX, settings.cardY, settings.cardWidth, settings.cardHeight);
    this.cloudCard = new ConflictCard(cloudX, settings.cardY, settings.cardWidth, settings.cardHeight);
    this.keepLocalButton = new Button({ x: startX, y: settings.choiceY, width: settings.cardWidth, height: settings.choiceHeight, label: '' });
    this.useCloudButton = new Button({ x: cloudX, y: settings.choiceY, width: settings.cardWidth, height: settings.choiceHeight, label: '' });
    const later = settings.laterButton;
    this.laterButton = new Button({ x: (CONFIG.canvas.width - later.width) / 2, y: later.y, width: later.width, height: later.height, label: '', fontSize: CONFIG.online.ui.linkFontSize, style: CONFIG.online.ui.linkStyle });
    this.conflict = null;
    this.busy = false;
    this.message = null;
  }

  enter() {
    this.busy = false;
    this.message = null;
    this.showNext();
  }

  get simple() {
    return this.game.online.simple;
  }

  showNext() {
    this.conflict = this.game.online.sync.conflicts[0] ?? null;
    if (!this.conflict) {
      this.game.changeState('Menu');
      return;
    }
    const simple = this.simple;
    this.localCard.set(OnlineText.pick('conflictLocal', simple), this.conflict.local, this.conflict.slot);
    this.cloudCard.set(OnlineText.pick('conflictCloud', simple), this.conflict.cloud, this.conflict.slot);
  }

  buttons() {
    return [this.keepLocalButton, this.useCloudButton, this.laterButton];
  }

  update() {
    const { input } = this.game;
    this.buttons().forEach((button) => { button.enabled = !this.busy; });
    this.game.setPointer(this.buttons().some((button) => button.isHovered(input.mouse)));
    if (this.busy || !this.conflict) return;
    if (this.keepLocalButton.isClicked(input)) this.choose('local');
    else if (this.useCloudButton.isClicked(input)) this.choose('cloud');
    else if (this.laterButton.isClicked(input) || input.wasPressed('Escape')) {
      this.game.online.deferConflicts();
      this.game.changeState('Menu');
    }
  }

  async choose(choice) {
    this.busy = true;
    this.message = 'working';
    const result = await this.game.online.resolveConflict(this.conflict.slot, choice);
    this.busy = false;
    if (this.game.currentState !== this) return;
    if (!result.ok) {
      this.message = OnlineText.has(result.error) ? result.error : 'unknown';
      return;
    }
    this.message = null;
    this.showNext();
  }

  render(ctx) {
    if (!this.conflict) return;
    const { mouse } = this.game.input;
    const ui = CONFIG.online.ui;
    const settings = ui.conflict;
    const simple = this.simple;
    const values = { slot: this.conflict.slot };
    this.drawCenteredText(ctx, OnlineText.pick('conflictTitle', simple, values), ui.titleY, ui.titleSize);
    ctx.fillStyle = CONFIG.theme.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    TextFit.fillLine(ctx, OnlineText.pick(SaveConflictState.kindText[this.conflict.kind] ?? 'conflictAccount', simple, values), CONFIG.canvas.width / 2, ui.subtitleY, ui.subtitleMaxWidth, ui.subtitleSize);
    this.localCard.render(ctx, mouse, simple);
    this.cloudCard.render(ctx, mouse, simple);
    this.keepLocalButton.label = OnlineText.pick('keepLocalButton', simple);
    this.useCloudButton.label = OnlineText.pick('useCloudButton', simple);
    this.laterButton.label = OnlineText.pick('decideLaterButton', simple);
    this.buttons().forEach((button) => button.render(ctx, mouse));
    const isError = this.message && this.message !== 'working';
    ctx.fillStyle = isError ? ui.colors.error : ui.colors.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = TextFit.font(ui.messageSize, { bold: true });
    ctx.fillText(OnlineText.pick(this.message ?? 'conflictWarning', simple), CONFIG.canvas.width / 2, settings.warningY);
  }
}
