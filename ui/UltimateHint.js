import { CONFIG } from '../data/config.js';
import { ULTIMATE_TEXT } from '../data/ultimateText.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class UltimateHint {
  constructor(width, height) {
    const { offsetX, offsetY, size } = CONFIG.skillCluster.icons.ultimate;
    this.x = width + offsetX;
    this.y = height + offsetY;
    this.radius = size / 2;
    this.reset();
  }

  get settings() {
    return CONFIG.skillCluster.ultimateHint;
  }

  reset() {
    this.noTarget = false;
    this.age = Infinity;
  }

  get active() {
    return this.age < this.settings.duration;
  }

  contains(mouse) {
    return Math.hypot(mouse.x - this.x, mouse.y - this.y) <= this.radius;
  }

  asked(input) {
    return Boolean(input.wasPressed(CONFIG.ultimate.key) || (input.wasPressed('Mouse0') && this.contains(input.mouse)));
  }

  show(noTarget = false) {
    this.noTarget = noTarget;
    this.age = this.active ? Math.min(this.age, this.settings.fade) : 0;
  }

  update(realDt) {
    this.age += realDt;
  }

  lines(ultimate, clock, simple) {
    const { charge, cooldown } = ultimate.missing(clock);
    if (this.noTarget) return charge === null && cooldown === null ? [TutorialText.pick(ULTIMATE_TEXT.noTarget, simple)] : [];
    const lines = [];
    if (charge !== null) lines.push(TutorialText.pick(ULTIMATE_TEXT.charge, simple, { chargePct: Math.floor(charge * 100) }));
    if (cooldown !== null) lines.push(TutorialText.pick(ULTIMATE_TEXT.cooldown, simple, { seconds: cooldown.toFixed(1) }));
    return lines;
  }

  render(ctx, ultimate, clock, simple) {
    if (!this.active || !ultimate) return;
    const lines = this.lines(ultimate, clock, simple);
    if (lines.length === 0) return;
    const { duration, fade, width, padding, gap, corner, lineHeight, titleSize, textSize, background, backgroundOpacity, outline, titleColor, textColor } = this.settings;
    const { font } = CONFIG.theme;
    const height = padding * 2 + lineHeight * (lines.length + 1);
    const top = this.y - this.radius - gap - height;
    ctx.save();
    ctx.globalAlpha *= Math.max(0, Math.min(1, this.age / fade, (duration - this.age) / fade));
    ctx.beginPath();
    ctx.roundRect(this.x - width / 2, top, width, height, corner);
    ctx.save();
    ctx.globalAlpha *= backgroundOpacity;
    ctx.fillStyle = background;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${titleSize}px ${font}`;
    ctx.fillStyle = titleColor;
    ctx.fillText(TutorialText.pick(this.noTarget ? ULTIMATE_TEXT.noTargetTitle : ULTIMATE_TEXT.title, simple), this.x, top + padding + lineHeight / 2);
    ctx.font = `${textSize}px ${font}`;
    ctx.fillStyle = textColor;
    lines.forEach((line, index) => ctx.fillText(line, this.x, top + padding + lineHeight * (index + 1.5)));
    ctx.restore();
  }
}
