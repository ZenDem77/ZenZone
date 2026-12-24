import { StoryVoice } from '../cinematics/StoryVoice.js';
import { CONFIG } from '../data/config.js';
import { SUBTITLE } from '../data/friends.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from './TextFit.js';

export class Subtitle {
  constructor(sound) {
    this.sound = sound;
    this.clear();
  }

  clear() {
    this.queue = [];
    this.line = null;
    this.age = 0;
    this.blipIn = 0;
  }

  get active() {
    return this.line !== null;
  }

  say(who, entry, simple) {
    const text = TutorialText.pick(entry, simple, TutorialText.values());
    this.queue.push({ who, text, time: SUBTITLE.base + text.length * SUBTITLE.perLetter });
    if (!this.line) this.next();
  }

  next() {
    this.line = this.queue.shift() ?? null;
    this.age = 0;
    this.blipIn = 0;
  }

  update(dt) {
    if (!this.line) return;
    this.age += dt;
    this.blipIn -= dt;
    if (this.blipIn <= 0 && this.age < this.line.text.length * SUBTITLE.perLetter * 0.7) {
      this.blipIn = StoryVoice.of(this.line.who).sound === 'mumble' ? 0.9 : 0.2;
      StoryVoice.speak(this.line.who, this.sound);
    }
    if (this.age >= this.line.time) this.next();
  }

  render(ctx, y = SUBTITLE.y) {
    if (!this.line) return;
    const { size, name, width, lineHeight, color, outline, outlineWidth, fade } = SUBTITLE;
    const { who, text, time } = this.line;
    const voice = StoryVoice.of(who);
    const centerX = CONFIG.canvas.width / 2;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, this.age / fade, Math.max(0, (time - this.age) / fade));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = outlineWidth;
    ctx.strokeStyle = outline;
    const { lines } = TextFit.fitBlock(ctx, text, width, lineHeight * 2.4, size, { family: CONFIG.theme.font });
    const top = y - (lines.length - 1) * lineHeight;
    ctx.font = `bold ${name}px ${CONFIG.theme.font}`;
    ctx.fillStyle = voice.color;
    ctx.strokeText(voice.name, centerX, top - lineHeight);
    ctx.fillText(voice.name, centerX, top - lineHeight);
    ctx.font = `${size}px ${CONFIG.theme.font}`;
    ctx.fillStyle = color;
    lines.forEach((row, index) => {
      ctx.strokeText(row, centerX, top + index * lineHeight);
      ctx.fillText(row, centerX, top + index * lineHeight);
    });
    ctx.restore();
  }
}
