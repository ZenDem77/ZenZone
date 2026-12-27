import { CONFIG } from '../data/config.js';
import { BLESSINGS, BLESSING_VIEW } from '../data/blessings.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { BlessingSystem } from '../systems/BlessingSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { FATE_COIN, FATE_TOSS, ITEM_TEXT } from '../data/usableItems.js';
import { Button } from './Button.js';
import { Enlarged } from './Enlarged.js';
import { GlyphRenderer } from './GlyphRenderer.js';
import { ItemIcon } from './ItemIcon.js';
import { OutlinedText } from './OutlinedText.js';
import { TextFit } from './TextFit.js';
import { UiSounds } from './UiSounds.js';
import { TouchTargets } from '../systems/TouchTargets.js';

export class BlessingPicker {
  static TOSS = 'toss';

  constructor() {
    const { width, height, y, fontSize } = FATE_TOSS.button;
    this.button = new Button({ x: (CONFIG.canvas.width - width) / 2, y, width, height, label: '', fontSize, quiet: true, sound: null });
    this.close();
  }

  get big() {
    return Enlarged.of('blessings');
  }

  toss(offers) {
    this.coins = 0;
    this.tossing = { age: 0, next: offers, swapped: false };
  }

  isHovering(mouse) {
    if (this.tossing) return false;
    const point = this.big.toPage(mouse);
    return this.indexAt(point) >= 0 || (this.coins > 0 && this.button.contains(point));
  }

  updateToss(realDt) {
    const { tossing } = this;
    tossing.age += realDt;
    if (!tossing.swapped && tossing.age >= FATE_TOSS.swap) {
      tossing.swapped = true;
      this.offers = tossing.next;
      this.cardAge = 0;
    }
    if (tossing.age >= FATE_TOSS.duration) this.tossing = null;
  }

  open(offers, blessings, coins = 0) {
    this.coins = coins;
    this.tossing = null;
    this.cardAge = 0;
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
    this.cardAge = 0;
    this.coins = 0;
    this.tossing = null;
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

  update(realDt, screenInput) {
    const input = this.big.input(screenInput);
    this.age += realDt;
    this.cardAge += realDt;
    if (this.tossing) {
      this.updateToss(realDt);
      return null;
    }
    if (this.cardAge < BLESSING_VIEW.grace) return null;
    if (this.coins > 0 && (input.wasPressed(FATE_TOSS.key) || this.button.isClicked(input))) return BlessingPicker.TOSS;
    const byKey = BLESSING_VIEW.keys.findIndex((key) => input.wasPressed(key));
    const index = byKey >= 0 ? byKey : input.wasPressed('Mouse0') ? this.indexAt(input.mouse) : -1;
    const chosen = this.offers[index] ?? null;
    if (chosen) this.active = false;
    return chosen;
  }

  render(ctx, mouse, simple) {
    this.big.render(ctx, mouse, (point) => this.renderOffers(ctx, point, simple));
  }

  renderOffers(ctx, mouse, simple) {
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
    TouchTargets.clear();
    this.offers.forEach((_, index) => TouchTargets.add(this.cardRect(index)));
    const hovered = this.tossing ? -1 : this.indexAt(mouse);
    if (hovered >= 0) UiSounds.hover(`blessing${hovered}`);
    this.offers.forEach((id, index) => {
      const shown = Math.min(1, Math.max(0, (this.cardAge - index * stagger) / fadeIn));
      const gone = this.tossing && !this.tossing.swapped ? Math.min(1, this.tossing.age / FATE_TOSS.leave) : 0;
      ctx.save();
      ctx.globalAlpha = shown * (1 - gone);
      ctx.translate(0, -rise * gone + rise * (1 - shown) ** 2 - (hovered === index ? 8 : 0));
      this.renderCard(ctx, id, this.cardRect(index), hovered === index, simple);
      ctx.restore();
    });
    this.renderCoin(ctx);
    if (this.coins > 0) {
      this.button.label = TutorialText.pick(ITEM_TEXT.toss, simple, { tossKey: FATE_TOSS.key.replace('Key', ''), count: this.coins });
      this.button.render(ctx, mouse);
    }
    ctx.restore();
  }

  renderCoin(ctx) {
    if (!this.tossing) return;
    const { duration, height, spins, radius, button } = FATE_TOSS;
    const share = this.tossing.age / duration;
    const fade = Math.min(1, (1 - share) * 5);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(CONFIG.canvas.width / 2, button.y - Math.sin(Math.min(1, share / 0.76) * Math.PI) * height);
    ctx.scale(1, Math.max(0.12, Math.abs(Math.cos(share * spins * Math.PI))));
    ItemIcon.draw(ctx, FATE_COIN, 0, 0, radius);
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
