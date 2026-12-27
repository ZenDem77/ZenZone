import { CONFIG } from '../data/config.js';
import { Button } from './Button.js';
import { UiSounds } from './UiSounds.js';
import { ScreenFit } from '../systems/ScreenFit.js';

const KEYS = [['ArrowLeft', -1], ['KeyA', -1], ['ArrowRight', 1], ['KeyD', 1]];

export class CardPager {
  constructor(cards, settings) {
    this.cards = cards;
    this.settings = settings;
    this.first = 0;
    this.shown = 0;
    this.time = 0;
    this.arrows = [-1, 1].map((side) => ({ side, button: new Button({ ...this.arrowBox(side), label: '', quiet: true, sound: 'pageTurn' }) }));
    this.place();
  }

  get perPage() {
    return Math.min(this.settings.pager.perPage, this.cards.length);
  }

  get last() {
    return this.cards.length - this.perPage;
  }

  arrowBox(side) {
    const { y, height } = this.settings.card;
    const { margin, width, height: tall, top } = this.settings.pager.arrow;
    if (top !== undefined) return { x: ScreenFit.right - margin - width * (side < 0 ? 2.1 : 1), y: top, width, height: tall };
    return { x: side < 0 ? ScreenFit.edge + margin : ScreenFit.right - margin - width, y: y + (height - tall) / 2, width, height: tall };
  }

  place() {
    const { width, gap } = this.settings.card;
    const start = (CONFIG.canvas.width - this.perPage * width - (this.perPage - 1) * gap) / 2;
    this.cards.forEach((card, index) => { card.x = start + (index - this.shown) * (width + gap); });
  }

  hiddenShare(index) {
    return Math.min(1, Math.max(0, this.shown - index, index - this.shown - this.perPage + 1));
  }

  isOpen(card) {
    const index = this.cards.indexOf(card);
    return index >= this.first && index < this.first + this.perPage;
  }

  canTurn(side) {
    return side < 0 ? this.first > 0 : this.first < this.last;
  }

  turn(side) {
    if (!this.canTurn(side)) return false;
    this.first += side;
    return true;
  }

  sideOf(card) {
    return this.cards.indexOf(card) < this.first ? -1 : 1;
  }

  update(input) {
    const arrow = this.arrows.find(({ side, button }) => this.canTurn(side) && button.isClicked(input));
    if (arrow) return this.turn(arrow.side);
    const wheel = Math.sign(input.takeWheel());
    const side = KEYS.find(([key]) => input.wasPressed(key))?.[1] ?? wheel;
    if (!side || !this.turn(side)) return false;
    UiSounds.emit('pageTurn');
    return true;
  }

  updateRealtime(realDt) {
    const { slide } = this.settings.pager;
    this.time += realDt;
    this.shown += (this.first - this.shown) * (1 - Math.exp(-slide * realDt));
    if (Math.abs(this.first - this.shown) < 0.002) this.shown = this.first;
    this.place();
  }

  isHovering(mouse) {
    return this.arrows.some(({ side, button }) => this.canTurn(side) && button.isHovered(mouse));
  }

  renderCards(ctx, draw) {
    const { fade } = this.settings.pager;
    this.cards.forEach((card, index) => {
      if (card.x > CONFIG.canvas.width || card.x + card.width < 0) return;
      ctx.save();
      ctx.globalAlpha *= 1 - fade * this.hiddenShare(index);
      draw(card);
      ctx.restore();
    });
  }

  render(ctx, mouse) {
    if (this.last === 0) return;
    this.arrows.filter(({ side }) => this.canTurn(side)).forEach(({ side, button }) => {
      button.render(ctx, mouse);
      this.renderChevron(ctx, button, side);
    });
    this.renderDots(ctx);
  }

  renderChevron(ctx, { x, y, width, height }, side) {
    const { glyph, line, nudge, rate } = this.settings.pager.arrow;
    const shift = side * nudge * (0.5 + 0.5 * Math.sin(this.time * rate * Math.PI * 2));
    ctx.save();
    ctx.translate(x + width / 2 + shift, y + height / 2);
    ctx.strokeStyle = CONFIG.theme.buttonText;
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-side * glyph * 0.5, -glyph);
    ctx.lineTo(side * glyph * 0.5, 0);
    ctx.lineTo(-side * glyph * 0.5, glyph);
    ctx.stroke();
    ctx.restore();
  }

  renderDots(ctx) {
    const { y, gap, radius, grow, color, opacity } = this.settings.pager.dots;
    const count = this.last + 1;
    ctx.save();
    ctx.fillStyle = color;
    for (let index = 0; index < count; index++) {
      const near = Math.max(0, 1 - Math.abs(index - this.shown));
      ctx.globalAlpha = opacity + (1 - opacity) * near;
      ctx.beginPath();
      ctx.arc(CONFIG.canvas.width / 2 + (index - (count - 1) / 2) * gap, y, radius + grow * near, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
