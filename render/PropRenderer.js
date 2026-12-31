import { CONFIG } from '../data/config.js';
import { FrameRate } from '../systems/FrameRate.js';
import { PictureShelf } from './PictureShelf.js';
import { SpatialGrid } from './SpatialGrid.js';
import { PropPainter } from './PropPainter.js';

export class PropRenderer {
  constructor(props, map, createCanvas) {
    this.map = map;
    this.createCanvas = createCanvas;
    this.images = new PictureShelf();
    this.fades = new Map();
    this.grid = new SpatialGrid([...props].sort((a, b) => a.y - b.y), map.look.cellSize);
  }

  get settings() {
    return CONFIG.landscape;
  }

  image(prop) {
    const look = this.map.lookAt(prop);
    return this.images.take(`${look.id}${PropPainter.key(prop)}`, () => this.paint(prop, look));
  }

  paint(prop, look) {
    const { half, height, foot } = this.settings.view[prop.kind];
    const canvas = this.createCanvas(half * 2, height + foot);
    const ctx = canvas.getContext('2d');
    ctx.translate(half, height);
    PropPainter.paint(ctx, prop, look);
    return canvas;
  }

  hides(prop, actors) {
    const { cover } = this.settings.view[prop.kind];
    return actors.some((actor) => Math.abs(actor.x - prop.x) < cover[0] + actor.radius && actor.y < prop.y && actor.y > prop.y - cover[1] - actor.radius);
  }

  render(ctx, view, time, actors) {
    const { fade, sway } = this.settings;
    const ease = FrameRate.eased(fade.ease);
    const visible = this.grid.query(view, fade.margin).sort((a, b) => a.y - b.y);
    const fades = new Map();
    for (const prop of visible) {
      const { half, height } = this.settings.view[prop.kind];
      const target = this.hides(prop, actors) ? fade.opacity : 1;
      const before = this.fades.get(prop) ?? target;
      const opacity = before + (target - before) * ease;
      fades.set(prop, opacity);
      const image = this.image(prop);
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(prop.x, prop.y);
      if (prop.kind === 'tree' && !this.settings.sway.stiff.includes(prop.species)) ctx.transform(1, 0, Math.sin(time * sway.rate + prop.phase) * sway.amount, 1, 0, 0);
      ctx.drawImage(image, -half, -height);
      ctx.restore();
    }
    this.fades = fades;
  }
}
