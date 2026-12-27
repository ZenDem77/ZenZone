import { CONFIG } from '../data/config.js';
import { Device } from './Device.js';

const SIDES = ['top', 'left', 'right'];

export class ScreenFit {
  static baseWidth = CONFIG.canvas.width;

  static edge = 0;

  static get extra() {
    return CONFIG.canvas.width - ScreenFit.baseWidth;
  }

  static get right() {
    return CONFIG.canvas.width - ScreenFit.edge;
  }

  static get side() {
    return ScreenFit.extra / 2;
  }

  static get middle() {
    return CONFIG.canvas.width / 2;
  }

  static fromRight(x) {
    return x - ScreenFit.baseWidth + ScreenFit.right;
  }

  static zone({ left, top, right, bottom }) {
    if (right < ScreenFit.baseWidth) return { left: left + ScreenFit.side, top, right: right + ScreenFit.side, bottom };
    return { left: ScreenFit.fromRight(left), top, right: CONFIG.canvas.width, bottom };
  }

  static fill(ctx, x = 0) {
    ctx.fillRect(x, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  }

  static use({ long, short, notch = 0 }) {
    const { height, widest } = CONFIG.canvas;
    const wanted = Math.round((height * long) / short / 2) * 2;
    CONFIG.canvas.width = Math.min(widest, Math.max(ScreenFit.baseWidth, wanted));
    const bar = Math.max(0, long - (CONFIG.canvas.width * short) / height) / 2;
    ScreenFit.edge = ScreenFit.extra > 0 ? Math.round((Math.max(0, notch - bar) * height) / short) : 0;
  }

  static reset() {
    CONFIG.canvas.width = ScreenFit.baseWidth;
    ScreenFit.edge = 0;
  }

  static notch() {
    const probe = document.createElement('div');
    Object.assign(probe.style, { position: 'fixed', visibility: 'hidden' });
    SIDES.forEach((side) => probe.style.setProperty(`padding-${side}`, `env(safe-area-inset-${side})`));
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const sizes = SIDES.map((side) => Number.parseFloat(style.getPropertyValue(`padding-${side}`)) || 0);
    probe.remove();
    return Math.max(...sizes);
  }

  static apply() {
    if (!Device.phone || !Device.installed) return;
    const { width, height } = window.screen;
    ScreenFit.use({ long: Math.max(width, height), short: Math.min(width, height), notch: ScreenFit.notch() });
  }
}
