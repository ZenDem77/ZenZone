import { CONFIG } from '../data/config.js';
import { FRAME_RATE } from '../data/frameRate.js';
import { FrameRate } from '../systems/FrameRate.js';
import { Smoothness } from '../systems/Smoothness.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { MapRenderer } from './MapRenderer.js';
import { PictureShelf } from './PictureShelf.js';

export class StillWorld {
  constructor() {
    this.drop();
  }

  drop() {
    this.picture = null;
    this.size = '';
    this.age = 0;
    this.targets = [];
  }

  render(ctx, draw) {
    const { width, height } = ctx.canvas;
    const size = `${width}x${height}x${Smoothness.level}`;
    this.age += FrameRate.ticks;
    if (!this.picture || this.size !== size || !PictureShelf.isWhole(this.picture) || this.age >= FRAME_RATE.still) this.paint(width, height, size, draw);
    TouchTargets.list.push(...this.targets);
    ctx.drawImage(this.picture, 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  }

  paint(width, height, size, draw) {
    if (!this.picture || this.size !== size || !PictureShelf.isWhole(this.picture)) this.picture = PictureShelf.guard(MapRenderer.createCanvas(width, height));
    Object.assign(this, { size, age: 0 });
    const own = this.picture.getContext('2d');
    own.save();
    own.scale(width / CONFIG.canvas.width, height / CONFIG.canvas.height);
    const { list } = TouchTargets;
    TouchTargets.list = [];
    draw(own);
    this.targets = TouchTargets.list;
    TouchTargets.list = list;
    own.restore();
  }
}
