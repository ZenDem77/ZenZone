import { CONFIG } from '../data/config.js';
import { KATANA_BOOK } from '../data/katana/book.js';
import { SCROLL_PAGE, TIMING_BAR } from '../data/katana/scrollPage.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class TimingBar {
  static kindOf(attackType, chapterId) {
    if (attackType !== 'red' && attackType !== 'gold') return null;
    if (chapterId === 'flicker' || chapterId === 'combo') return 'slip';
    return attackType === 'red' ? 'dodge' : 'both';
  }

  static zones(kind, slip = 0, { perfect } = KATANA_BOOK.bar) {
    if (kind === 'dodge') return [{ id: 'dodge', from: CONFIG.feel.dodgeWindow, to: 0, bright: true }];
    if (kind === 'slip') return [{ id: 'slip', from: slip, to: 0, bright: true }];
    const { window } = CONFIG.defend;
    return [{ id: 'parry', from: window, to: perfect, bright: kind !== 'perfect' }, { id: 'perfect', from: perfect, to: 0, bright: kind === 'perfect' || kind === 'both' }];
  }

  static frame(ctx, { x, y, width, height }, { track, line } = KATANA_BOOK.bar) {
    ctx.fillStyle = track;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.fill();
    ctx.stroke();
  }

  static label(ctx, value, x, y, color, align = 'center') {
    ctx.font = `bold ${SCROLL_PAGE.bar.label}px ${CONFIG.characterScreen.font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  static head(ctx, x, { y, height }, color) {
    const { width, over } = TIMING_BAR.head;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y - over, width, height + over * 2, width / 2);
    ctx.fill();
  }

  static renderHit(ctx, box, { kind, left = null, marks = [], simple = false, slip = 0, book = KATANA_BOOK }) {
    const { span, dim, mark } = TIMING_BAR;
    const { colors: tones, bar } = book;
    const { zones: colors } = bar;
    const at = (seconds) => box.x + box.width * (1 - Math.min(span, Math.max(0, seconds)) / span);
    const pick = (id) => TutorialText.pick(bar.text[id], simple);
    const base = ctx.globalAlpha;
    ctx.save();
    TimingBar.frame(ctx, box, bar);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.width, box.height, box.height / 2);
    ctx.clip();
    TimingBar.zones(kind, slip, bar).forEach(({ id, from, to, bright }) => {
      ctx.globalAlpha = base * (bright ? 0.95 : dim);
      ctx.fillStyle = colors[id];
      ctx.fillRect(at(from), box.y, at(to) - at(from), box.height);
    });
    ctx.restore();
    const under = box.y + box.height + 5;
    TimingBar.zones(kind, slip, bar).forEach(({ id, from, to, bright }) => {
      ctx.globalAlpha = base * (bright ? 1 : 0.6);
      TimingBar.label(ctx, `${pick(id)} ${from}s`, (at(from) + at(to)) / 2, under, colors[id]);
    });
    ctx.globalAlpha = base;
    TimingBar.label(ctx, pick('hit'), box.x + box.width + 8, box.y + 1, tones.soft, 'left');
    marks.forEach(({ seconds, color, opacity }) => {
      ctx.globalAlpha = base * opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(at(seconds), box.y - 2);
      ctx.lineTo(at(seconds) - mark.size, box.y - 2 - mark.size * 1.4);
      ctx.lineTo(at(seconds) + mark.size, box.y - 2 - mark.size * 1.4);
      ctx.closePath();
      ctx.fill();
    });
    ctx.globalAlpha = base;
    if (left !== null && left <= span) TimingBar.head(ctx, at(left), box, tones.ink);
    ctx.restore();
  }

  static renderCharge(ctx, box, { phases, elapsed = null, reached = -1, book = KATANA_BOOK }) {
    const { colors: tones, bar, sign } = book;
    const span = phases.at(-1).time * 1.12;
    const at = (seconds) => box.x + box.width * Math.min(1, seconds / span);
    ctx.save();
    TimingBar.frame(ctx, box, bar);
    if (elapsed !== null) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.width, box.height, box.height / 2);
      ctx.clip();
      ctx.fillStyle = tones.line;
      ctx.fillRect(box.x, box.y, at(elapsed) - box.x, box.height);
      ctx.restore();
    }
    phases.forEach(({ time }, index) => {
      if (index === 0) return;
      const x = at(time);
      ctx.fillStyle = tones.ink;
      ctx.fillRect(x - 0.8, box.y, 1.6, box.height);
      ctx.save();
      ctx.translate(x, box.y + box.height / 2);
      sign.phase(ctx, box.height * 0.72, index, reached >= index || elapsed === null);
      ctx.restore();
      TimingBar.label(ctx, `${time}s`, x, box.y + box.height + 7, tones.soft);
    });
    if (elapsed !== null) TimingBar.head(ctx, at(elapsed), box, tones.ink);
    ctx.restore();
  }
}
