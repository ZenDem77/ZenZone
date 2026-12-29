import { BOSS_LETTERS } from '../data/bossLetters.js';
import { CONFIG } from '../data/config.js';
import { BOSS_INTRO } from '../data/dungeonBosses.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { Comfort } from '../systems/Comfort.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';

const SPACE = 0.4;

export class DungeonBossIntro {
  constructor(state, boss) {
    this.state = state;
    this.boss = boss;
    this.time = 0;
    this.slammed = false;
    const { camera } = state;
    this.from = { x: camera.x + camera.viewWidth / 2, y: camera.y + camera.viewHeight / 2 };
    this.letters = this.layout();
    this.frame();
  }

  get finished() {
    return this.time >= BOSS_INTRO.duration;
  }

  skip() {
    this.time = BOSS_INTRO.duration;
  }

  ramp({ at, time }) {
    return Easing.clamp01((this.time - at) / time);
  }

  layout() {
    const { height, spacing } = BOSS_INTRO.letter;
    const letters = [...this.boss.tier.name.toUpperCase()].map((letter) => BOSS_LETTERS[letter] ?? { width: SPACE, lines: null });
    const total = letters.reduce((sum, { width }) => sum + width * height, 0) + spacing * (letters.length - 1);
    let left = -total / 2;
    return letters.flatMap(({ width, lines }) => {
      const placed = lines?.map((line) => line.map(([x, y]) => [left + x * height, (y - 0.5) * height]));
      left += width * height + spacing;
      return placed ? [placed] : [];
    });
  }

  update(realDt) {
    this.time += realDt;
    this.boss.expression.changedAt = -Infinity;
    this.boss.introduce?.(this, realDt);
    if (!this.slammed && this.time >= BOSS_INTRO.slam.at + BOSS_INTRO.slam.time) {
      this.slammed = true;
      this.state.sound('bossName', { at: this.boss });
      this.boss.voice(this.boss.voices.greet ?? this.boss.voices.roar, this.state);
      this.state.camera.shake(BOSS_INTRO.shake);
    }
    this.frame();
  }

  frame() {
    const { duration, pan, back, zoom, lift } = BOSS_INTRO;
    const near = Easing.inOut(Easing.clamp01(this.time / pan)) * (1 - Easing.inOut(Easing.clamp01((this.time - duration + back) / back)));
    const { boss, from, state } = this;
    const { restZoom } = state.camera;
    state.camera.frame(from.x + (boss.x - from.x) * near, from.y + (boss.y + lift - from.y) * near, restZoom + (zoom - restZoom) * near);
  }

  render(ctx) {
    const { duration, bars, fade, slam, flash } = BOSS_INTRO;
    const shown = Math.min(Easing.clamp01(this.time / bars.time), Easing.clamp01((duration - this.time) / fade));
    GlowDisc.render(ctx, CONFIG.canvas.width / 2, BOSS_INTRO.y, 330, this.boss.kit.colors.glow, 0.4 * shown * this.ramp(slam));
    CinematicOverlay.renderBars(ctx, bars, Easing.out(shown));
    const lit = this.time - slam.at - slam.time;
    if (lit >= 0 && lit < flash.time) CinematicOverlay.renderFill(ctx, '#ffffff', Comfort.flash(flash.opacity) * (1 - lit / flash.time));
    ctx.save();
    ctx.globalAlpha = shown;
    this.renderName(ctx);
    ctx.restore();
    CinematicOverlay.renderSkipHint(ctx, CONFIG.bossIntro.skip, bars.height * shown);
  }

  renderName(ctx) {
    const { slam, y, letter } = BOSS_INTRO;
    const landed = this.ramp(slam);
    if (landed <= 0) return;
    const { glow } = this.boss.kit.colors;
    const scale = slam.from + (1 - slam.from) * Easing.in(landed);
    ctx.globalAlpha *= landed;
    ctx.translate(CONFIG.canvas.width / 2, y);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.lineJoin = 'miter';
    ctx.miterLimit = letter.miter;
    ctx.lineCap = 'butt';
    const face = ctx.createLinearGradient(0, -letter.height / 2, 0, letter.height / 2);
    face.addColorStop(0, '#ffffff');
    face.addColorStop(1, glow);
    this.strokeLetters(ctx, letter.ink, letter.width + letter.edge);
    this.strokeLetters(ctx, face, letter.width);
    ctx.restore();
    this.renderSlash(ctx, glow);
    this.renderTitle(ctx, glow);
  }

  strokeLetters(ctx, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    this.letters.forEach((lines) => lines.forEach((line) => {
      ctx.beginPath();
      line.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.stroke();
    }));
  }

  renderSlash(ctx, glow) {
    const { slash, letter } = BOSS_INTRO;
    const drawn = Easing.out(this.ramp(slash));
    if (drawn <= 0) return;
    const y = letter.height * 0.72;
    ctx.fillStyle = glow;
    ctx.beginPath();
    [[-slash.reach, y], [slash.reach * (drawn * 2 - 1), y - slash.width / 2], [slash.reach * (drawn * 2 - 1) + 12, y], [slash.reach * (drawn * 2 - 1), y + slash.width / 2]].forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.closePath();
    ctx.fill();
  }

  renderTitle(ctx, glow) {
    const { title } = BOSS_INTRO;
    const shown = Easing.out(this.ramp(title));
    if (shown <= 0) return;
    const letters = [...this.boss.kit.title.toUpperCase()];
    ctx.font = `bold ${title.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = BOSS_INTRO.letter.ink;
    ctx.lineWidth = 5;
    ctx.fillStyle = glow;
    ctx.globalAlpha *= shown;
    const widths = letters.map((letter) => ctx.measureText(letter).width);
    let x = -(widths.reduce((sum, width) => sum + width, 0) + title.spacing * (letters.length - 1)) / 2;
    letters.forEach((letter, index) => {
      ctx.strokeText(letter, x, title.offset);
      ctx.fillText(letter, x, title.offset);
      x += widths[index] + title.spacing;
    });
  }
}
