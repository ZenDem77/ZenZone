import { CONFIG } from '../data/config.js';
import { Button } from './Button.js';
import { ComfortControl } from './ComfortControl.js';
import { VolumeControl } from './VolumeControl.js';

export class PauseMenu {
  constructor() {
    const { width, height } = CONFIG.canvas;
    const { panel, button, volume, comfort } = CONFIG.menus.pause;
    this.panel = { width: panel.width, height: panel.height };
    this.panel.x = (width - this.panel.width) / 2;
    this.panel.y = (height - this.panel.height) / 2;
    const createButton = (label, index, sound) => new Button({
      x: (width - button.width) / 2,
      y: this.panel.y + button.y + index * button.spacing,
      width: button.width,
      height: button.height,
      label,
      quiet: index > 0,
      sound,
    });
    this.resumeButton = createButton('Resume', 0, 'uiClose');
    this.tutorialButton = createButton('Tutorial', 1, 'uiOpen');
    this.saveButton = createButton('Save & Exit', 2, null);
    this.volumeControl = new VolumeControl(width / 2 + volume.right, this.panel.y + volume.y);
    this.comfortControl = new ComfortControl(width / 2, this.panel.y + comfort.y);
  }

  get buttons() {
    return [this.resumeButton, this.tutorialButton, this.saveButton];
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse)) || this.volumeControl.contains(mouse) || this.comfortControl.contains(mouse);
  }

  handleInput(input) {
    if (this.resumeButton.isClicked(input)) return 'resume';
    if (this.tutorialButton.isClicked(input)) return 'tutorial';
    if (this.saveButton.isClicked(input)) return 'save';
    return null;
  }

  render(ctx, run, audio, mouse) {
    const { theme } = CONFIG;
    const { panel, title, detail, volume } = CONFIG.menus.pause;
    const { x, y, width, height } = this.panel;
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);

    ctx.fillStyle = theme.panel;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = CONFIG.menus.card.outlineWidth;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, panel.cornerRadius);
    ctx.fill();
    ctx.stroke();

    const centerX = x + width / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${title.size}px ${theme.font}`;
    ctx.fillText('Paused', centerX, y + title.y);
    ctx.font = `bold ${detail.size}px ${theme.font}`;
    ctx.fillText(`Difficulty: ${run.difficultyName}`, centerX, y + detail.rows[0]);
    ctx.fillStyle = theme.textMuted;
    ctx.fillText(`Playtime ${run.formattedPlaytime}`, centerX, y + detail.rows[1]);

    ctx.fillStyle = theme.text;
    ctx.font = `bold ${volume.labelSize}px ${theme.font}`;
    ctx.textAlign = 'right';
    ctx.fillText('Volume', this.volumeControl.x - volume.labelGap, this.volumeControl.y + this.volumeControl.height / 2);
    this.volumeControl.render(ctx, audio);
    this.comfortControl.render(ctx, mouse);

    this.resumeButton.render(ctx, mouse);
    this.tutorialButton.render(ctx, mouse);
    this.saveButton.render(ctx, mouse);
  }
}
