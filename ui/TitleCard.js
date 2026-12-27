import { CONFIG } from '../data/config.js';
import { TITLE_CARD, TITLE_TEXT, TITLES } from '../data/titles.js';
import { TitleEffect } from '../systems/TitleEffect.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { GlyphRenderer } from './GlyphRenderer.js';
import { TextFit } from './TextFit.js';
import { Enlarged } from './Enlarged.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';

const NOWHERE = { x: -1, y: -1 };

export class TitleCard {
  constructor() {
    this.queue = [];
    this.age = 0;
  }

  clear() {
    this.queue = [];
    this.age = 0;
  }

  show(id) {
    this.queue.push(id);
  }

  update(realDt) {
    if (this.queue.length === 0) return;
    this.age += realDt;
    if (this.age < TITLE_CARD.duration) return;
    this.queue.shift();
    this.age = 0;
  }

  render(ctx, simple) {
    const [id] = this.queue;
    if (id) Enlarged.of('title', { y: TITLE_CARD.top }).render(ctx, NOWHERE, () => this.renderCard(ctx, id, simple));
  }

  renderCard(ctx, id, simple) {
    const { duration, fade, shift, y, width, height, radius, background, opacity, edge, edgeWidth, badge, textLeft, small, name, effect, gold, text, rise } = TITLE_CARD;
    const title = TITLES[id];
    const pick = (entry) => TutorialText.pick(entry, simple, { ...TutorialText.values(), ...TitleEffect.values(id) });
    const shown = Math.max(0, Math.min(1, this.age / fade, (duration - this.age) / fade));
    ctx.save();
    ctx.globalAlpha *= shown;
    ctx.translate((CONFIG.canvas.width - width) / 2 + shift / PhoneSizes.scale('title'), y + rise * (1 - shown));
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, radius);
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = background;
    ctx.fill();
    ctx.globalAlpha /= opacity;
    ctx.strokeStyle = edge;
    ctx.lineWidth = edgeWidth;
    ctx.stroke();
    ctx.save();
    ctx.translate(badge.x, height / 2);
    ctx.beginPath();
    ctx.arc(0, 0, badge.radius, 0, Math.PI * 2);
    ctx.stroke();
    GlyphRenderer.draw(ctx, title.glyph, badge.radius * badge.glyph, { color: gold, lineWidth: 2.2 });
    ctx.restore();
    const inner = width - textLeft - small;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = gold;
    TextFit.fillLine(ctx, pick(TITLE_TEXT.earned), textLeft, 20, inner, small, { bold: true });
    ctx.fillStyle = text;
    TextFit.fillLine(ctx, pick(title.name), textLeft, 42, inner, name, { bold: true });
    TextFit.fillLine(ctx, pick(title.effect), textLeft, 63, inner, effect);
    ctx.restore();
  }
}
