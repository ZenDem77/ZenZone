import { Vec } from './Vec.js';

export class Turn {
  static toward(way, roll = 0) {
    const [x, y, z] = Vec.unit(way);
    const half = Math.sqrt(Math.max(0, (1 + y) / 2));
    const lean = half < 1e-4 ? [1, 0, 0, 0] : [z / (2 * half), 0, -x / (2 * half), half];
    const [sin, cos] = [Math.sin(roll / 2), Math.cos(roll / 2)];
    const turned = [lean[0] * cos - lean[2] * sin, lean[3] * sin + lean[1] * cos, lean[2] * cos + lean[0] * sin, lean[3] * cos - lean[1] * sin];
    const far = Math.hypot(turned[0], turned[1], turned[2]);
    return far < 1e-6 ? [0, 1, 0, 0] : [turned[0] / far, turned[1] / far, turned[2] / far, 2 * Math.atan2(far, turned[3])];
  }
}
