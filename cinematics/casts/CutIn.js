import { CONFIG } from '../../data/config.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';

export class CutIn {
  constructor(skill) {
    const { player, settings } = skill;
    this.name = settings.name;
    this.colors = settings.cast.colors;
    this.puppet = new player.constructor(player.classDef, 0, 0);
    this.puppet.setLook(player.path.at(-1));
    this.puppet.aimAngle = this.settings.aim[player.classDef.id];
    const random = new SeededRandom(settings.cast.seed + 3);
    this.lines = Array.from({ length: this.settings.lines }, () => ({ x: random.next(), y: random.range(-0.5, 0.5), length: random.range(90, 320), width: random.range(1.5, 6), speed: random.range(1.4, 3) }));
  }

  get settings() {
    return CONFIG.skillCast.cutIn;
  }

  render(ctx, time, enter, leave) {
    if (enter <= 0 || leave >= 1) return;
    const { y, height, slant, edge, scale, figure, title } = this.settings;
    const { width } = CONFIG.canvas;
    const open = Easing.out(enter) * (1 - Easing.in(leave));
    const half = (height / 2) * open;
    ctx.save();
    ctx.translate(width / 2, y);
    ctx.rotate(slant);
    ctx.fillStyle = this.colors.core;
    ctx.fillRect(-width, -half - edge, width * 2, (half + edge) * 2);
    ctx.beginPath();
    ctx.rect(-width, -half, width * 2, half * 2);
    ctx.clip();
    const fill = ctx.createLinearGradient(-width / 2, 0, width / 2, 0);
    [this.colors.dark, this.colors.deep, this.colors.dark].forEach((color, index) => fill.addColorStop(index / 2, color));
    ctx.fillStyle = fill;
    ctx.fillRect(-width, -half, width * 2, half * 2);
    ctx.fillStyle = this.colors.mid;
    ctx.globalAlpha = 0.5;
    this.lines.forEach((line) => {
      const x = (((line.x - time * line.speed) % 1) + 1) % 1;
      ctx.fillRect((x * 1.4 - 0.7) * width, line.y * height, line.length, line.width);
    });
    ctx.globalAlpha = 1;
    const slide = 1 - Easing.out(enter);
    ctx.save();
    ctx.translate(figure.x - slide * figure.from + time * figure.drift, figure.y);
    ctx.scale(scale, scale);
    this.puppet.render(ctx, time);
    ctx.restore();
    ctx.transform(1, 0, title.slant, 1, 0, 0);
    ctx.font = `bold ${title.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = title.outline;
    ctx.strokeStyle = this.colors.dark;
    ctx.fillStyle = this.colors.core;
    const x = title.x + slide * title.from - time * title.drift;
    ctx.strokeText(this.name, x, 0);
    ctx.fillText(this.name, x, 0);
    ctx.restore();
  }
}
