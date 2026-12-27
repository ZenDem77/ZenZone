import { CONFIG } from '../data/config.js';
import { TOUCH, TOUCH_TEXT } from '../data/touch.js';
import { Easing } from '../cinematics/Easing.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from './TextFit.js';

export class TurnPhone {
  static render(ctx, time, simple) {
    const { width, height } = CONFIG.canvas;
    const { size, note, y, noteY, phone, period, color, soft, back, glow } = TOUCH.turn;
    const share = (time % period) / period;
    const turn = Easing.inOut(Easing.clamp01((share - 0.2) / 0.35));
    ctx.save();
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, phone.y);
    ctx.rotate(-turn * Math.PI / 2);
    ctx.lineWidth = phone.line;
    ctx.strokeStyle = color;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.roundRect(-phone.width / 2, -phone.height / 2, phone.width, phone.height, phone.corner);
    ctx.stroke();
    ctx.globalAlpha = 0.25 + 0.5 * turn;
    ctx.beginPath();
    ctx.roundRect(-phone.width / 2 + phone.screen, -phone.height / 2 + phone.screen, phone.width - phone.screen * 2, phone.height - phone.screen * 2, phone.corner / 2);
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    TextFit.fillLine(ctx, TutorialText.pick(TOUCH_TEXT.turn, simple), width / 2, y, width - 80, size, { bold: true });
    ctx.fillStyle = soft;
    TextFit.fillLine(ctx, TutorialText.pick(TOUCH_TEXT.turnNote, simple), width / 2, noteY, width - 80, note);
    ctx.restore();
  }
}
