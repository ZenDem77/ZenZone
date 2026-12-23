import { CONFIG } from '../data/config.js';
import { BLESSINGS, BLESSING_VIEW } from '../data/blessings.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { BlessingSystem } from '../systems/BlessingSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { GlyphRenderer } from './GlyphRenderer.js';
import { OutlinedText } from './OutlinedText.js';
import { TextFit } from './TextFit.js';
import { UiSounds } from './UiSounds.js';

export class BlessingPicker {
  constructor() {
    this.close();
  }

  open(offers, blessings) {
    this.offers = offers;
    this.blessings = blessings;
    this.active = true;
    this.age = 0;
  }

  close() {
    this.offers = [];
    this.blessings = null;
    this.active = false;
    this.age = 0;
  }

  cardRect(index) {
    const { y, width, height, gap } = BLESSING_VIEW.card;
    const total = this.offers.length * width + (this.offers.length - 1) * gap;
    return { x: (CONFIG.canvas.width - total) / 2 + index * (width + gap), y, width, height };
  }

  indexAt(point) {
    return this.offers.findIndex((_, index) => {
      const { x, y, width, height } = this.cardRect(index);
      return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
    });
  }

  update(realDt, input) {
    this.age += realDt;
    if (this.age < BLESSING_VIEW.grace) return null;
    const byKey = BLESSING_VIEW.keys.findIndex((key) => input.wasPressed(key));
    const index = byKey >= 0 ? byKey : input.wasPressed('Mouse0') ? this.indexAt(input.mouse) : -1;
    const chosen = this.offers[index] ?? null;
    if (chosen) this.active = false;
    return chosen;
  }

  render(ctx, mouse, simple) {
    const { dim, dimOpacity, fadeIn, titleY, titleSize, subtitleSize, hintY, stagger, rise } = BLESSING_VIEW;
    const { width, height } = CONFIG.canvas;
    const pick = (entry) => TutorialText.pick(entry, simple);
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.age / fadeIn) * dimOpacity;
    ctx.fillStyle = dim;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = Math.min(1, this.age / fadeIn);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, pick(DUNGEON_TEXT.pick.title), width / 2, titleY, titleSize);
    OutlinedText.render(ctx, pick(DUNGEON_TEXT.pick.subtitle), width / 2, titleY + titleSize, subtitleSize);
    OutlinedText.render(ctx, pick(DUNGEON_TEXT.pick.keys), width / 2, hintY, subtitleSize);
    const hovered = this.indexAt(mouse);
    if (hovered >= 0) UiSounds.hover(`blessing${hovered}`);
    this.offers.forEach((id, index) => {
      const shown = Math.min(1, Math.max(0, (this.age - index * stagger) / fadeIn));
      ctx.save();
      ctx.globalAlpha = shown;
      ctx.translate(0, rise * (1 - shown) ** 2 - (hovered === index ? 8 : 0));
      this.renderCard(ctx, id, this.cardRect(index), hovered === index, simple);
      ctx.restore();
    });
    ctx.restore();
  }

  renderCard(ctx, id, { x, y, width, height }, hovered, simple) {
    const { card } = BLESSING_VIEW;
    const { glyph, name, text, max } = BLESSINGS[id];
    const held = this.blessings.count(id);
    const middle = x + width / 2;
    ctx.fillStyle = hovered ? card.hover : card.fill;
    ctx.strokeStyle = hovered ? card.edgeHover : card.edge;
    ctx.lineWidth = card.edgeWidth;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, card.radius);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(middle, y + card.glyphY);
    ctx.globalAlpha *= 0.4;
    ctx.beginPath();
    ctx.arc(0, 0, card.glyph * 1.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha /= 0.4;
    GlyphRenderer.draw(ctx, glyph, card.glyph, { color: card.color, lineWidth: 5 });
    ctx.restore();
    const inner = width - card.padding * 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    TextFit.fillLine(ctx, TutorialText.pick(name, simple), middle, y + card.nameY, inner, card.name, { bold: true });
    ctx.fillStyle = card.color;
    ctx.font = TextFit.font(card.text);
    TextFit.lines(ctx, TutorialText.pick(text, simple, BlessingSystem.values(id)), inner).forEach((line, row) => ctx.fillText(line, middle, y + card.textY + row * card.text * 1.35));
    ctx.fillStyle = card.muted;
    const footer = held > 0 ? DUNGEON_TEXT.pick.held : DUNGEON_TEXT.pick.fresh;
    TextFit.fillLine(ctx, TutorialText.pick(footer, simple, { held, max }), middle, y + card.footerY, inner, card.footer, { bold: true });
  }
}
