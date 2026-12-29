import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { ScreenTitle } from '../ScreenTitle.js';
import { TextFit } from '../TextFit.js';

export class JournalStage {
  static get look() {
    return JOURNAL_VIEW.stage;
  }

  static sway(time, reach, rate = 2) {
    return Math.sin(time * rate) * reach;
  }

  static ground(ctx, x) {
    const { y, groundY } = JournalStage.look;
    const { light, ground } = CHARACTER_VIEW.figure;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, light.radius);
    glow.addColorStop(0, light.inner);
    glow.addColorStop(1, light.outer);
    ctx.save();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, light.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha *= ground.opacity;
    ctx.fillStyle = ground.color;
    ctx.strokeStyle = ground.rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, groundY, ground.width / 2, ground.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  static caption(ctx, { x, room }, { title, note = '', lines = [] }) {
    const { title: head, note: under, text, margin } = JournalStage.look;
    const width = room - margin * 2;
    const rows = (value, look) => {
      ctx.save();
      ctx.font = TextFit.font(look.size, { family: CONFIG.characterScreen.font });
      const wrapped = value ? TextFit.lines(ctx, value, width) : [];
      ctx.restore();
      return wrapped;
    };
    const write = (value, look, y, bold = false) => ScreenTitle.write(ctx, value, x, { ...look, y }, { bold, width, align: 'center' });
    const notes = rows(note, under);
    const shift = Math.max(0, notes.length - 1) * under.row;
    write(title, head, head.y, true);
    notes.forEach((line, index) => write(line, under, under.y + index * under.row));
    lines.flatMap((line) => rows(line, text)).forEach((line, index) => write(line, text, text.y + shift + index * text.row));
  }
}
