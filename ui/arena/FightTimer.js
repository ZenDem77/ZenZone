import { ARENA_TEXT } from '../../data/arenaText.js';
import { FIGHT_TIMER } from '../../data/moonglassScreen.js';
import { MoonDisc } from '../../render/arena/MoonDisc.js';
import { ClearTime } from '../../systems/ClearTime.js';
import { MoonRank } from '../../systems/MoonRank.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { OutlinedText } from '../OutlinedText.js';

export class FightTimer {
  static wanes(entry, before, time) {
    return MoonRank.of(entry, before) !== MoonRank.of(entry, time);
  }

  static look(entry, time) {
    const rank = MoonRank.of(entry, time);
    const passed = MoonRank.limit(entry, rank + 1);
    const share = passed === null ? 1 : Math.min(1, (time - passed) / FIGHT_TIMER.wane);
    return share < 1 ? MoonRank.between(rank + 1, rank, share) : MoonRank.look(rank);
  }

  static render(ctx, { entry, time, best, simple, clock }) {
    const { x, moon, time: big, best: small, rank: line } = FIGHT_TIMER;
    const left = ScreenFit.edge + x;
    const say = (words, values) => TutorialText.pick(words, simple, values);
    const rank = MoonRank.of(entry, time);
    const limit = MoonRank.limit(entry, rank);
    const name = say(ARENA_TEXT.ranks[rank]);
    ctx.save();
    MoonDisc.render(ctx, left + moon.x, moon.y, moon.radius, FightTimer.look(entry, time), clock);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, ClearTime.text(time), left + big.x, big.y, big.size);
    if (best !== null) OutlinedText.render(ctx, say(ARENA_TEXT.timerBest, { time: ClearTime.text(best) }), left + small.x, small.y, small.size);
    OutlinedText.render(ctx, limit === null ? name : say(ARENA_TEXT.timerRank, { rank: name, left: Math.ceil(limit - time) }), left, line.y, line.size);
    ctx.restore();
  }
}
