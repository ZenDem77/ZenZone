import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { Enlarged } from '../ui/Enlarged.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { KeyCap } from '../tutorial/KeyCap.js';
import { ParchmentRenderer } from './ParchmentRenderer.js';
import { TouchWords } from '../tutorial/TouchWords.js';
import { GuideCard } from './GuideCard.js';
import { TouchMode } from '../systems/TouchMode.js';
import { GuideEasing } from './GuideEasing.js';

export class GuideBanner {
  constructor() {
    this.parchment = new ParchmentRenderer(CONFIG.guide.banner.seed);
    this.view = null;
    this.layout = null;
    this.age = 0;
  }

  get settings() {
    return TouchMode.fit(CONFIG.guide.banner);
  }

  get book() {
    return CONFIG.characterScreen;
  }

  get active() {
    return this.view !== null;
  }

  get ready() {
    return this.active && this.age >= this.settings.shrink;
  }

  get rect() {
    const { x, y, width, height } = this.layout;
    return this.big.toScreen({ x, y, width, height });
  }

  get big() {
    const { y } = this.settings;
    const room = (ScreenFit.right - ScreenFit.edge - y * 2) / (this.layout?.width ?? 1);
    return new Enlarged(Math.min(PhoneSizes.scale('banner'), Math.max(1, room)), { y });
  }

  alpha() {
    const { shrink, fadeShare } = this.settings;
    return GuideEasing.clamp((this.age - shrink * (1 - fadeShare)) / (shrink * fadeShare));
  }

  update(realDt) {
    if (this.active) this.age += realDt;
  }

  show(view) {
    this.view = { ...view, keys: TouchWords.caps(view.keys).map(({ label }) => label) };
    this.layout = this.measure(this.view);
    this.age = 0;
  }

  hide() {
    this.view = null;
    this.layout = null;
  }

  measure(view) {
    const { y, height, paddingX, gap, textSize, button } = this.settings;
    const ctx = GuideCard.measureContext();
    ctx.font = `bold ${textSize}px ${this.book.font}`;
    const textWidth = ctx.measureText(view.text).width;
    const keyWidths = view.keys.map((key) => KeyCap.width(ctx, key));
    const keysWidth = keyWidths.reduce((sum, keyWidth) => sum + keyWidth, 0) + gap * (view.keys.length - 1);
    const labels = [['skipTip', view.labels.skipTip]];
    if (view.offerSkip) labels.push(['skipGuide', view.labels.skipGuide]);
    ctx.font = `bold ${button.fontSize}px ${this.book.font}`;
    const buttonWidths = labels.map(([, label]) => ctx.measureText(label).width + button.paddingX * 2);
    const buttonsWidth = buttonWidths.reduce((sum, buttonWidth) => sum + buttonWidth, 0) + gap * (labels.length - 1);
    const width = paddingX * 2 + textWidth + gap + keysWidth + gap * 2 + buttonsWidth;
    const x = (CONFIG.canvas.width - width) / 2;
    const centerY = y + height / 2;
    let left = x + paddingX + textWidth + gap;
    const keys = view.keys.map((key, index) => {
      const center = left + keyWidths[index] / 2;
      left += keyWidths[index] + gap;
      return { key, x: center };
    });
    left += gap;
    const buttons = labels.map(([action, label], index) => {
      const made = new Button({ x: left, y: centerY - button.height / 2, width: buttonWidths[index], height: button.height, label, fontSize: button.fontSize, style: this.book.button.style, font: this.book.font, sound: null });
      left += buttonWidths[index] + gap;
      return { action, button: made };
    });
    return { x, y, width, height, centerY, keys, buttons };
  }

  contains(mouse) {
    return this.ready && Boolean(this.layout?.buttons.some(({ button }) => button.contains(this.big.toPage(mouse))));
  }

  handleInput(input) {
    if (!this.ready) return null;
    return this.layout.buttons.find(({ button }) => button.isClicked(this.big.input(input)))?.action ?? null;
  }

  render(ctx, mouse, time) {
    if (this.layout) this.big.render(ctx, mouse, (point) => this.renderStrip(ctx, point, time));
  }

  renderStrip(ctx, mouse, time) {
    const { layout, view } = this;
    const { paddingX, textSize } = this.settings;
    const alpha = this.alpha();
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    this.parchment.render(ctx, layout.x, layout.y, layout.width, layout.height);
    ctx.fillStyle = this.book.text.color;
    ctx.font = `bold ${textSize}px ${this.book.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(view.text, layout.x + paddingX, layout.centerY);
    layout.keys.forEach(({ key, x }) => KeyCap.render(ctx, x, layout.centerY, key, { pending: true, time, flashing: false }));
    layout.buttons.forEach(({ button }) => button.render(ctx, mouse));
    ctx.restore();
  }
}
