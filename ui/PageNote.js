import { CONFIG } from '../data/config.js';
import { PAGE_NOTE } from '../data/friends.js';
import { FRIENDS } from '../data/song.js';
import { PAGE_NOTES } from '../data/storyText.js';
import { ParchmentRenderer } from '../guide/ParchmentRenderer.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from './TextFit.js';

export class PageNote {
  constructor() {
    this.parchment = new ParchmentRenderer(PAGE_NOTE.seed);
    this.clear();
  }

  clear() {
    this.index = null;
    this.age = 0;
  }

  show(index) {
    this.index = PAGE_NOTES[index] ? index : null;
    this.age = 0;
  }

  update(dt) {
    if (this.index === null) return;
    this.age += dt;
    if (this.age >= PAGE_NOTE.time) this.clear();
  }

  render(ctx, simple) {
    if (this.index === null) return;
    const { x, y, width, time, fade, slide } = PAGE_NOTE;
    const shown = Math.min(1, this.age / fade, (time - this.age) / fade);
    ctx.save();
    ctx.globalAlpha *= Math.max(0, shown);
    PageNote.draw(ctx, this.parchment, PAGE_NOTES[this.index], x - slide * (1 - shown), y, width, simple);
    ctx.restore();
  }

  static height(ctx, note, width, simple, { padding, size, lineHeight } = PAGE_NOTE) {
    ctx.font = TextFit.font(size, { family: CONFIG.characterScreen.font });
    const rows = TextFit.lines(ctx, TutorialText.pick(note.text, simple), width - padding * 2).length;
    return padding * 2 + (rows + (note.reply ? 2 : 0)) * lineHeight;
  }

  static draw(ctx, parchment, note, x, y, width, simple, look = PAGE_NOTE) {
    const { padding, size, lineHeight } = look;
    const { ink, small } = PAGE_NOTE;
    const family = CONFIG.characterScreen.font;
    const pick = (entry) => TutorialText.pick(entry, simple);
    ctx.save();
    parchment.render(ctx, x, y, width, PageNote.height(ctx, note, width, simple, look));
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = TextFit.font(size, { family });
    ctx.fillStyle = ink[note.friend];
    const rows = TextFit.lines(ctx, pick(note.text), width - padding * 2);
    rows.forEach((row, index) => ctx.fillText(row, x + padding, y + padding + index * lineHeight));
    if (note.reply) {
      const top = y + padding + rows.length * lineHeight;
      ctx.font = TextFit.font(size - 4, { family });
      ctx.fillStyle = small;
      ctx.fillText(pick(note.reply), x + padding + 14, top + 3);
      ctx.font = TextFit.font(size, { family });
      let left = x + padding;
      [...pick(note.chorus)].forEach((letter, index) => {
        ctx.fillStyle = ink[FRIENDS[index % FRIENDS.length]];
        ctx.fillText(letter, left, top + lineHeight + Math.sin(index * 2.1) * 1.6);
        left += ctx.measureText(letter).width;
      });
    }
    ctx.restore();
  }
}
