import { MOVE_SIGN } from '../data/arena.js';
import { CONFIG } from '../data/config.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class MoveSign {
  constructor() {
    this.reset();
  }

  static place({ x, y, radius }, view, half) {
    const { lift, drop, top, side } = MOVE_SIGN;
    const above = y - radius - lift;
    return {
      x: Math.max(view.left + half + side, Math.min(view.right - half - side, x)),
      y: above < view.top + top ? y + radius + drop : above,
    };
  }

  reset() {
    this.shown = null;
  }

  update(boss) {
    const move = boss?.announced ?? null;
    if (!move) {
      if (this.shown) this.shown.fires = Math.min(this.shown.fires, boss?.time ?? 0);
      return;
    }
    if (this.shown?.at !== move.at) this.shown = { ...move, color: CONFIG.theme.telegraph[move.type] };
  }

  opacity(boss) {
    if (!this.shown || !boss?.alive || boss.stun?.active) return 0;
    const { enter, least, leave } = MOVE_SIGN;
    const { at, fires } = this.shown;
    const gone = boss.time - Math.max(fires, at + least);
    return Math.max(0, Math.min(1, (boss.time - at) / enter, 1 - gone / leave));
  }

  render(ctx, boss, view, simple) {
    const opacity = this.opacity(boss);
    if (opacity <= 0) return;
    const { size, line, slide, rule } = MOVE_SIGN;
    const { font, telegraphOutline } = CONFIG.theme;
    const { at, color, name } = this.shown;
    const text = TutorialText.pick(name, simple);
    const entered = Math.min(1, (boss.time - at) / MOVE_SIGN.enter);
    ctx.save();
    ctx.font = `bold italic ${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const half = ctx.measureText(text).width / 2;
    const { x, y } = MoveSign.place(boss, view, half + rule.over);
    ctx.globalAlpha = opacity;
    ctx.translate(x - slide * (1 - entered) ** 2, y);
    ctx.lineCap = 'round';
    for (const [paint, width] of [[telegraphOutline.color, rule.width + line], [color, rule.width]]) {
      ctx.strokeStyle = paint;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(-(half + rule.over) * entered, rule.drop);
      ctx.lineTo((half + rule.over) * entered, rule.drop);
      ctx.stroke();
    }
    ctx.strokeStyle = telegraphOutline.color;
    ctx.lineWidth = line;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = MOVE_SIGN.text;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
}
