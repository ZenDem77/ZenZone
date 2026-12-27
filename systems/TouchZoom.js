import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';

export class TouchZoom {
  constructor(canvas) {
    this.canvas = canvas;
    this.reset();
  }

  get active() {
    return this.scale > 1;
  }

  get sharpness() {
    const { step, sharpness } = TOUCH.zoom;
    return Math.min(sharpness, Math.ceil(this.scale / step) * step);
  }

  get size() {
    const { style } = this.canvas;
    return { width: Number.parseFloat(style.width) || CONFIG.canvas.width, height: Number.parseFloat(style.height) || CONFIG.canvas.height };
  }

  static fromMiddle({ x, y }) {
    return { x: x - window.innerWidth / 2, y: y - window.innerHeight / 2 };
  }

  pinch(before, after) {
    const [from, to] = [before.middle, after.middle].map(TouchZoom.fromMiddle);
    const scale = Math.min(TOUCH.zoom.most, Math.max(1, this.scale * (after.gap / Math.max(1, before.gap))));
    const ratio = scale / this.scale;
    this.scale = scale;
    this.x = to.x - (from.x - this.x) * ratio;
    this.y = to.y - (from.y - this.y) * ratio;
    this.keepInside();
  }

  pan(dx, dy) {
    this.x += dx;
    this.y += dy;
    this.keepInside();
  }

  keepInside() {
    const { width, height } = this.size;
    const [across, down] = [width, height].map((side) => (side * (this.scale - 1)) / 2);
    this.x = Math.min(across, Math.max(-across, this.x));
    this.y = Math.min(down, Math.max(-down, this.y));
    this.apply();
  }

  showField({ x, y }) {
    const { width, height } = this.size;
    const { scale, top } = TOUCH.keyboard;
    this.scale = scale;
    this.x = (0.5 - x / CONFIG.canvas.width) * width * scale;
    this.y = (0.5 - y / CONFIG.canvas.height) * height * scale - window.innerHeight * (0.5 - top);
    this.apply();
  }

  reset() {
    Object.assign(this, { scale: 1, x: 0, y: 0 });
    this.apply();
  }

  apply() {
    this.canvas.style.transform = this.active ? `translate(${this.x}px, ${this.y}px) scale(${this.scale})` : '';
  }
}
