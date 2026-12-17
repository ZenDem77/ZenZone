import { CONFIG } from '../data/config.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { Button } from '../ui/Button.js';
import { TutorialText } from './TutorialText.js';
import { TextWrap } from './TextWrap.js';

export class FirstTimePrompt {
  constructor(progress) {
    this.progress = progress;
    this.dontShow = false;
    const { width, height } = CONFIG.tutorial.prompt;
    this.x = (CONFIG.canvas.width - width) / 2;
    this.y = (CONFIG.canvas.height - height) / 2;
    const buttonWidth = 170;
    const gap = 14;
    const left = CONFIG.canvas.width / 2 - (buttonWidth * 3 + gap * 2) / 2;
    const buttonY = this.y + height - 120;
    const make = (index) => new Button({ x: left + index * (buttonWidth + gap), y: buttonY, width: buttonWidth, height: 50, label: '', fontSize: 17 });
    this.basicsButton = make(0);
    this.chooseButton = make(1);
    this.skipButton = make(2);
    this.checkbox = { x: CONFIG.canvas.width / 2 - 90, y: this.y + height - 48, size: CONFIG.tutorial.prompt.checkbox };
  }

  get buttons() {
    return [this.basicsButton, this.chooseButton, this.skipButton];
  }

  checkboxHit(mouse) {
    const { x, y, size } = this.checkbox;
    return mouse.x >= x && mouse.x <= x + size + 170 && mouse.y >= y && mouse.y <= y + size;
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse)) || this.checkboxHit(mouse);
  }

  handleInput(input) {
    if (input.wasPressed('Mouse0') && this.checkboxHit(input.mouse)) this.dontShow = !this.dontShow;
    const choice = this.basicsButton.isClicked(input) ? 'basics'
      : this.chooseButton.isClicked(input) ? 'choose'
        : this.skipButton.isClicked(input) || input.wasPressed('Escape') ? 'skip' : null;
    if (choice && this.dontShow) this.progress.setHidePrompt(true);
    return choice;
  }

  render(ctx, mouse) {
    const { theme } = CONFIG;
    const { width, height } = CONFIG.tutorial.prompt;
    const simple = this.progress.simpleMode;
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, width, height, 14);
    ctx.fillStyle = theme.panel;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.outline;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.text;
    ctx.font = `bold 32px ${theme.font}`;
    ctx.fillText(TutorialText.pick(TUTORIAL_UI.promptTitle, simple), CONFIG.canvas.width / 2, this.y + 28);
    const size = TutorialText.size(simple);
    ctx.font = `${size}px ${theme.font}`;
    TextWrap.lines(ctx, TutorialText.pick(TUTORIAL_UI.promptText, simple), width - 60).forEach((line, index) => {
      ctx.fillText(line, CONFIG.canvas.width / 2, this.y + 84 + index * size * CONFIG.tutorial.text.lineGap);
    });
    this.basicsButton.label = TutorialText.pick(TUTORIAL_UI.learnBasics, simple);
    this.chooseButton.label = TutorialText.pick(TUTORIAL_UI.letMeChoose, simple);
    this.skipButton.label = TutorialText.pick(TUTORIAL_UI.skipPrompt, simple);
    this.buttons.forEach((button) => button.render(ctx, mouse));
    const { x, y, size: box } = this.checkbox;
    ctx.beginPath();
    ctx.roundRect(x, y, box, box, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.outline;
    ctx.stroke();
    if (this.dontShow) {
      ctx.strokeStyle = CONFIG.tutorial.hub.check.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + box / 2);
      ctx.lineTo(x + box * 0.42, y + box - 5);
      ctx.lineTo(x + box - 4, y + 4);
      ctx.stroke();
    }
    ctx.fillStyle = theme.text;
    ctx.font = `bold 16px ${theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(TutorialText.pick(TUTORIAL_UI.dontShowAgain, simple), x + box + 10, y + box / 2);
    ctx.restore();
  }
}
