import { ARENA_PANEL, STAR_PANEL } from '../../data/arena.js';
import { ARENA_TEXT } from '../../data/arenaText.js';
import { CONFIG } from '../../data/config.js';
import { MoonSign } from '../../render/MoonSign.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';

const WORDS = { earned: ARENA_TEXT.starEarned, met: ARENA_TEXT.starMet, failed: ARENA_TEXT.starFailed, open: ARENA_TEXT.starOpen };

export class StarPanel {
  constructor(fight) {
    this.fight = fight;
  }

  static size() {
    return TouchMode.fit(STAR_PANEL);
  }

  rows() {
    const { entry, stars, game } = this.fight;
    const { stars: owned } = game.run.arena.record(entry.id);
    const now = stars.status();
    return entry.stars.map((star, index) => ({ star, count: stars.count(index), state: owned[index] ? 'earned' : now[index] }));
  }

  render(ctx, { x, y, width, height }, simple) {
    const { title, first, gap, star: mark, left, right, text, block, state: line } = StarPanel.size();
    const { theme } = CONFIG;
    const { lit, dark } = ARENA_PANEL.star;
    const colors = { earned: theme.textMuted, met: STAR_PANEL.good, failed: theme.danger, open: theme.textMuted };
    const say = (words, values) => TutorialText.pick(words, simple, values);
    ThemePanel.board(ctx, x, y, width, height);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, say(ARENA_TEXT.stars), x + width / 2, y + title.y, width - 40, title.size, { bold: true });
    ctx.textAlign = 'left';
    this.rows().forEach(({ star, count, state }, index) => {
      const top = y + first + index * gap;
      MoonSign.draw(ctx, 'star', x + mark.x, top + mark.y, mark.size, state === 'earned' ? lit : dark);
      ctx.fillStyle = theme.text;
      ctx.textBaseline = 'top';
      const { lines, lineHeight } = TextFit.fitBlock(ctx, say(star.text, { need: star.need }), width - left - right, block, text, { minSize: 20 });
      lines.forEach((words, row) => ctx.fillText(words, x + left, top + row * lineHeight));
      ctx.fillStyle = colors[state];
      const words = state === 'open' && count !== null ? say(ARENA_TEXT.starCount, { count, need: star.need }) : say(WORDS[state]);
      TextFit.fillLine(ctx, words, x + left, top + lines.length * lineHeight + line.gap, width - left - right, line.size, { bold: true, minSize: 20 });
    });
    ctx.restore();
  }
}
