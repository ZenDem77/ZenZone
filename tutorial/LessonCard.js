import { CONFIG } from '../data/config.js';
import { TutorialText } from './TutorialText.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { TextFit } from '../ui/TextFit.js';
import { UiSounds } from '../ui/UiSounds.js';
import { TouchTargets } from '../systems/TouchTargets.js';

export class LessonCard {
  constructor(lesson, x, y, order) {
    this.lesson = lesson;
    this.x = x;
    this.y = y;
    this.order = order;
    this.hover = 0;
  }

  get settings() {
    return CONFIG.tutorial.hub;
  }

  get available() {
    return this.lesson.steps.length > 0;
  }

  contains(point) {
    const { width, height } = this.settings.card;
    return point.x >= this.x && point.x <= this.x + width && point.y >= this.y && point.y <= this.y + height;
  }

  isHovered(mouse) {
    return this.available && this.contains(mouse);
  }

  update(realDt, mouse) {
    if (this.isHovered(mouse)) UiSounds.hover(`lesson-${this.lesson.id}`);
    const step = realDt / this.settings.hover.duration;
    this.hover = Math.max(0, Math.min(1, this.hover + (this.isHovered(mouse) ? step : -step)));
  }

  appear(time) {
    const { stagger, duration } = this.settings.slideIn;
    const progress = Math.max(0, Math.min(1, (time - this.order * stagger) / duration));
    const c1 = CONFIG.heavyAttack.poseOvershoot;
    const eased = progress === 0 ? 0 : 1 + (c1 + 1) * (progress - 1) ** 3 + c1 * (progress - 1) ** 2;
    return { progress, eased };
  }

  render(ctx, time, { simple, finished, startHere }) {
    const { card, slideIn, hover, check, badge } = this.settings;
    const { theme } = CONFIG;
    const { progress, eased } = this.appear(time);
    if (progress <= 0) return;
    if (this.available) TouchTargets.add({ x: this.x, y: this.y, ...card });
    const scale = 1 + (hover.scale - 1) * this.hover;
    const centerX = this.x + card.width / 2;
    const centerY = this.y + card.height / 2 + slideIn.distance * (1 - eased);
    ctx.save();
    ctx.globalAlpha = Math.min(1, progress * 2) * (this.available ? 1 : 0.55);
    ctx.translate(centerX, centerY);
    ctx.scale(scale, scale);
    ctx.translate(-card.width / 2, -card.height / 2);
    ThemePanel.parchment(ctx, 0, 0, card.width, card.height, card.seed + (this.order % 5));
    if (this.hover > 0) {
      ctx.save();
      ctx.globalAlpha *= this.hover;
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(7, 7, card.width - 14, card.height - 14);
      ctx.restore();
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const { padding, titleY, nameY, summaryTop, badgeGap } = card;
    const textWidth = card.width - padding * 2;
    const titleWidth = finished ? textWidth - (check.radius * 2 + badgeGap) : textWidth;
    ctx.fillStyle = theme.textMuted;
    TextFit.fillLine(ctx, TutorialText.pick(TUTORIAL_UI.lessonOf, simple, this.lesson), padding, titleY, titleWidth, 13);
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, TutorialText.pick(this.lesson.title, simple), padding, nameY, titleWidth, 20, { bold: true });
    ctx.fillStyle = theme.textMuted;
    const summaryBottom = startHere ? card.height - badge.height - 10 - badgeGap : card.height - padding;
    TextFit.fillBlock(ctx, TutorialText.pick(this.available ? this.lesson.summary : TUTORIAL_UI.comingSoon, simple), padding, summaryTop, textWidth, summaryBottom - summaryTop, 14);
    if (startHere) this.renderBadge(ctx, badge, card, TutorialText.pick(TUTORIAL_UI.startHere, simple));
    if (finished) this.renderCheck(ctx, check, card);
    ctx.restore();
  }

  renderBadge(ctx, badge, card, label) {
    const { theme } = CONFIG;
    ctx.font = `bold 12px ${theme.font}`;
    const width = ctx.measureText(label).width + 16;
    const y = card.height - badge.height - 10;
    ctx.beginPath();
    ctx.roundRect(14, y, width, badge.height, badge.height / 2);
    ctx.fillStyle = badge.color;
    ctx.fill();
    ctx.fillStyle = badge.textColor;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 22, y + badge.height / 2 + 0.5);
  }

  renderCheck(ctx, check, card) {
    const x = card.width - check.radius - 10;
    const y = check.radius + 10;
    ctx.beginPath();
    ctx.arc(x, y, check.radius, 0, Math.PI * 2);
    ctx.fillStyle = check.color;
    ctx.fill();
    ctx.strokeStyle = CONFIG.theme.buttonText;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - check.radius * 0.45, y);
    ctx.lineTo(x - check.radius * 0.1, y + check.radius * 0.38);
    ctx.lineTo(x + check.radius * 0.5, y - check.radius * 0.35);
    ctx.stroke();
  }
}
