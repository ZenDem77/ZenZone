import { CONFIG } from '../data/config.js';
import { MENU_SCENE, PORTAL_DIVE } from '../data/menuScene.js';
import { Backdrop } from './Backdrop.js';
import { UiSounds } from './UiSounds.js';

export class PortalDive {
  constructor() {
    this.action = null;
    this.age = 0;
  }

  get active() {
    return this.action !== null;
  }

  begin(action) {
    this.action = action;
    this.age = 0;
  }

  update(realDt) {
    this.age += realDt;
    if (this.age < PORTAL_DIVE.duration) return;
    const { action } = this;
    this.action = null;
    if (action() === false) UiSounds.emit('uiFail');
  }

  render(ctx, renderState) {
    const { duration, zoom, clear, flashFrom, flash } = PORTAL_DIVE;
    const { width, height } = CONFIG.canvas;
    const { portal } = MENU_SCENE;
    const share = Math.min(1, this.age / duration);
    const pull = share ** 3;
    const scale = 1 + (zoom - 1) * pull;
    ctx.save();
    ctx.translate(portal.x + (width / 2 - portal.x) * share, portal.y + (height / 2 - portal.y) * share);
    ctx.scale(scale, scale);
    ctx.translate(-portal.x, -portal.y);
    Backdrop.render(ctx, 'menu');
    ctx.restore();
    const left = 1 - this.age / clear;
    if (left > 0) {
      ctx.save();
      ctx.globalAlpha = left;
      renderState();
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, (share - flashFrom) / (1 - flashFrom));
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
