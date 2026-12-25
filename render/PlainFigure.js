import { CONFIG } from '../data/config.js';
import { ClassLook } from './ClassLook.js';

export class PlainFigure {
  constructor({ color, look, angle }) {
    this.radius = CONFIG.player.radius;
    this.color = color;
    this.look = new ClassLook(look);
    this.angle = angle;
  }

  render(ctx, time) {
    ClassLook.paintIcon(ctx, this.look, this.color, { x: 0, y: 0, radius: this.radius, time, angle: this.angle });
  }
}
