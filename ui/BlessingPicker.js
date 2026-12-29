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
    this.tossButton = new Button({ x: 0, y: 0, width: 0, height: 0, label: '', quiet: true, sound: null });
    this.takeButton = new Button({ x: 0, y: 0, width: 0, height: 0, label: '', enabled: false, sound: null });
    this.close();
  }

  get big() {
    return Enlarged.of('blessings');
  }

  get shownButtons() {
    return this.coins > 0 ? [this.tossButton, this.takeButton] : [this.takeButton];
  }

  get chosen() {
    return this.offers[this.index] ?? null;
  }

  placeButtons() {
    const { y, width, height, gap, fontSize } = BLESSING_VIEW.take;
    const { button } = FATE_TOSS;
    const across = this.coins > 0 ? button.width + gap + width : width;
    const left = (CONFIG.canvas.width - across) / 2;
    Object.assign(this.tossButton, { x: left, y, width: button.width, height, fontSize: button.fontSize });
    Object.assign(this.takeButton, { x: left + across - width, y, width, height, fontSize, enabled: this.chosen !== null });
  }

  choose(index) {
    if (index === this.index || !this.offers[index]) return;
    this.index = index;
    UiSounds.emit('uiTick');
  }

  toss(offers) {
    this.index = null;
    this.coins = 0;
    this.tossing = { age: 0, next: offers, swapped: false };
  }

  isHovering(mouse) {
    if (this.tossing) return false;
    const point = this.big.toPage(mouse);
    return this.indexAt(point) >= 0 || this.shownButtons.some((button) => button.isHovered(point));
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
    this.index = null;
    this.tossing = null;
    this.cardAge = 0;
    this.offers = offers;
    this.blessings = blessings;
    this.active = true;
    this.age = 0;
  }

  close() {
    this.offers = [];
    this.index = null;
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
    this.placeButtons();
    if (this.coins > 0 && (input.wasPressed(FATE_TOSS.key) || this.tossButton.isClicked(input))) return BlessingPicker.TOSS;
    const byKey = BLESSING_VIEW.keys.findIndex((key) => input.wasPressed(key));
    if (this.confirms(input, byKey)) return this.take();
    this.choose(byKey >= 0 ? byKey : input.wasPressed('Mouse0') ? this.indexAt(input.mouse) : -1);
    return null;
  }

  confirms(input, byKey) {
    if (this.takeButton.isClicked(input)) {
      if (!this.chosen) UiSounds.emit('uiFail');
      return this.chosen !== null;
    }
    return this.chosen !== null && (input.wasPressed('Enter') !== null || byKey === this.index);
  }

  take() {
    this.active = false;
    return this.chosen;
  }

  render(ctx, mouse, simple) {
    this.big.render(ctx, mouse, (point) => this.renderOffers(ctx, point, simple));
  }

  renderOffers(ctx, mouse, simple) {
    const { dim, dimOpacity, fadeIn, titleY, titleSize, subtitleSize, stagger, rise, card } = BLESSING_VIEW;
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
    TouchTargets.clear();
    this.offers.forEach((_, index) => TouchTargets.add(this.cardRect(index)));
    const hovered = this.tossing ? -1 : this.indexAt(mouse);
    if (hovered >= 0) UiSounds.hover(`blessing${hovered}`);
    this.offers.forEach((id, index) => {
      const shown = Math.min(1, Math.max(0, (this.cardAge - index * stagger) / fadeIn));
      const gone = this.tossing && !this.tossing.swapped ? Math.min(1, this.tossing.age / FATE_TOSS.leave) : 0;
      ctx.save();
      ctx.globalAlpha = shown * (1 - gone);
      ctx.translate(0, -rise * gone + rise * (1 - shown) ** 2 - (index === this.index ? card.chosen.lift : hovered === index ? 6 : 0));
      this.renderCard(ctx, id, this.cardRect(index), { hovered: hovered === index, chosen: index === this.index }, simple);
      ctx.restore();
    });
    this.renderCoin(ctx);
    if (!this.tossing) this.renderButtons(ctx, mouse, simple);
    ctx.restore();
  }

  renderButtons(ctx, mouse, simple) {
    const { choose, take } = DUNGEON_TEXT.pick;
    this.placeButtons();
    this.tossButton.label = TutorialText.pick(ITEM_TEXT.toss, simple, { tossKey: FATE_TOSS.key.replace('Key', ''), count: this.coins });
    this.takeButton.label = this.chosen ? TutorialText.pick(take, simple, { name: TutorialText.pick(BLESSINGS[this.chosen].name, simple) }) : TutorialText.pick(choose, simple);
    this.shownButtons.forEach((button) => button.render(ctx, mouse));
  }

  renderMark(ctx, { x, y, width }) {
    const { edge, mark } = BLESSING_VIEW.card.chosen;
    const { radius, inset, line, fill } = mark;
    ctx.save();
    ctx.translate(x + width - inset, y + inset);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = line * 0.7;
    ctx.stroke();
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-radius * 0.42, 0);
    ctx.lineTo(-radius * 0.1, radius * 0.34);
    ctx.lineTo(radius * 0.46, -radius * 0.34);
    ctx.stroke();
    ctx.restore();
  }

  renderCoin(ctx) {
    if (!this.tossing) return;
    const { duration, height, spins, radius } = FATE_TOSS;
    const share = this.tossing.age / duration;
    const fade = Math.min(1, (1 - share) * 5);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(CONFIG.canvas.width / 2, BLESSING_VIEW.take.y - Math.sin(Math.min(1, share / 0.76) * Math.PI) * height);
    ctx.scale(1, Math.max(0.12, Math.abs(Math.cos(share * spins * Math.PI))));
    ItemIcon.draw(ctx, FATE_COIN, 0, 0, radius);
    ctx.restore();
  }

  renderCard(ctx, id, { x, y, width, height }, { hovered, chosen }, simple) {
    const { card } = BLESSING_VIEW;
    const { glyph, name, text, max } = BLESSINGS[id];
    const held = this.blessings.count(id);
    const middle = x + width / 2;
    ctx.fillStyle = hovered || chosen ? card.hover : card.fill;
    ctx.strokeStyle = chosen ? card.chosen.edge : hovered ? card.edgeHover : card.edge;
    ctx.lineWidth = chosen ? card.chosen.width : card.edgeWidth;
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
    if (chosen) this.renderMark(ctx, { x, y, width });
  }
}
