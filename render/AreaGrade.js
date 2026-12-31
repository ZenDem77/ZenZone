import { CONFIG } from '../data/config.js';
import { PictureShelf } from './PictureShelf.js';

export class AreaGrade {
  constructor(name, createCanvas) {
    this.settings = CONFIG.mapVisuals.grades[name];
    this.createCanvas = createCanvas;
    this.shelf = new PictureShelf();
  }

  paint() {
    const { color, center, edge, inner } = this.settings;
    const { detail } = CONFIG.mapVisuals.gradeImage;
    const width = CONFIG.canvas.width * detail;
    const height = CONFIG.canvas.height * detail;
    const outer = Math.hypot(width, height) / 2;
    const image = this.createCanvas(width, height);
    const ctx = image.getContext('2d');
    this.paintSunlight(ctx, width, height);
    const alpha = (value) => color + Math.round(value * 255).toString(16).padStart(2, '0');
    const gradient = ctx.createRadialGradient(width / 2, height / 2, outer * inner, width / 2, height / 2, outer);
    gradient.addColorStop(0, alpha(center));
    gradient.addColorStop(1, alpha(edge));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    return image;
  }

  paintSunlight(ctx, width, height) {
    const { opacity, reach } = CONFIG.mapVisuals.sunlight;
    const gradient = ctx.createLinearGradient(0, 0, width * reach, height * reach);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${opacity})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  render(ctx, view, opacity = 1) {
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.shelf.take('grade', () => this.paint()), view.left, view.top, view.right - view.left, view.bottom - view.top);
    ctx.restore();
  }
}
