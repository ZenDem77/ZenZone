import { ARENA_TEXT } from '../../data/arenaText.js';
import { MOON_COLORS, PAUSE_SCREEN } from '../../data/moonglassScreen.js';
import { MoonSign } from '../../render/MoonSign.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';

const WORDS = { earned: ARENA_TEXT.starEarned, met: ARENA_TEXT.starMet, failed: ARENA_TEXT.starFailed, open: ARENA_TEXT.starOpen };
const COLORS = { earned: MOON_COLORS.gold, met: MOON_COLORS.prize, failed: MOON_COLORS.missed, open: MOON_COLORS.muted };

export class StarPanel {
  constructor(fight) {
    this.fight = fight;
  }

  static size() {
    return PAUSE_SCREEN.stars;
  }

  rows() {
    const { entry, stars, game } = this.fight;
    const { stars: owned } = game.run.arena.record(entry.id);
    const now = stars.status();
    return entry.stars.map((star, index) => ({ star, count: stars.count(index), state: owned[index] ? 'earned' : now[index] }));
  }

  render(ctx, { x, y, width }, simple) {
    const { title, first, gap, size, left, text, state: line } = StarPanel.size();
    const say = (words, values) => TutorialText.pick(words, simple, values);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = MOON_COLORS.muted;
    TextFit.fillLine(ctx, say(ARENA_TEXT.stars), x, y + title.y, width, title.size);
    this.rows().forEach(({ star, count, state }, index) => {
      const top = y + first + index * gap;
      MoonSign.draw(ctx, 'star', x + size + 1, top, size, state === 'earned' ? MOON_COLORS.starOn : MOON_COLORS.starOff);
      ctx.fillStyle = MOON_COLORS.text;
      TextFit.fillLine(ctx, say(star.text, { need: star.need }), x + left, top + 1, width - left, text, { minSize: 20 });
      ctx.fillStyle = COLORS[state];
      const words = state === 'open' && count !== null ? say(ARENA_TEXT.starCount, { count, need: star.need }) : say(WORDS[state]);
      TextFit.fillLine(ctx, words, x + left, top + line.drop, width - left, line.size, { bold: true, minSize: 20 });
    });
    ctx.restore();
  }
}
