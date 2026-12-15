import { CONFIG } from '../data/config.js';

export class Camera {
  constructor(viewWidth, viewHeight) {
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.x = 0;
    this.y = 0;
    this.reset();
  }

  reset() {
    this.zoom = 1;
    this.punchAge = Infinity;
    this.zoomProfile = null;
    this.shakeRemaining = 0;
    this.shakeOffset = { x: 0, y: 0 };
  }

  follow(target, bounds) {
    this.x = this.clampAxis(target.x - this.viewWidth / 2, bounds.width, this.viewWidth);
    this.y = this.clampAxis(target.y - this.viewHeight / 2, bounds.height, this.viewHeight);
  }

  clampAxis(value, worldSize, viewSize) {
    if (worldSize <= viewSize) return (worldSize - viewSize) / 2;
    return Math.min(Math.max(value, 0), worldSize - viewSize);
  }

  zoomPunch(profile) {
    this.zoomProfile = profile;
    this.punchAge = 0;
  }

  shake() {
    this.shakeRemaining = CONFIG.feel.shake.duration;
  }

  updateFeel(realDt) {
    const { shake } = CONFIG.feel;
    const zoom = this.zoomProfile;
    this.punchAge += realDt;
    if (!zoom) {
      this.zoom = 1;
    } else if (this.punchAge < zoom.inTime) {
      this.zoom = 1 + (zoom.peak - 1) * (this.punchAge / zoom.inTime);
    } else if (this.punchAge < zoom.inTime + zoom.outTime) {
      this.zoom = zoom.peak - (zoom.peak - 1) * ((this.punchAge - zoom.inTime) / zoom.outTime);
    } else {
      this.zoom = 1;
    }

    this.shakeRemaining = Math.max(0, this.shakeRemaining - realDt);
    const magnitude = this.shakeRemaining > 0 ? shake.magnitude : 0;
    this.shakeOffset = {
      x: (Math.random() * 2 - 1) * magnitude,
      y: (Math.random() * 2 - 1) * magnitude,
    };
  }

  apply(ctx) {
    const centerX = this.viewWidth / 2;
    const centerY = this.viewHeight / 2;
    ctx.translate(centerX + this.shakeOffset.x, centerY + this.shakeOffset.y);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-centerX - Math.round(this.x), -centerY - Math.round(this.y));
  }

  screenToWorld(point) {
    const centerX = this.viewWidth / 2;
    const centerY = this.viewHeight / 2;
    return {
      x: (point.x - centerX - this.shakeOffset.x) / this.zoom + centerX + this.x,
      y: (point.y - centerY - this.shakeOffset.y) / this.zoom + centerY + this.y,
    };
  }

  visibleBounds() {
    const pad = CONFIG.feel.shake.magnitude + 2;
    return {
      left: this.x - pad,
      top: this.y - pad,
      right: this.x + this.viewWidth + pad,
      bottom: this.y + this.viewHeight + pad,
    };
  }
}
