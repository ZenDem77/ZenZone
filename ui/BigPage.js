import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { Enlarged } from './Enlarged.js';

export class BigPage extends Enlarged {
  constructor() {
    super(1);
    this.scroll = 0;
    this.speed = 0;
    this.pulled = 0;
    this.held = false;
    this.page = { x: 0, y: 0, width: 1, height: 1 };
    this.view = this.page;
  }

  get plain() {
    return false;
  }

  get most() {
    return Math.max(0, this.page.height * this.scale - this.view.height);
  }

  get scrolls() {
    return this.most > 0;
  }

  fit(page, view) {
    this.page = page;
    this.view = view;
    this.scale = view.width / page.width;
    this.scroll = Math.min(this.scroll, this.most);
  }

  top() {
    Object.assign(this, { scroll: 0, speed: 0, pulled: 0, held: false });
  }

  holds({ x, y }) {
    const { view } = this;
    return x >= view.x && x <= view.x + view.width && y >= view.y && y <= view.y + view.height;
  }

  toPage(point) {
    const { page, view, scale, scroll } = this;
    if (!this.holds(point)) return { ...TOUCH.away };
    return { x: page.x + (point.x - view.x) / scale, y: page.y + (point.y - view.y + scroll) / scale };
  }

  toScreen({ x, y, width, height, ...rest }) {
    const { page, view, scale, scroll } = this;
    return { ...rest, x: view.x + (x - page.x) * scale, y: view.y + (y - page.y) * scale - scroll, width: width * scale, height: height * scale };
  }

  seen(target) {
    const { view } = this;
    const rect = this.toScreen(target);
    const top = Math.max(view.y, rect.y);
    const left = Math.max(view.x, rect.x);
    const height = Math.min(view.y + view.height, rect.y + rect.height) - top;
    const width = Math.min(view.x + view.width, rect.x + rect.width) - left;
    return height > 0 && width > 0 ? { ...rect, x: left, y: top, width, height } : null;
  }

  place(ctx) {
    const { page, view, scale, scroll } = this;
    ctx.translate(view.x, view.y - scroll);
    ctx.scale(scale, scale);
    ctx.translate(-page.x, -page.y);
  }

  moveTo(scroll) {
    this.scroll = Math.min(this.most, Math.max(0, scroll));
  }

  pull(distance) {
    this.held = true;
    this.pulled += distance;
    this.moveTo(this.scroll + distance);
  }

  release() {
    this.held = false;
  }

  reveal({ y, height }) {
    const { page, scale, view } = this;
    const top = (y - page.y) * scale;
    if (top < this.scroll || top + height * scale > this.scroll + view.height) this.moveTo(top + (height * scale - view.height) / 2);
  }

  update(realDt) {
    const { smooth, slow, most } = TOUCH.scroll;
    if (this.held) {
      this.speed += (Math.max(-most, Math.min(most, this.pulled / realDt)) - this.speed) * smooth;
      this.pulled = 0;
      return;
    }
    if (this.speed === 0) return;
    this.moveTo(this.scroll + this.speed * realDt);
    this.speed *= Math.exp(-slow * realDt);
    if (Math.abs(this.speed) < 5) this.speed = 0;
  }

  render(ctx, mouse, draw) {
    const { x, y, width, height } = this.view;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    this.place(ctx);
    TouchTargets.within((target) => this.seen(target), () => draw(this.toPage(mouse)));
    ctx.restore();
    if (!this.scrolls) return;
    TouchTargets.pages.push(this);
    this.renderCue(ctx);
  }

  renderCue(ctx) {
    const { view, most, scroll } = this;
    const { bar, more } = TOUCH.scroll;
    const tall = view.height - bar.margin * 2;
    const knob = Math.max(bar.least, tall * (view.height / (view.height + most)));
    ctx.save();
    ctx.globalAlpha *= bar.opacity;
    ctx.fillStyle = bar.color;
    ctx.beginPath();
    ctx.roundRect(view.x + view.width - bar.margin - bar.width, view.y + bar.margin + (tall - knob) * (scroll / most), bar.width, knob, bar.width / 2);
    ctx.fill();
    ctx.globalAlpha = Math.min(1, (most - scroll) / more.fade);
    if (ctx.globalAlpha > 0) this.renderMore(ctx, more);
    ctx.restore();
  }

  renderMore(ctx, { radius, bottom, line, arm }) {
    const { theme } = CONFIG;
    const x = this.view.x + this.view.width / 2;
    const y = this.view.y + this.view.height - bottom;
    ctx.fillStyle = theme.buttonQuiet;
    ctx.strokeStyle = theme.buttonTrim;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - arm, y - arm * 0.4);
    ctx.lineTo(x, y + arm * 0.6);
    ctx.lineTo(x + arm, y - arm * 0.4);
    ctx.stroke();
  }
}
