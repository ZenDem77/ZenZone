import { STUN_COUNTER } from '../../data/arena.js';
import { ARENA_TEXT } from '../../data/arenaText.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { OutlinedText } from '../OutlinedText.js';

export class StunCounter {
  static get rect() {
    const { x, y, width, height } = STUN_COUNTER;
    return { x: ScreenFit.edge + x, y, width, height };
  }

  static render(ctx, { hits, damage, best, simple, opacity = 1 }) {
    if (opacity <= 0) return;
    const { x, y } = StunCounter.rect;
    const say = (text, values) => TutorialText.pick(text, simple, values);
    const isBest = damage > 0 && damage >= best;
    const rows = [
      [say(ARENA_TEXT.stunHits, { hits }), STUN_COUNTER.hits],
      [WholeNumber.text(damage), STUN_COUNTER.damage],
      ...(isBest ? [[say(ARENA_TEXT.stunNewBest), STUN_COUNTER.best]] : best > 0 ? [[say(ARENA_TEXT.stunBest, { damage: WholeNumber.text(best) }), STUN_COUNTER.best]] : []),
    ];
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    rows.forEach(([text, { y: down, size }]) => OutlinedText.render(ctx, text, x, y + down, size));
    ctx.restore();
  }
}
