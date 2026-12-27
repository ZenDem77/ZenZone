import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { TextWrap } from '../tutorial/TextWrap.js';
import { ParchmentRenderer } from './ParchmentRenderer.js';
import { GuideTarget } from './GuideTarget.js';
import { GuideEasing } from './GuideEasing.js';
import { Spotlight } from './Spotlight.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';

export class GuideCard {
  constructor() {
    this.parchment = new ParchmentRenderer(CONFIG.guide.card.seed);
    this.hide();
  }

  get settings() {
    return TouchMode.fit(CONFIG.guide.card);
  }

  get book() {
    return CONFIG.characterScreen;
  }

  get visible() {
    return this.phase !== 'hidden';
  }

  get interactive() {
    return this.phase === 'opening' || this.phase === 'open';
  }

  get inkDone() {
    return this.layout !== null && this.inked >= this.layout.characters;
  }

  static measureContext() {
    GuideCard.context ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    return GuideCard.context;
  }

  hide() {
    this.view = null;
    this.layout = null;
    this.phase = 'hidden';
    this.age = 0;
    this.inked = 0;
    this.doneAge = null;
    this.glide = null;
    this.shrink = null;
  }

  open(view) {
    this.hide();
    this.view = view;
    this.layout = this.measure(view);
    this.phase = 'opening';
  }

  turn(view) {
    const previous = this.layout;
    this.view = view;
    this.layout = this.measure(view);
    this.inked = 0;
    this.doneAge = null;
    if (previous && (previous.x !== this.layout.x || previous.y !== this.layout.y)) {
      const from = this.position(previous);
      this.glide = { fromX: from.x, fromY: from.y, age: 0 };
    }
  }

  close() {
    if (!this.visible || this.phase === 'closing') return;
    this.phase = 'closing';
    this.age = 0;
  }

  shrinkTo(rect) {
    this.phase = 'shrinking';
    this.age = 0;
    this.shrink = rect;
  }

  finishInk() {
    if (!this.layout || this.inkDone) return;
    this.inked = this.layout.characters;
    this.doneAge = 0;
  }

  update(realDt) {
    if (!this.visible) return 0;
    const { open, close, glide, inkRate, inkTickEvery } = this.settings;
    this.age += realDt;
    if (this.glide) {
      this.glide.age += realDt;
      if (this.glide.age >= glide) this.glide = null;
    }
    if (this.phase === 'opening' && this.age >= open.duration) this.phase = 'open';
    if (this.phase === 'closing' && this.age >= close.duration) this.hide();
    if (this.phase === 'shrinking' && this.age >= CONFIG.guide.banner.shrink) this.hide();
    if (this.doneAge !== null) this.doneAge += realDt;
    if (!this.interactive || this.inkDone) return 0;
    const before = Math.floor(this.inked / inkTickEvery);
    this.inked = Math.min(this.layout.characters, this.inked + inkRate * realDt);
    if (this.inkDone) this.doneAge = 0;
    return Math.floor(this.inked / inkTickEvery) - before;
  }

  textSize(simple) {
    return simple ? this.settings.textSize.simple : this.settings.textSize.standard;
  }

  measure(view) {
    const { width, padding, titleSize, lineGap, titleGap, footerGap, footerSize, rowGap, button } = this.settings;
    const ctx = GuideCard.measureContext();
    const inner = width - padding * 2;
    const size = this.textSize(view.simple);
    ctx.font = `${size}px ${this.book.font}`;
    const lines = TextWrap.lines(ctx, view.text, inner);
    const lineHeight = size * lineGap;
    const bodyTop = padding + titleSize + titleGap;
    const footerTop = bodyTop + lines.length * lineHeight + footerGap;
    const buttonTop = footerTop + footerSize + rowGap;
    const height = buttonTop + button.height + padding;
    const position = this.place(width, height, view.target);
    const buttons = this.buttons(ctx, view, position.x + padding, position.y + buttonTop);
    const characters = lines.reduce((sum, line) => sum + line.length + 1, 0);
    return { ...position, width, height, lines, lineHeight, size, bodyTop, footerTop, buttons, characters };
  }

  buttons(ctx, view, x, y) {
    const { button } = this.settings;
    const labels = [['skipTip', view.labels.skipTip]];
    if (view.offerSkip) labels.push(['skipGuide', view.labels.skipGuide]);
    ctx.font = `bold ${button.fontSize}px ${this.book.font}`;
    let left = x;
    return labels.map(([action, label]) => {
      const width = ctx.measureText(label).width + button.paddingX * 2;
      const made = new Button({ x: left, y, width, height: button.height, label, fontSize: button.fontSize, style: this.book.button.style, font: this.book.font, sound: null });
      left += width + button.gap;
      return { action, button: made };
    });
  }

  place(width, height, target) {
    const { margin, gap } = this.settings;
    const screen = CONFIG.canvas;
    const clampX = (x) => Math.min(Math.max(x, margin), screen.width - margin - width);
    const clampY = (y) => Math.min(Math.max(y, margin), screen.height - margin - height);
    const centered = { x: clampX((screen.width - width) / 2), y: clampY((screen.height - height) / 2) };
    if (!target) return centered;
    const box = Spotlight.obstacle(target);
    const centerX = (box.left + box.right) / 2;
    const centerY = (box.top + box.bottom) / 2;
    const candidates = [
      { x: box.right + gap, y: clampY(centerY - height / 2) },
      { x: box.left - gap - width, y: clampY(centerY - height / 2) },
      { x: clampX(centerX - width / 2), y: box.bottom + gap },
      { x: clampX(centerX - width / 2), y: box.top - gap - height },
    ];
    const fits = (spot) => spot.x >= margin && spot.y >= margin
      && spot.x + width <= screen.width - margin && spot.y + height <= screen.height - margin
      && !GuideTarget.overlaps({ left: spot.x, top: spot.y, right: spot.x + width, bottom: spot.y + height }, box);
    return candidates.find(fits) ?? centered;
  }

  position(layout = this.layout) {
    if (!this.glide || layout !== this.layout) return { x: layout.x, y: layout.y };
    const t = GuideEasing.out(this.glide.age / this.settings.glide);
    return { x: GuideEasing.lerp(this.glide.fromX, layout.x, t), y: GuideEasing.lerp(this.glide.fromY, layout.y, t) };
  }

  isHovering(mouse) {
    return this.interactive && Boolean(this.layout?.buttons.some(({ button }) => button.isHovered(mouse)));
  }

  handleInput(input) {
    if (!this.interactive || this.glide) return null;
    const pressed = this.layout.buttons.find(({ button }) => button.isClicked(input));
    if (pressed) return pressed.action;
    if (!input.wasPressed('Mouse0') && !input.wasPressed(CONFIG.guide.continueKey)) return null;
    return this.inkDone ? 'continue' : 'finish';
  }

  transform() {
    const { open, close } = this.settings;
    if (this.phase === 'opening') {
      const eased = GuideEasing.outBack(this.age / open.duration, open.overshoot);
      return { scaleX: GuideEasing.lerp(open.fromScale, 1, eased), scaleY: GuideEasing.lerp(open.fromScale, 1, eased), rise: open.rise * (1 - eased), alpha: GuideEasing.clamp(this.age / open.duration * 2), dx: 0, dy: 0 };
    }
    if (this.phase === 'closing') {
      const t = GuideEasing.clamp(this.age / close.duration);
      return { scaleX: GuideEasing.lerp(1, close.toScale, t), scaleY: GuideEasing.lerp(1, close.foldScaleY, t), rise: 0, alpha: 1 - t, dx: 0, dy: 0 };
    }
    if (this.phase === 'shrinking') return this.shrinkTransform();
    return { scaleX: 1, scaleY: 1, rise: 0, alpha: 1, dx: 0, dy: 0 };
  }

  shrinkTransform() {
    const { shrink, fadeShare } = CONFIG.guide.banner;
    const { layout } = this;
    const t = GuideEasing.out(this.age / shrink);
    const target = this.shrink;
    const dx = (target.x + target.width / 2) - (layout.x + layout.width / 2);
    const dy = (target.y + target.height / 2) - (layout.y + layout.height / 2);
    const fade = GuideEasing.clamp((this.age / shrink - (1 - fadeShare)) / fadeShare);
    return {
      scaleX: GuideEasing.lerp(1, target.width / layout.width, t),
      scaleY: GuideEasing.lerp(1, target.height / layout.height, t),
      rise: 0,
      alpha: 1 - fade,
      dx: dx * t,
      dy: dy * t,
    };
  }

  continueVisible() {
    return this.doneAge !== null && (this.doneAge * this.settings.blinkFrequency) % 1 < 0.5;
  }

  render(ctx, mouse) {
    if (!this.visible) return;
    const { view, layout } = this;
    const { padding, titleSize, footerSize } = this.settings;
    const { text } = this.book;
    const { x, y } = this.position();
    const { width, height } = layout;
    const motion = this.transform();
    if (this.interactive) TouchTargets.clear();
    ctx.save();
    ctx.globalAlpha = motion.alpha;
    ctx.translate(x + width / 2 + motion.dx, y + height / 2 + motion.rise + motion.dy);
    ctx.scale(motion.scaleX, motion.scaleY);
    ctx.translate(-width / 2, -height / 2);
    this.parchment.render(ctx, 0, 0, width, height);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = text.color;
    ctx.font = `bold ${titleSize}px ${this.book.font}`;
    ctx.fillText(view.title, padding, padding);
    ctx.font = `${layout.size}px ${this.book.font}`;
    let budget = Math.floor(this.inked);
    layout.lines.forEach((line, index) => {
      if (budget <= 0) return;
      ctx.fillText(line.slice(0, budget), padding, layout.bodyTop + index * layout.lineHeight);
      budget -= line.length + 1;
    });
    ctx.font = `${footerSize}px ${this.book.font}`;
    ctx.fillStyle = text.muted;
    if (view.pages > 1) ctx.fillText(view.labels.page, padding, layout.footerTop);
    if (this.continueVisible()) {
      ctx.textAlign = 'right';
      ctx.fillStyle = text.color;
      ctx.font = `italic ${footerSize}px ${this.book.font}`;
      ctx.fillText(view.labels.continue, width - padding, layout.footerTop);
    }
    ctx.translate(-layout.x, -layout.y);
    layout.buttons.forEach(({ button }) => button.render(ctx, this.interactive ? mouse : { x: -1, y: -1 }));
    ctx.restore();
  }
}
