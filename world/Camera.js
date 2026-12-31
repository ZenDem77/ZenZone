import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';

export class Camera {
  constructor(viewWidth, viewHeight) {
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.x = 0;
    this.y = 0;
    this.restZoom = 1;
    this.reset();
  }

  reset() {
    this.zoom = this.restZoom;
    this.baseZoom = this.restZoom;
    this.closer = 1;
    this.wide = 1;
    this.punchAge = Infinity;
    this.zoomProfile = null;
    this.zoomAt = null;
    this.lean = { x: 0, y: 0 };
    this.shakeRemaining = 0;
    this.shakeSettings = CONFIG.feel.shake;
    this.shakeOffset = { x: 0, y: 0 };
    this.kickAge = Infinity;
    this.kickSettings = null;
    this.kickDirection = { x: 0, y: 0 };
    this.focus = { zoom: 1, offsetX: 0, offsetY: 0, cap: Infinity };
  }

  get pose() {
    const { x, y, zoom, lean, shakeOffset } = this;
    return [x, y, zoom, lean.x, lean.y, shakeOffset.x, shakeOffset.y];
  }

  set pose([x, y, zoom, leanX, leanY, shakeX, shakeY]) {
    Object.assign(this, { x, y, zoom, lean: { x: leanX, y: leanY }, shakeOffset: { x: shakeX, y: shakeY } });
  }

  rest() {
    this.baseZoom = this.restZoom;
  }

  setFocus(zoom, offsetX, offsetY, cap) {
    this.focus = { zoom, offsetX, offsetY, cap };
  }

  get viewX() {
    return this.x + this.focus.offsetX + this.lean.x;
  }

  get viewY() {
    return this.y + this.focus.offsetY + this.lean.y;
  }

  follow(target, bounds, margin = 0) {
    this.x = this.clampAxis(target.x - this.viewWidth / 2, bounds.width, this.viewWidth, margin);
    this.y = this.clampAxis(target.y - this.viewHeight / 2, bounds.height, this.viewHeight, margin);
  }

  frame(centerX, centerY, zoom) {
    this.baseZoom = zoom;
    this.x = centerX - this.viewWidth / 2;
    this.y = centerY - this.viewHeight / 2;
  }

  clampAxis(value, worldSize, viewSize, margin) {
    const seen = viewSize / this.restZoom;
    if (worldSize <= seen) return (worldSize - viewSize) / 2;
    const spare = (viewSize - seen) / 2 + (worldSize <= viewSize ? 0 : margin);
    return Math.min(Math.max(value, -spare), worldSize - viewSize + spare);
  }

  zoomPunch(profile, at = null) {
    if (this.zoomAt && !at && this.punchAge < this.zoomProfile.inTime + (this.zoomProfile.hold ?? 0)) return;
    this.zoomProfile = profile;
    this.zoomAt = at;
    this.punchAge = 0;
  }

  shake(settings = CONFIG.feel.shake) {
    this.shakeSettings = settings;
    this.shakeRemaining = settings.duration;
  }

  kick(direction, settings) {
    this.kickDirection = direction;
    this.kickSettings = settings;
    this.kickAge = 0;
  }

  kickOffset() {
    if (!this.kickSettings || this.kickAge >= this.kickSettings.returnTime) return { x: 0, y: 0 };
    const strength = this.kickSettings.distance * (1 - this.kickAge / this.kickSettings.returnTime);
    return { x: -this.kickDirection.x * strength, y: -this.kickDirection.y * strength };
  }

  updateFeel(realDt) {
    const shake = this.shakeSettings;
    const zoom = this.zoomProfile;
    this.punchAge += realDt;
    if (!zoom) {
      this.zoom = 1;
    } else if (this.punchAge < zoom.inTime) {
      this.zoom = 1 + (zoom.peak - 1) * (this.punchAge / zoom.inTime);
    } else if (this.punchAge < zoom.inTime + (zoom.hold ?? 0)) {
      this.zoom = zoom.peak;
    } else if (this.punchAge < zoom.inTime + (zoom.hold ?? 0) + zoom.outTime) {
      this.zoom = zoom.peak - (zoom.peak - 1) * ((this.punchAge - zoom.inTime - (zoom.hold ?? 0)) / zoom.outTime);
    } else {
      this.zoom = 1;
    }

    const near = this.zoomAt && this.zoom > 1 ? (this.zoom - 1) / (zoom.peak - 1) : 0;
    this.lean = near > 0 ? { x: (this.zoomAt.x - this.x - this.viewWidth / 2) * near, y: (this.zoomAt.y - this.y - this.viewHeight / 2) * near } : { x: 0, y: 0 };
    this.zoom *= this.baseZoom * this.focus.zoom * this.closer * this.wide;
    if (this.focus.zoom > 1) this.zoom = Math.min(this.zoom, this.focus.cap);

    this.shakeRemaining = Math.max(0, this.shakeRemaining - realDt);
    this.kickAge += realDt;
    const decay = shake.decay ? this.shakeRemaining / shake.duration : 1;
    const magnitude = this.shakeRemaining > 0 ? shake.magnitude * decay : 0;
    const kick = this.kickOffset();
    const { shake: comfort } = Comfort;
    this.shakeOffset = {
      x: ((Math.random() * 2 - 1) * magnitude + kick.x) * comfort,
      y: ((Math.random() * 2 - 1) * magnitude + kick.y) * comfort,
    };
  }

  apply(ctx) {
    const centerX = this.viewWidth / 2;
    const centerY = this.viewHeight / 2;
    ctx.translate(centerX + this.shakeOffset.x, centerY + this.shakeOffset.y);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-centerX - Math.round(this.viewX), -centerY - Math.round(this.viewY));
  }

  screenToWorld(point) {
    const centerX = this.viewWidth / 2;
    const centerY = this.viewHeight / 2;
    return {
      x: (point.x - centerX - this.shakeOffset.x) / this.zoom + centerX + this.viewX,
      y: (point.y - centerY - this.shakeOffset.y) / this.zoom + centerY + this.viewY,
    };
  }

  worldToScreen(point) {
    const centerX = this.viewWidth / 2;
    const centerY = this.viewHeight / 2;
    return {
      x: (point.x - centerX - Math.round(this.viewX)) * this.zoom + centerX + this.shakeOffset.x,
      y: (point.y - centerY - Math.round(this.viewY)) * this.zoom + centerY + this.shakeOffset.y,
    };
  }

  visibleBounds() {
    const pad = Math.abs(this.shakeOffset.x) + Math.abs(this.shakeOffset.y) + 2;
    const unseen = 1 - 1 / Math.min(this.zoom, this.restZoom);
    const aside = (this.viewWidth / 2) * unseen - pad;
    const over = (this.viewHeight / 2) * unseen - pad;
    return {
      left: this.viewX + aside,
      top: this.viewY + over,
      right: this.viewX + this.viewWidth - aside,
      bottom: this.viewY + this.viewHeight - over,
    };
  }
}
