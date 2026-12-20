import { CONFIG } from '../data/config.js';
import { Button } from './Button.js';
import { VolumeControl } from './VolumeControl.js';

export class PauseMenu {
  constructor() {
    const { width, height } = CONFIG.canvas;
    this.panel = { width: 420, height: 500 };
    this.panel.x = (width - this.panel.width) / 2;
    this.panel.y = (height - this.panel.height) / 2;
    const buttonWidth = 320;
    const buttonX = (width - buttonWidth) / 2;
    const top = this.panel.y + 220;
    this.resumeButton = new Button({ x: buttonX, y: top, width: buttonWidth, height: 52, label: 'Resume' });
    this.tutorialButton = new Button({ x: buttonX, y: top + 66, width: buttonWidth, height: 52, label: 'Tutorial' });
    this.saveButton = new Button({ x: buttonX, y: top + 132, width: buttonWidth, height: 52, label: 'Save & Exit' });
    this.discardButton = new Button({ x: buttonX, y: top + 198, width: buttonWidth, height: 52, label: 'Exit without Saving' });
    this.volumeControl = new VolumeControl(width / 2 + 60, this.panel.y + 160);
    this.confirmDiscard = false;
  }

  open() {
    this.confirmDiscard = false;
    this.discardButton.label = 'Exit without Saving';
  }

  get buttons() {
    return [this.resumeButton, this.tutorialButton, this.saveButton, this.discardButton];
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse)) || this.volumeControl.contains(mouse);
  }

  handleInput(input) {
    if (this.resumeButton.isClicked(input)) return 'resume';
    if (this.tutorialButton.isClicked(input)) return 'tutorial';
    if (this.saveButton.isClicked(input)) return 'save';
    if (!this.discardButton.isClicked(input)) return null;
    if (this.confirmDiscard) return 'discard';
    this.confirmDiscard = true;
    this.discardButton.label = 'Click again to confirm';
    return null;
  }

  render(ctx, run, audio, mouse) {
    const { theme } = CONFIG;
    const { x, y, width, height } = this.panel;
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);

    ctx.fillStyle = theme.panel;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 14);
    ctx.fill();
    ctx.stroke();

    const centerX = x + width / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold 40px ${theme.font}`;
    ctx.fillText('Paused', centerX, y + 50);
    ctx.font = `bold 20px ${theme.font}`;
    ctx.fillText(`Difficulty: ${run.difficultyName}`, centerX, y + 100);
    ctx.fillStyle = theme.textMuted;
    ctx.fillText(`Playtime ${run.formattedPlaytime}`, centerX, y + 128);

    ctx.fillStyle = theme.text;
    ctx.font = `bold 18px ${theme.font}`;
    ctx.textAlign = 'right';
    ctx.fillText('Volume', this.volumeControl.x - 14, this.volumeControl.y + this.volumeControl.height / 2);
    this.volumeControl.render(ctx, audio);

    this.discardButton.render(ctx, mouse);
    if (this.confirmDiscard) {
      ctx.strokeStyle = theme.danger;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(this.discardButton.x - 4, this.discardButton.y - 4, this.discardButton.width + 8, this.discardButton.height + 8, 10);
      ctx.stroke();
    }
    this.resumeButton.render(ctx, mouse);
    this.tutorialButton.render(ctx, mouse);
    this.saveButton.render(ctx, mouse);
  }
}
