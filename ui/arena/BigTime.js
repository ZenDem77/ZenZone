import { TextFit } from '../TextFit.js';

const DIGITS = [...'0123456789'];
const SHARP = 2;

export class BigTime {
  constructor() {
    this.key = null;
    this.halo = null;
  }

  static spots(ctx, words, size) {
    ctx.font = TextFit.font(size, { bold: true });
    const wide = Math.max(...DIGITS.map((digit) => ctx.measureText(digit).width));
    let at = 0;
    const letters = [...words].map((letter) => {
      const width = /[0-9–]/.test(letter) ? wide : ctx.measureText(letter).width + size * 0.05;
      at += width;
      return { letter, x: at - width / 2 };
    });
    return { letters, width: at };
  }

  static width(ctx, words, size) {
    ctx.save();
    const { width } = BigTime.spots(ctx, words, size);
    ctx.restore();
    return width;
  }

  static fill(ctx, words, x, y, size, color, align = 'left') {
    ctx.save();
    const { letters, width } = BigTime.spots(ctx, words, size);
    const left = align === 'center' ? x - width / 2 : x;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    letters.forEach(({ letter, x: at }) => ctx.fillText(letter, left + at, y));
    ctx.restore();
    return width;
  }

  glow(words, width, size, color, reach) {
    const key = [words, size, color, reach].join();
    if (this.key === key) return this.halo;
    const pad = reach * 3;
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil((width + pad * 2) * SHARP), height: Math.ceil((size + pad * 2) * SHARP) });
    const ctx = canvas.getContext('2d');
    ctx.scale(SHARP, SHARP);
    ctx.shadowColor = color;
    ctx.shadowBlur = reach * SHARP;
    BigTime.fill(ctx, words, pad, size / 2 + pad, size, color);
    Object.assign(this, { key, halo: { canvas, pad } });
    return this.halo;
  }

  render(ctx, words, x, y, size, color, { align = 'left', glow = 0 } = {}) {
    if (glow > 0) {
      const width = BigTime.width(ctx, words, size);
      const { canvas, pad } = this.glow(words, width, size, color, glow);
      const left = align === 'center' ? x - width / 2 : x;
      ctx.drawImage(canvas, left - pad, y - size / 2 - pad, width + pad * 2, size + pad * 2);
    }
    return BigTime.fill(ctx, words, x, y, size, color, align);
  }
}
