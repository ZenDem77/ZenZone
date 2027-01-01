import { MapRenderer } from './MapRenderer.js';

const AROUND = Array.from({ length: 8 }, (_, index) => [Math.cos((index / 8) * Math.PI * 2), Math.sin((index / 8) * Math.PI * 2)]);

export class TinyOutline {
  constructor({ color, room }) {
    Object.assign(this, { color, room, canvas: null });
  }

  render(ctx, { x, y }, width, opacity, draw) {
    if (opacity <= 0) return;
    const { room, color } = this;
    this.canvas ??= MapRenderer.createCanvas(room * 2, room * 2);
    const own = this.canvas.getContext('2d');
    own.save();
    own.clearRect(0, 0, room * 2, room * 2);
    own.translate(room - x, room - y);
    draw(own);
    own.restore();
    own.save();
    own.globalCompositeOperation = 'source-in';
    own.fillStyle = color;
    own.fillRect(0, 0, room * 2, room * 2);
    own.restore();
    ctx.save();
    ctx.globalAlpha *= opacity;
    AROUND.forEach(([dx, dy]) => ctx.drawImage(this.canvas, x - room + dx * width, y - room + dy * width));
    ctx.restore();
  }
}
