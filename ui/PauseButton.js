import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { Button } from './Button.js';
import { GlyphRenderer } from './GlyphRenderer.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class PauseButton extends Button {
  constructor() {
    const { size } = TOUCH.topButtons;
    super({ x: ScreenFit.fromRight(TOUCH.pause.practiceX), y: TOUCH.pause.practiceY, width: size, height: size, label: '', quiet: true, sound: null });
  }

  get spot() {
    return { slot: 'pause', code: 'Escape', x: this.x + this.width / 2, y: this.y + this.height / 2, radius: this.width / 2 };
  }

  render(ctx, mouse) {
    super.render(ctx, mouse);
    const { glyph, glyphScale, line } = TOUCH.pause;
    ctx.save();
    ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
    GlyphRenderer.draw(ctx, glyph, this.width * glyphScale, { color: CONFIG.theme.textInverse, lineWidth: line });
    ctx.restore();
  }
}
