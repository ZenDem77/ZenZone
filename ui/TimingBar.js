import { CONFIG } from '../data/config.js';
import { KATANA_PARRY } from '../data/katana/combat.js';
import { MOON } from '../data/katana/moon.js';
import { SCROLL_COLORS } from '../data/katana/scroll.js';
import { SCROLL_PAGE, TIMING_BAR, TIMING_TEXT } from '../data/katana/scrollPage.js';
import { MoonShape } from '../render/MoonShape.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class TimingBar {
  static kindOf(attackType, chapterId) {
    if (attackType !== 'red' && attackType !== 'gold') return null;
    if (chapterId === 'flicker') return 'slip';
    return attackType === 'red' ? 'dodge' : 'both';
  }

  static zones(kind, slip = 0) {
    if (kind === 'dodge') return [{ id: 'dodge', from: CONFIG.feel.dodgeWindow, to: 0, bright: true }];
    if (kind === 'slip') return [{ id: 'slip', from: slip, to: 0, bright: true }];
    const { window } = CONFIG.defend;
    return [{ id: 'parry', from: window, to: KATANA_PARRY.perfect, bright: kind !== 'perfect' }, { id: 'perfect', from: KATANA_PARRY.perfect, to: 0, bright: kind === 'perfect' || kind === 'both' }];
  }

  static frame(ctx, { x, y, width, height }) {
    ctx.fillStyle = TIMING_BAR.track;
    ctx.strokeStyle = TIMING_BAR.line;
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

  static renderHit(ctx, box, { kind, left = null, marks = [], simple = false, slip = 0 }) {
    const { span, zones: colors, dim, mark } = TIMING_BAR;
    const at = (seconds) => box.x + box.width * (1 - Math.min(span, Math.max(0, seconds)) / span);
    const pick = (id) => TutorialText.pick(TIMING_TEXT[id], simple);
    const base = ctx.globalAlpha;
    ctx.save();
    TimingBar.frame(ctx, box);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.width, box.height, box.height / 2);
    ctx.clip();
    TimingBar.zones(kind, slip).forEach(({ id, from, to, bright }) => {
      ctx.globalAlpha = base * (bright ? 0.95 : dim);
      ctx.fillStyle = colors[id];
      ctx.fillRect(at(from), box.y, at(to) - at(from), box.height);
    });
    ctx.restore();
    const under = box.y + box.height + 5;
    TimingBar.zones(kind, slip).forEach(({ id, from, to, bright }) => {
      ctx.globalAlpha = base * (bright ? 1 : 0.6);
      TimingBar.label(ctx, `${pick(id)} ${from}s`, (at(from) + at(to)) / 2, under, colors[id]);
    });
    ctx.globalAlpha = base;
    TimingBar.label(ctx, pick('hit'), box.x + box.width + 8, box.y + 1, SCROLL_COLORS.soft, 'left');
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
    if (left !== null && left <= span) TimingBar.head(ctx, at(left), box, SCROLL_COLORS.ink);
    ctx.restore();
  }

  static renderCharge(ctx, box, { phases, elapsed = null, reached = -1 }) {
    const span = phases.at(-1).time * 1.12;
    const at = (seconds) => box.x + box.width * Math.min(1, seconds / span);
    ctx.save();
    TimingBar.frame(ctx, box);
    if (elapsed !== null) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.width, box.height, box.height / 2);
      ctx.clip();
      ctx.fillStyle = SCROLL_COLORS.line;
      ctx.fillRect(box.x, box.y, at(elapsed) - box.x, box.height);
      ctx.restore();
    }
    phases.forEach(({ time }, index) => {
      if (index === 0) return;
      const x = at(time);
      ctx.fillStyle = SCROLL_COLORS.ink;
      ctx.fillRect(x - 0.8, box.y, 1.6, box.height);
      ctx.save();
      ctx.translate(x, box.y + box.height / 2);
      MoonShape.render(ctx, box.height * 0.72, MOON.lit[MOON.phases[index].points], { colors: MOON.colors, tilt: MOON.gauge.tilt, line: 1.3, back: 0.95, opacity: reached >= index || elapsed === null ? 1 : 0.55 });
      ctx.restore();
      TimingBar.label(ctx, `${time}s`, x, box.y + box.height + 7, SCROLL_COLORS.soft);
    });
    if (elapsed !== null) TimingBar.head(ctx, at(elapsed), box, SCROLL_COLORS.ink);
    ctx.restore();
  }
}
