import { CONFIG } from '../data/config.js';
import { ZEN_SPEECH } from '../data/zenLines.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Easing } from './Easing.js';

export class SpokenLine {
  constructor(lines, { simple = false, onWord = () => {}, onHush = () => {} } = {}) {
    const { word, gap } = ZEN_SPEECH;
    this.time = 0;
    this.onWord = onWord;
    this.onHush = onHush;
    let at = 0;
    this.parts = lines.map(({ text, silent = false }) => {
      const words = TutorialText.pick(text, simple).split(' ');
      const part = { words, silent, start: at, spoken: 0 };
      at += (words.length - 1) * word + gap;
      return part;
    });
    this.parts.forEach((part, index) => { part.end = this.parts[index + 1]?.start ?? part.start + (part.words.length - 1) * word + ZEN_SPEECH.hold; });
  }

  get duration() {
    return this.parts.at(-1).end;
  }

  get finished() {
    return this.time >= this.duration;
  }

  get current() {
    return this.parts.findLast(({ start }) => this.time >= start);
  }

  update(dt) {
    this.time += dt;
    for (const part of this.parts) {
      while (part.spoken < part.words.length && this.time >= part.start + part.spoken * ZEN_SPEECH.word) {
        if (part.silent && part.spoken === 0) this.onHush();
        if (!part.silent) this.onWord();
        part.spoken++;
      }
    }
  }

  render(ctx, x, y, size) {
    if (this.finished) return;
    const { fadeIn, fadeOut, rise, color, outline, outlineWidth, word } = ZEN_SPEECH;
    const { words, start, end } = this.current;
    const last = end >= this.duration;
    const leaving = Easing.clamp01((end - this.time) / (last ? fadeOut : fadeOut / 2));
    ctx.save();
    ctx.font = `italic bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = outlineWidth * Math.min(1, size / 24);
    ctx.strokeStyle = outline;
    ctx.fillStyle = color;
    const base = ctx.globalAlpha;
    let left = x - ctx.measureText(words.join(' ')).width / 2;
    words.forEach((text, index) => {
      const shown = Easing.clamp01((this.time - start - index * word) / fadeIn);
      if (shown > 0) {
        const top = y + rise * (1 - shown);
        ctx.globalAlpha = base * shown * leaving;
        ctx.strokeText(text, left, top);
        ctx.fillText(text, left, top);
      }
      left += ctx.measureText(`${text} `).width;
    });
    ctx.restore();
  }
}
