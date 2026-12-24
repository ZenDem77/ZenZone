import { CONFIG } from '../../data/config.js';
import { COMPANION } from '../../data/companion.js';
import { ENDING_TIMING, TITLES_AFTER } from '../../data/ending.js';
import { MORNING } from '../../data/morning/script.js';
import { FRIENDS } from '../../data/song.js';
import { Song } from '../../systems/Song.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { MorningScene } from '../morning/MorningScene.js';
import { EndingScene } from './EndingScene.js';

export class TitleScene extends EndingScene {
  constructor(stage, timing = ENDING_TIMING.title) {
    super(stage, timing);
    this.cues = this.timing.lines.map(({ at, sound }) => [at, () => stage.sound(sound)]);
  }

  get score() {
    return Song.score('dawn', [...FRIENDS, 'zen']);
  }

  get beds() {
    return MorningScene.bedsAt(MORNING.duration + this.time);
  }

  opacityOf({ at, fadeIn, hold, fadeOut }) {
    return Easing.inOut(this.span(at, fadeIn)) * (1 - Easing.inOut(this.span(at + fadeIn + hold, fadeOut)));
  }

  draw(ctx) {
    const { lines, snow, back, lift, close } = this.timing;
    const { at, fadeIn } = lines.at(-1);
    const dark = Math.max(1 - Easing.inOut(this.span(...lift)), this.span(...close));
    if (dark < 1) this.stage.view.render(ctx, MORNING.duration + this.time);
    CinematicOverlay.renderFill(ctx, back, dark);
    const amount = snow[0] + (snow[1] - snow[0]) * this.span(at, fadeIn);
    this.stage.inWorld(ctx, { x: 0, y: 0, zoom: 1.3 }, () => this.stage.snowfall(ctx, amount));
    lines.forEach((line) => this.drawLine(ctx, line));
  }

  drawLine(ctx, line) {
    const opacity = this.opacityOf(line);
    if (opacity <= 0) return;
    const { grow, glowRadius, color, shade } = this.timing;
    const { width, height } = CONFIG.canvas;
    const { text, at, fadeIn, hold, fadeOut, size, glow = 0, y = 0.5, shaded = false } = line;
    const scale = 1 + grow * this.span(at, fadeIn + hold + fadeOut);
    ctx.save();
    ctx.translate(width / 2, height * y);
    ctx.scale(scale, scale);
    if (glow > 0) this.stage.glow(ctx, { x: 0, y: 0 }, glowRadius, COMPANION.colors.glow, glow * opacity);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (shaded) Object.assign(ctx, { shadowColor: shade.color, shadowBlur: shade.blur });
    ctx.fillText(TITLES_AFTER[text], 0, 0);
    if (shaded) ctx.fillText(TITLES_AFTER[text], 0, 0);
    ctx.restore();
  }
}
