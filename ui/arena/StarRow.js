import { ARENA_PANEL } from '../../data/arena.js';
import { ARENA_TEXT } from '../../data/arenaText.js';
import { CONFIG } from '../../data/config.js';
import { MoonSign } from '../../render/MoonSign.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';

export class StarRow {
  static render(ctx, { stars }, record, { x, y, width, gap, simple, fresh = [], lit: owned = record.stars, grown = () => 1 }) {
    const { size, text, lit, dark, fresh: hot } = ARENA_PANEL.star;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    stars.forEach((star, index) => {
      const row = y + index * gap;
      const earned = owned[index];
      const isNew = earned && fresh.includes(index);
      MoonSign.draw(ctx, 'star', x + size, row, size * grown(index), isNew ? hot : earned ? lit : dark);
      ctx.fillStyle = earned ? CONFIG.theme.text : CONFIG.theme.textMuted;
      const words = TutorialText.pick(star.text, simple, { need: star.need });
      const line = isNew ? `${words} · ${TutorialText.pick(ARENA_TEXT.newStar, simple)}` : words;
      TextFit.fillLine(ctx, line, x + size * 2 + 16, row + 1, width - size * 2 - 16, text, { bold: isNew, minSize: 20 });
    });
    ctx.restore();
  }

  static time(seconds) {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}.${Math.floor((seconds - whole) * 10)}`;
  }
}
