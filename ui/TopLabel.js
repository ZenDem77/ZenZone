import { CONFIG } from '../data/config.js';
import { TOP_LABELS } from '../data/topGlyphs.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from './TextFit.js';

export class TopLabel {
  static text(name, simple) {
    return TutorialText.pick(TOP_LABELS[name], simple, TutorialText.values());
  }

  static render(ctx, buttons, mouse, simple) {
    const hovered = TouchMode.on ? null : buttons.find(({ button }) => button.contains(mouse));
    if (!hovered) return;
    const { size, padding, gap, height, radius, background, color } = CONFIG.hud.topButtons.label;
    const text = TopLabel.text(hovered.name, simple);
    const { y, height: tall } = hovered.button;
    const right = Math.min(...buttons.map(({ button }) => button.x)) - gap;
    ctx.save();
    ctx.font = TextFit.font(size, { bold: true });
    const width = ctx.measureText(text).width + padding * 2;
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(right - width, y + (tall - height) / 2, width, height, radius);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, right - width / 2, y + tall / 2 + 1);
    ctx.restore();
  }
}
