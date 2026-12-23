import { APEX_AI, ZEN_TEXT } from '../data/zen.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { RisingText } from './RisingText.js';

export class ZenNote {
  static render(ctx, boss, simple) {
    const { notedAt = -Infinity } = boss.brain;
    if (!boss.alive || notedAt === -Infinity) return;
    const { note } = APEX_AI;
    const reach = boss.radius + note.offset;
    const above = boss.y - reach - note.rise > note.top;
    RisingText.render(ctx, TutorialText.pick(ZEN_TEXT.sameSide, simple), boss.x, above ? boss.y - reach : boss.y + reach, boss.time - notedAt, note);
  }
}
