import { CONFIG } from '../data/config.js';
import { Button } from './Button.js';

export class TutorialCard {
  constructor() {
    const { width, height } = CONFIG.canvas;
    const { card } = CONFIG.tutorial;
    this.rect = { x: (width - card.width) / 2, y: (height - card.height) / 2, width: card.width, height: card.height };
    const buttonWidth = 220;
    const buttonY = this.rect.y + this.rect.height - 84;
    const center = width / 2;
    this.primary = new Button({ x: center - buttonWidth - 12, y: buttonY, width: buttonWidth, height: 56, label: '' });
    this.secondary = new Button({ x: center + 12, y: buttonY, width: buttonWidth, height: 56, label: '' });
  }

  setLabels(primary, secondary) {
    this.primary.label = primary;
    this.secondary.label = secondary;
  }

  handleInput(input) {
    if (this.primary.isClicked(input) || input.wasPressed('Enter')) return 'primary';
    if (this.secondary.isClicked(input)) return 'secondary';
    return null;
  }

  isHovering(mouse) {
    return this.primary.isHovered(mouse) || this.secondary.isHovered(mouse);
  }

  render(ctx, { heading, title, lines }, mouse) {
    const { theme } = CONFIG;
    const { rect } = this;
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.fillStyle = theme.panel;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `bold 16px ${theme.font}`;
    ctx.fillText(heading, rect.x + rect.width / 2, rect.y + 26);
    ctx.fillStyle = theme.text;
    ctx.font = `bold 34px ${theme.font}`;
    ctx.fillText(title, rect.x + rect.width / 2, rect.y + 50);

    ctx.textAlign = 'left';
    ctx.font = `17px ${theme.font}`;
    const padding = 44;
    const maxWidth = rect.width - padding * 2 - 18;
    let y = rect.y + 112;
    for (const line of lines) {
      ctx.fillStyle = theme.text;
      ctx.fillText('•', rect.x + padding, y);
      for (const row of this.wrap(ctx, line, maxWidth)) {
        ctx.fillText(row, rect.x + padding + 18, y);
        y += 24;
      }
      y += 10;
    }
    ctx.restore();
    this.primary.render(ctx, mouse);
    this.secondary.render(ctx, mouse);
  }

  wrap(ctx, text, maxWidth) {
    const rows = [];
    let row = '';
    for (const word of text.split(' ')) {
      const candidate = row ? `${row} ${word}` : word;
      if (row && ctx.measureText(candidate).width > maxWidth) {
        rows.push(row);
        row = word;
      } else {
        row = candidate;
      }
    }
    if (row) rows.push(row);
    return rows;
  }
}
