import { CONFIG } from '../data/config.js';
import { GLOSSARY_TERMS } from '../data/glossary.js';
import { RichText } from './RichText.js';
import { TutorialText } from './TutorialText.js';
import { UiSounds } from '../ui/UiSounds.js';

export class GlossaryCard {
  constructor() {
    this.termId = null;
    this.rect = null;
    this.closeRect = null;
    this.boxes = [];
  }

  static find(termId) {
    return GLOSSARY_TERMS.find((entry) => entry.id === termId) ?? null;
  }

  get open() {
    return this.termId !== null;
  }

  show(termId) {
    if (!GlossaryCard.find(termId)) return;
    this.termId = termId;
    UiSounds.emit('uiOpen');
  }

  close() {
    if (this.open) UiSounds.emit('uiClose');
    this.termId = null;
    this.rect = null;
  }

  contains(point) {
    const { rect } = this;
    return Boolean(rect) && point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
  }

  click(point) {
    if (!this.open) return false;
    const { closeRect } = this;
    const onClose = closeRect && Math.hypot(point.x - closeRect.x, point.y - closeRect.y) <= closeRect.radius;
    const link = RichText.termAt(this.boxes, point);
    if (link && !onClose) this.show(link);
    else if (onClose || !this.contains(point)) this.close();
    return true;
  }

  render(ctx, { simple, values, top }) {
    const entry = GlossaryCard.find(this.termId);
    if (!entry) return;
    const settings = CONFIG.tutorial.glossaryCard;
    const { theme } = CONFIG;
    const size = TutorialText.size(simple);
    const lineHeight = size * settings.lineGap;
    const titleSize = Math.max(settings.titleSize, size + 4);
    ctx.save();
    ctx.font = `bold ${size}px ${theme.font}`;
    const layout = RichText.layout(ctx, TutorialText.pickRich(entry.definition, simple, values), settings.width - settings.padding * 2);
    const height = settings.padding * 2 + titleSize + settings.gap / 2 + layout.lines.length * lineHeight;
    const x = (CONFIG.canvas.width - settings.width) / 2;
    const y = top + settings.gap;
    this.rect = { x, y, width: settings.width, height };
    ctx.beginPath();
    ctx.roundRect(x, y, settings.width, height, settings.radius);
    ctx.fillStyle = theme.panel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = settings.border;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${titleSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(entry.term, simple, values), x + settings.padding, y + settings.padding);
    this.renderClose(ctx, x + settings.width - settings.padding - settings.closeSize / 2, y + settings.padding + titleSize / 2, settings.closeSize);
    ctx.font = `bold ${size}px ${theme.font}`;
    this.boxes = RichText.render(ctx, layout, {
      x: x + settings.padding,
      y: y + settings.padding + titleSize + settings.gap / 2,
      lineHeight,
      fontSize: size,
      align: 'left',
      color: theme.text,
    });
    ctx.restore();
  }

  renderClose(ctx, x, y, size) {
    const { theme } = CONFIG;
    const arm = size * 0.22;
    this.closeRect = { x, y, radius: size / 2 };
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = theme.button;
    ctx.fill();
    ctx.strokeStyle = theme.textInverse;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - arm, y - arm);
    ctx.lineTo(x + arm, y + arm);
    ctx.moveTo(x + arm, y - arm);
    ctx.lineTo(x - arm, y + arm);
    ctx.stroke();
  }
}
