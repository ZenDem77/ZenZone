import { CONFIG } from '../data/config.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { TouchTargets } from '../systems/TouchTargets.js';

export class Enlarged {
  constructor(scale, { x = CONFIG.canvas.width / 2, y = CONFIG.canvas.height / 2 } = {}) {
    this.scale = scale;
    this.x = x;
    this.y = y;
  }

  static of(part, anchor) {
    return new Enlarged(PhoneSizes.scale(part), anchor);
  }

  get plain() {
    return this.scale === 1;
  }

  toPage(point) {
    return { x: this.x + (point.x - this.x) / this.scale, y: this.y + (point.y - this.y) / this.scale };
  }

  toScreen({ x, y, width, height, ...rest }) {
    const { scale } = this;
    return { ...rest, x: this.x + (x - this.x) * scale, y: this.y + (y - this.y) * scale, width: width * scale, height: height * scale };
  }

  place(ctx) {
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);
    ctx.translate(-this.x, -this.y);
  }

  input(input) {
    if (this.plain) return input;
    const mouse = { buttons: input.mouse.buttons, ...this.toPage(input.mouse) };
    return new Proxy(input, {
      get: (target, key) => {
        if (key === 'mouse') return mouse;
        const value = target[key];
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
  }

  render(ctx, mouse, draw) {
    if (this.plain) {
      draw(mouse);
      return;
    }
    ctx.save();
    this.place(ctx);
    TouchTargets.within((target) => this.toScreen(target), () => draw(this.toPage(mouse)));
    ctx.restore();
  }
}
