import { Vec } from './Vec.js';

const NEAR = 0.1;
const FAR = 4000;
const DEGREES = Math.PI / 180;

export class Eye {
  constructor({ at, look, yaw = 0, pitch = 0, roll = 0, fov, near = NEAR }, { width, height }, sharpness = 1) {
    this.at = at;
    this.near = near;
    this.fov = fov;
    const [forward, up] = look ? [Vec.unit(Vec.sub(look, at)), [0, 1, 0]] : Eye.directions(yaw * DEGREES, pitch * DEGREES);
    this.forward = forward;
    const right = Vec.unit(Vec.cross(forward, up));
    const top = Vec.cross(right, forward);
    const cos = Math.cos(roll * DEGREES);
    const sin = Math.sin(roll * DEGREES);
    this.right = Vec.add(Vec.scale(right, cos), top, sin);
    this.up = Vec.add(Vec.scale(top, cos), right, -sin);
    this.width = width;
    this.height = height;
    this.tall = Math.tan((fov * DEGREES) / 2);
    this.wide = (this.tall * width) / height;
    this.pixel = (2 * this.tall) / (height * sharpness);
    this.matrix = this.combine();
  }

  static directions(yaw, pitch) {
    const flat = Math.cos(pitch);
    const high = Math.sin(pitch);
    return [[Math.sin(yaw) * flat, high, -Math.cos(yaw) * flat], [-Math.sin(yaw) * high, flat, Math.cos(yaw) * high]];
  }

  get uniforms() {
    return { uEye: this.at, uRight: this.right, uUp: this.up, uForward: this.forward, uLens: [this.wide, this.tall], uPixel: this.pixel, uMatrix: this.matrix };
  }

  combine() {
    const { at, right, up, forward, wide, tall, near } = this;
    const view = [right[0], up[0], -forward[0], 0, right[1], up[1], -forward[1], 0, right[2], up[2], -forward[2], 0, -Vec.dot(right, at), -Vec.dot(up, at), Vec.dot(forward, at), 1];
    const lens = [1 / wide, 0, 0, 0, 0, 1 / tall, 0, 0, 0, 0, (FAR + near) / (near - FAR), -1, 0, 0, (2 * FAR * near) / (near - FAR), 0];
    const matrix = new Float32Array(16);
    for (let column = 0; column < 4; column++) for (let row = 0; row < 4; row++) for (let step = 0; step < 4; step++) matrix[column * 4 + row] += view[column * 4 + step] * lens[step * 4 + row];
    return matrix;
  }

  project(point) {
    const away = Vec.sub(point, this.at);
    const depth = Vec.dot(away, this.forward);
    return {
      x: this.width * (0.5 + (0.5 * Vec.dot(away, this.right)) / (depth * this.wide)),
      y: this.height * (0.5 - (0.5 * Vec.dot(away, this.up)) / (depth * this.tall)),
      depth,
      scale: this.height / (2 * this.tall * depth),
    };
  }
}
