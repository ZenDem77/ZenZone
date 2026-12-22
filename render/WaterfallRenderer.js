import { CONFIG } from '../data/config.js';

export class WaterfallRenderer {
  constructor(fall, random, look) {
    this.fall = fall;
    this.look = look;
    const { streaks, mist } = this.settings;
    const count = Math.round(fall.stream / streaks.spacing);
    this.streaks = Array.from({ length: count }, (_, index) => ({
      x: ((index + 0.5) / count - 0.5) * fall.stream + random.range(-2, 2),
      length: random.range(streaks.minLength, streaks.maxLength),
      speed: random.range(streaks.minSpeed, streaks.maxSpeed),
      phase: random.next(),
      width: random.range(streaks.minWidth, streaks.maxWidth),
    }));
    this.mist = Array.from({ length: mist.count }, () => ({ x: random.range(-0.6, 0.6), phase: random.next(), drift: random.range(-18, 18), size: random.range(mist.minSize, mist.maxSize) }));
  }

  get settings() {
    return CONFIG.landscape.fall;
  }

  visible(view) {
    const { fall } = this;
    return fall.x < view.right + 80 && fall.x + fall.width > view.left - 80 && fall.y < view.bottom + 160 && fall.y + fall.height > view.top - 160;
  }

  render(ctx, view, time) {
    if (!this.visible(view)) return;
    const { fall, settings } = this;
    const { colors } = this.look.water;
    const lip = fall.y + fall.height - fall.depth;
    const half = fall.stream / 2;
    ctx.save();
    ctx.translate(fall.baseX, 0);
    ctx.lineCap = 'round';
    this.renderChannel(ctx, colors, lip, half);
    const face = ctx.createLinearGradient(0, lip, 0, fall.baseY);
    face.addColorStop(0, colors.shallow);
    face.addColorStop(0.35, colors.middle);
    face.addColorStop(1, colors.shallow);
    ctx.fillStyle = face;
    ctx.fillRect(-half, lip - 2, fall.stream, fall.depth + 12);
    this.renderStreaks(ctx, time, lip);
    ctx.globalAlpha = settings.lip.opacity;
    ctx.fillStyle = settings.foam;
    ctx.beginPath();
    ctx.roundRect(-half, lip - 4, fall.stream, settings.lip.height, 4);
    ctx.fill();
    this.renderFoam(ctx, time, half);
    ctx.restore();
  }

  renderChannel(ctx, colors, lip, half) {
    const { fall } = this;
    const top = fall.y + 26;
    ctx.fillStyle = colors.wetSand;
    ctx.beginPath();
    ctx.ellipse(0, top + 22, half * 1.25, 34, 0, 0, Math.PI * 2);
    ctx.rect(-half - 6, top + 22, fall.stream + 12, lip - top - 22);
    ctx.fill();
    ctx.fillStyle = colors.middle;
    ctx.beginPath();
    ctx.ellipse(0, top + 24, half * 1.12, 26, 0, 0, Math.PI * 2);
    ctx.rect(-half, top + 24, fall.stream, lip - top - 24);
    ctx.fill();
  }

  renderStreaks(ctx, time, lip) {
    const { fall } = this;
    const { streaks, foam } = this.settings;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-fall.stream / 2, lip - 46, fall.stream, fall.depth + 54);
    ctx.clip();
    ctx.strokeStyle = foam;
    const travel = fall.depth + 90;
    for (const streak of this.streaks) {
      const progress = (time * streak.speed + streak.phase * travel) % travel;
      ctx.globalAlpha = streaks.opacity;
      ctx.lineWidth = streak.width;
      ctx.beginPath();
      ctx.moveTo(streak.x, lip - 60 + progress);
      ctx.lineTo(streak.x, lip - 60 + progress + streak.length);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderFoam(ctx, time, half) {
    const { base, mist, foam } = this.settings;
    const { baseY } = this.fall;
    ctx.fillStyle = foam;
    for (let index = 0; index < base.puffs; index++) {
      const place = (index + 0.5) / base.puffs - 0.5;
      const swell = 1 + Math.sin(time * base.rate + index * 1.9) * 0.18;
      ctx.globalAlpha = base.opacity;
      ctx.beginPath();
      ctx.ellipse(place * half * 2.3, baseY + 8 + Math.sin(index * 2.7) * 5, base.size * swell, base.size * 0.6 * swell, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const puff of this.mist) {
      const progress = (time / mist.period + puff.phase) % 1;
      ctx.globalAlpha = mist.opacity * Math.sin(Math.PI * progress);
      ctx.beginPath();
      ctx.arc(puff.x * half * 2 + puff.drift * progress, baseY + 4 - progress * mist.rise, puff.size * (0.7 + progress), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
