import { CONFIG } from '../../data/config.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { Ribbon } from './Ribbon.js';

export class CloseUp {
  constructor(player, art) {
    this.art = art;
    this.colors = art.colors;
    this.name = art.settings.name;
    this.puppet = new player.constructor(player.classDef, 0, 0);
    this.puppet.setLook(player.path.at(-1));
    this.puppet.aimAngle = this.settings.aim[player.classDef.id];
    art.poseFigure(this.puppet);
    const random = new SeededRandom(art.settings.art.seed + 5);
    this.streaks = Array.from({ length: this.settings.streaks }, () => ({ y: random.range(-0.2, 1.1), bend: random.range(80, 260), width: random.range(6, 46), speed: random.range(0.25, 0.7), offset: random.range(0, 1) }));
    this.sparks = Array.from({ length: this.settings.sparks }, () => ({ x: random.range(0, 1), y: random.range(0, 1), size: random.range(1.5, 4.5), speed: random.range(0.03, 0.12) }));
  }

  get settings() {
    return CONFIG.ultimate.closeUp;
  }

  renderFigure(ctx, zoom = 1, time = 0) {
    const { scale, x, y } = this.settings;
    const { width, height } = CONFIG.canvas;
    ctx.save();
    ctx.translate(width * x, height * y);
    ctx.scale(scale * zoom, scale * zoom);
    this.puppet.render(ctx, time);
    ctx.restore();
  }

  render(ctx, time, share) {
    const { width, height } = CONFIG.canvas;
    const { zoomFrom, zoomTo } = this.settings;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, this.colors.dark);
    sky.addColorStop(0.55, this.colors.ink);
    sky.addColorStop(1, this.colors.dark);
    ctx.save();
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    (this.art.renderBackdrop ? this.art : this).renderBackdrop(ctx, time, share);
    ctx.globalAlpha = 1;
    this.renderFigure(ctx, zoomFrom + (zoomTo - zoomFrom) * Easing.out(share), time);
    this.renderTitle(ctx, share);
    ctx.restore();
  }

  renderBackdrop(ctx, time) {
    const { width, height } = CONFIG.canvas;
    for (const streak of this.streaks) {
      const shift = ((time * streak.speed + streak.offset) % 1) * 1.6 - 0.3;
      Ribbon.render(ctx, (t) => ({ x: width * (shift - 0.6 + t * 1.2), y: height * streak.y + Math.sin(t * Math.PI) * streak.bend }), {
        from: 0, to: 1, width: streak.width, colors: this.colors, opacity: 0.55,
      });
    }
    ctx.fillStyle = this.colors.core;
    for (const spark of this.sparks) {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 6 + spark.x * 20);
      const y = ((spark.y - time * spark.speed) % 1 + 1) % 1;
      ctx.beginPath();
      ctx.arc(spark.x * width, y * height, spark.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderTitle(ctx, share) {
    const { title } = this.settings;
    const { height } = CONFIG.canvas;
    const slide = Easing.out(Easing.clamp01(share / title.slide));
    ctx.save();
    ctx.translate(title.x - (1 - slide) * title.from, height * title.y);
    ctx.transform(1, 0, title.slant, 1, 0, 0);
    ctx.font = `bold ${title.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const width = ctx.measureText(this.name).width + title.padding * 2;
    ctx.fillStyle = this.colors.dark;
    ctx.fillRect(-title.padding, -title.size * 0.8, width, title.size * 1.6);
    ctx.fillStyle = this.colors.mid;
    ctx.fillRect(-title.padding, title.size * 0.8, width * slide, title.bar);
    ctx.fillStyle = this.colors.core;
    ctx.fillText(this.name, 0, 0);
    ctx.restore();
  }
}
