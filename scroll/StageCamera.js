import { Camera } from '../world/Camera.js';

export class StageCamera extends Camera {
  visibleBounds() {
    const corner = this.screenToWorld({ x: 0, y: 0 });
    const end = this.screenToWorld({ x: this.viewWidth, y: this.viewHeight });
    return { left: corner.x - 2, top: corner.y - 2, right: end.x + 2, bottom: end.y + 2 };
  }
}
