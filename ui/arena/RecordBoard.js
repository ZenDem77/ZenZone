import { ARENA_TEXT } from '../../data/arenaText.js';
import { CLASSES } from '../../data/classes.js';
import { BOSS_SCREEN, MOON_COLORS } from '../../data/moonglassScreen.js';
import { MoonDisc } from '../../render/arena/MoonDisc.js';
import { MoonSign } from '../../render/MoonSign.js';
import { ArenaReward } from '../../systems/ArenaReward.js';
import { ClearTime } from '../../systems/ClearTime.js';
import { MoonRank } from '../../systems/MoonRank.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';
import { BigTime } from './BigTime.js';
import { RewardLine } from './RewardLine.js';

const REWARD_WORDS = { open: 'rewardOpen', waiting: 'rewardWaits', given: 'rewardGiven' };

export class RecordBoard {
  constructor() {
    this.time = new BigTime();
  }

  static by({ classId, level, date }, simple) {
    const { name } = CLASSES.find(({ id }) => id === classId);
    return TutorialText.pick(ARENA_TEXT.by, simple, { class: name, level, date: ClearTime.day(date) });
  }

  static nextLine(entry, rank, simple) {
    const limit = MoonRank.limit(entry, rank + 1);
    if (rank === 0) return '';
    if (limit === null) return TutorialText.pick(ARENA_TEXT.highest, simple);
    return TutorialText.pick(ARENA_TEXT.nextRank, simple, { rank: TutorialText.pick(ARENA_TEXT.ranks[rank + 1], simple), time: ClearTime.limit(limit) });
  }

  render(ctx, entry, x, { run, simple, clock }) {
    const record = run.arena.record(entry.id);
    const { board, stars, reward } = BOSS_SCREEN;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    this.renderTime(ctx, entry, record, x, simple, clock);
    this.renderStun(ctx, record, x, simple);
    BOSS_SCREEN.rules.forEach((y) => RecordBoard.renderRule(ctx, x, y, board.width));
    entry.stars.forEach((star, index) => {
      const y = stars.y + index * stars.gap;
      const earned = record.stars[index];
      MoonSign.draw(ctx, 'star', x + stars.size + 1, y, stars.size, earned ? MOON_COLORS.starOn : MOON_COLORS.starOff);
      ctx.fillStyle = earned ? MOON_COLORS.text : MOON_COLORS.muted;
      TextFit.fillLine(ctx, TutorialText.pick(star.text, simple, { need: star.need }), x + stars.left, y + 1, board.width - stars.left, stars.text, { minSize: 20 });
    });
    const prize = ArenaReward.state(entry, run.arena);
    if (prize) RewardLine.render(ctx, entry, REWARD_WORDS[prize], { x, y: reward.y, width: board.width, simple, align: 'left', bright: prize !== 'open' });
    ctx.restore();
  }

  renderTime(ctx, entry, record, x, simple, clock) {
    const { best, time, rank, by, board } = BOSS_SCREEN;
    const place = MoonRank.of(entry, record.time);
    const look = MoonRank.look(place);
    const beaten = place > 0;
    const tone = look.gold ? MOON_COLORS.gold : MOON_COLORS.text;
    ctx.fillStyle = MOON_COLORS.muted;
    TextFit.fillLine(ctx, TutorialText.pick(ARENA_TEXT.best, simple), x, best.y, board.width, best.size);
    const wide = this.time.render(ctx, beaten ? ClearTime.text(record.time) : ClearTime.none, x - 4, time.y, time.size, beaten ? tone : MOON_COLORS.off, { glow: beaten ? time.glow : 0 });
    MoonDisc.render(ctx, x + wide + rank.gap, time.y - rank.up, rank.moon, look, clock);
    ctx.fillStyle = tone;
    TextFit.fillLine(ctx, TutorialText.pick(ARENA_TEXT.ranks[place], simple), x, rank.y, rank.width, rank.size, { bold: true });
    ctx.fillStyle = MOON_COLORS.muted;
    const line = beaten ? record.by && RecordBoard.by(record.by, simple) : TutorialText.pick(ARENA_TEXT.lightIt, simple);
    if (line) TextFit.fillLine(ctx, line, x, by.y, board.width, by.size);
    ctx.textAlign = 'right';
    TextFit.fillLine(ctx, RecordBoard.nextLine(entry, place, simple), x + board.width, rank.y, board.width - rank.width, rank.next);
    ctx.textAlign = 'left';
  }

  renderStun(ctx, { stun: damage }, x, simple) {
    const { stun } = BOSS_SCREEN;
    const words = TutorialText.pick(ARENA_TEXT.stun, simple);
    ctx.fillStyle = MOON_COLORS.muted;
    ctx.font = TextFit.font(stun.label);
    ctx.fillText(words, x, stun.y + 2);
    const left = x + ctx.measureText(words).width + stun.gap;
    BigTime.fill(ctx, damage > 0 ? WholeNumber.text(damage) : '–', left, stun.y, stun.size, damage > 0 ? MOON_COLORS.soft : MOON_COLORS.off);
  }

  static renderRule(ctx, x, y, width) {
    const line = ctx.createLinearGradient(x, 0, x + width, 0);
    line.addColorStop(0, MOON_COLORS.line);
    line.addColorStop(1, `${MOON_COLORS.line}00`);
    ctx.fillStyle = line;
    ctx.fillRect(x, y, width, 1.5);
  }
}
