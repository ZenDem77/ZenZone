import { CONFIG } from '../../data/config.js';
import { DEEP } from '../../data/kiyo/deep.js';
import { Eye } from '../worldEnd/solid/gl/Eye.js';

export class DeepView {
  constructor({ high, away, look, fov, head, yaw, pitch }, sharpness = 1) {
    this.eye = new Eye({ at: [0, high, away], look: [0, look, 0], fov }, CONFIG.canvas, sharpness);
    const flat = Math.cos(pitch);
    this.head = head;
    this.face = [Math.sin(yaw) * flat, -Math.sin(pitch), Math.cos(yaw) * flat];
    this.side = [Math.cos(yaw), 0, -Math.sin(yaw)];
    this.top = [Math.sin(yaw) * Math.sin(pitch), flat, Math.cos(yaw) * Math.sin(pitch)];
  }

  world([x, y, z]) {
    return this.head.map((at, axis) => at + (this.side[axis] * x + this.top[axis] * y + this.face[axis] * z) * DEEP.size);
  }

  spot(point, mirrored = false) {
    const [x, y, z] = this.world(point);
    return this.eye.project([x, mirrored ? -y : y, z]);
  }

  afloat([x, z]) {
    const [wide, , far] = this.world([x, this.level, z]);
    return this.ground(wide, far);
  }

  get level() {
    return -this.head[1] / DEEP.size;
  }

  ground(x, z) {
    return this.eye.project([x, 0, z]);
  }

  get horizon() {
    return this.ground(0, -4000).y;
  }

  height(point) {
    return this.world(point)[1];
  }
}
