import { ARENA_REWARD_LINE } from '../../data/arena.js';
import { ARENA_TEXT } from '../../data/arenaText.js';
import { MOON_COLORS } from '../../data/moonglassScreen.js';
import { ArenaReward } from '../../systems/ArenaReward.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { ItemIcon } from '../ItemIcon.js';
import { TextFit } from '../TextFit.js';

export class RewardLine {
  static render(ctx, entry, words, { x, y, width, simple, align = 'center', bright = false }) {
    const item = ArenaReward.item(entry);
    const { size, icon, gap } = ARENA_REWARD_LINE;
    const line = TutorialText.pick(ARENA_TEXT[words], simple, { item: item.name, limit: item.stackLimit });
    const room = width - icon * 2 - gap;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = TextFit.font(size, { bold: true });
    const across = icon * 2 + gap + Math.min(room, ctx.measureText(line).width);
    const left = align === 'center' ? x - across / 2 : x;
    ItemIcon.draw(ctx, item, left + icon, y, icon);
    ctx.fillStyle = bright ? MOON_COLORS.prize : MOON_COLORS.muted;
    TextFit.fillLine(ctx, line, left + icon * 2 + gap, y + 1, room, size, { bold: true, minSize: 20 });
    ctx.restore();
  }
}
