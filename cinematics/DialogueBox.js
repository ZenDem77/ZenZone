import { CONFIG } from '../data/config.js';
import { DIALOGUE } from '../data/friends.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { STORY_PROMPTS } from '../data/storyText.js';
import { FriendRenderer } from '../render/FriendRenderer.js';
import { ResidentRenderer } from '../render/ResidentRenderer.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from '../ui/TextFit.js';
import { Easing } from './Easing.js';
import { StoryVoice } from './StoryVoice.js';

export class DialogueBox {
  constructor(lines, { simple = false, canSkip = true, sound = () => {}, onLine = () => {} } = {}) {
    this.lines = lines;
    this.simple = simple;
    this.canSkip = canSkip;
    this.sound = sound;
    this.onLine = onLine;
    this.index = -1;
    this.age = 0;
    this.time = 0;
    this.blipIn = 0;
    this.closing = 0;
    this.next();
  }

  get line() {
    return this.lines[Math.min(this.index, this.lines.length - 1)];
  }

  get finished() {
    return this.index >= this.lines.length;
  }

  get gone() {
    return this.finished && this.closing >= DIALOGUE.portrait.time;
  }

  get text() {
    return TutorialText.pick(this.line.text, this.simple, TutorialText.values());
  }

  get shown() {
    const wait = this.line.hush ? DIALOGUE.hushWait : 0;
    return Math.floor(Math.max(0, this.age - wait) * (this.simple ? DIALOGUE.simpleRate : DIALOGUE.rate));
  }

  get speaking() {
    return !this.finished && this.shown > 0 && this.shown < this.text.length;
  }

  get complete() {
    return this.shown >= this.text.length;
  }

  next() {
    const before = this.lines[this.index]?.who;
    this.index++;
    this.age = 0;
    this.blipIn = 0;
    if (this.finished) return;
    if (this.line.who !== before) this.time = 0;
    this.onLine(this.line);
  }

  static pressed(input) {
    return [RESIDENT_RULES.key, 'Mouse0'].some((key) => input.wasPressed(key));
  }

  update(dt, input) {
    if (this.finished) {
      this.closing += dt;
      return;
    }
    this.time += dt;
    this.age += dt;
    if (this.speaking) {
      this.blipIn -= dt;
      if (this.blipIn <= 0) {
        this.blipIn = StoryVoice.of(this.line.who).sound === 'mumble' ? DIALOGUE.blip * 5 : DIALOGUE.blip;
        StoryVoice.speak(this.line.who, this.sound);
      }
    }
    if (!DialogueBox.pressed(input)) return;
    if (!this.complete) this.age = 1e4;
    else {
      this.sound('uiTick');
      this.next();
    }
  }

  close() {
    this.index = this.lines.length;
  }

  render(ctx) {
    const { panel, portrait, text, name, hint } = DIALOGUE;
    const { width, height } = CONFIG.canvas;
    const { line } = this;
    const voice = StoryVoice.of(line.who);
    const arrived = Easing.out(Easing.clamp01(this.time / portrait.time)) * (1 - Easing.clamp01(this.closing / portrait.time));
    ctx.save();
    ctx.globalAlpha *= 1 - Easing.clamp01(this.closing / portrait.time);
    const shade = ctx.createLinearGradient(0, height - panel.height, 0, height);
    shade.addColorStop(0, 'rgba(7, 6, 15, 0)');
    shade.addColorStop(0.45, `rgba(7, 6, 15, ${panel.opacity})`);
    shade.addColorStop(1, panel.color);
    ctx.fillStyle = shade;
    ctx.fillRect(0, height - panel.height, width, panel.height);
    ctx.save();
    ctx.globalAlpha *= arrived;
    ctx.translate(portrait.x - portrait.slide * (1 - arrived), portrait.y + Math.sin(this.time * 1.7) * 2);
    this.renderPortrait(ctx, voice, line);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = voice.color;
    ctx.font = `bold ${name.size}px ${CONFIG.theme.font}`;
    ctx.fillText(voice.name, text.x, name.y);
    ctx.textBaseline = 'top';
    ctx.fillStyle = text.color;
    const block = TextFit.fitBlock(ctx, this.text, text.width, text.height, text.size, { family: CONFIG.theme.font });
    ctx.font = TextFit.font(block.size, { family: CONFIG.theme.font });
    let budget = this.shown;
    block.lines.forEach((row, index) => {
      if (budget > 0) ctx.fillText(row.slice(0, budget), text.x, text.y - 16 + index * block.lineHeight);
      budget -= row.length + 1;
    });
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `${hint.size}px ${CONFIG.theme.font}`;
    ctx.fillStyle = hint.color;
    const prompts = [this.complete ? STORY_PROMPTS.next : null, this.canSkip ? STORY_PROMPTS.skip : null].filter(Boolean).map((entry) => TutorialText.pick(entry, this.simple, TutorialText.values()));
    ctx.fillText(prompts.join('  ·  '), width - hint.right, height - hint.bottom);
    ctx.restore();
  }

  renderPortrait(ctx, { spec }, { who, face = 'talk' }) {
    const { scale } = DIALOGUE.portrait;
    const look = { face, time: this.time, speaking: this.speaking, gaze: { x: 2, y: 0 } };
    if (!spec) {
      FriendRenderer.figure(ctx, who, 0, 0, { ...look, scale });
      return;
    }
    ctx.scale(scale, scale);
    ResidentRenderer.figure(ctx, { ...spec, tool: 'none' }, RESIDENT_RULES.radius, { ...look, side: 1 });
  }
}
