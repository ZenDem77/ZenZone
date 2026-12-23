import { CONFIG } from '../data/config.js';
import { LOADING_TIPS } from '../data/loading.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from './TextFit.js';

const TAU = Math.PI * 2;

export class LoadingScreen {
  static WAIT = 'wait';

  constructor() {
    this.instant = false;
    this.active = false;
    this.steps = [];
    this.tipIndexes = {};
    const random = new SeededRandom(this.settings.stars.seed);
    const { count, minSize, maxSize } = this.settings.stars;
    this.stars = Array.from({ length: count }, () => ({ x: random.next() * CONFIG.canvas.width, y: random.next() * CONFIG.canvas.height, size: random.range(minSize, maxSize), phase: random.next() * TAU }));
  }

  get settings() {
    return CONFIG.loading;
  }

  nextTip(place, difficulty) {
    const known = LOADING_TIPS.filter((tip) => tip.from <= difficulty);
    const own = known.filter((tip) => tip.at === place);
    const tips = own.length > 0 ? own : known.filter((tip) => !tip.at);
    this.tipIndexes[place] = (this.tipIndexes[place] ?? Math.floor(Math.random() * tips.length)) + 1;
    return tips[this.tipIndexes[place] % tips.length];
  }

  begin({ title, subtitle, theme, difficulty, simple, place = 'map', minTime = this.settings.minTime }, steps) {
    if (this.instant) return;
    this.title = title;
    this.subtitle = subtitle;
    this.theme = this.settings.themes[theme] ?? this.settings.themes.meadow;
    this.tip = TutorialText.pick(this.nextTip(place, difficulty), simple, TutorialText.values());
    this.minTime = minTime;
    this.steps = [...steps];
    this.total = Math.max(1, steps.length);
    this.shown = 0;
    this.age = 0;
    this.leaving = 0;
    this.active = true;
  }

  get covers() {
    return this.active && this.leaving === 0;
  }

  work() {
    if (this.steps[0]?.() !== LoadingScreen.WAIT) this.steps.shift();
  }

  update(realDt) {
    this.age += realDt;
    const { fadeOut, catchUp } = this.settings;
    if (this.leaving > 0) {
      this.leaving += realDt;
      if (this.leaving >= fadeOut) this.active = false;
      return;
    }
    const done = Math.min(1 - this.steps.length / this.total, this.age / this.minTime);
    this.shown = Math.min(done, this.shown + realDt * catchUp);
    if (this.shown >= 1) this.leaving = realDt;
  }

  render(ctx) {
    const { width, height } = CONFIG.canvas;
    const { fadeIn, fadeOut } = this.settings;
    const fade = 1 - Math.min(1, this.leaving / fadeOut);
    const arrive = Math.min(1, this.age / fadeIn);
    ctx.save();
    ctx.globalAlpha = fade;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, this.theme.top);
    sky.addColorStop(1, this.theme.bottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    this.renderStars(ctx, fade);
    this.renderHills(ctx, fade);
    this.renderCircle(ctx, fade * arrive);
    this.renderText(ctx, fade * arrive);
    ctx.restore();
  }

  renderStars(ctx, fade) {
    const { stars } = this.settings;
    ctx.fillStyle = this.theme.star;
    for (const { x, y, size, phase } of this.stars) {
      const rise = (y - this.age * stars.rise * size + CONFIG.canvas.height * 4) % CONFIG.canvas.height;
      ctx.globalAlpha = fade * (0.35 + 0.45 * Math.sin(this.age * stars.twinkle + phase) ** 2);
      ctx.beginPath();
      ctx.arc(x, rise, size, 0, TAU);
      ctx.fill();
    }
  }

  renderHills(ctx, fade) {
    const { width, height } = CONFIG.canvas;
    const { hills } = this.settings;
    hills.forEach(({ rise, wave, opacity, phase }) => {
      ctx.globalAlpha = fade * opacity;
      ctx.fillStyle = this.theme.hill;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 20) ctx.lineTo(x, height - rise - Math.sin(x / wave + phase) * rise * 0.32 - Math.sin(x / (wave * 0.43) + phase * 2) * rise * 0.16);
      ctx.lineTo(width, height);
      ctx.fill();
    });
  }

  starPath(ctx, points, outer, inner, turn) {
    ctx.beginPath();
    for (let index = 0; index < points * 2; index++) {
      const radius = index % 2 ? inner : outer;
      const angle = turn + (index * Math.PI) / points;
      if (index === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
  }

  renderCircle(ctx, fade) {
    const { circle } = this.settings;
    const { radius, runes } = circle;
    const spin = this.age * circle.spin;
    ctx.save();
    ctx.translate(CONFIG.canvas.width / 2, circle.y);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.9);
    glow.addColorStop(0, this.theme.glow);
    glow.addColorStop(1, `${this.theme.glow}00`);
    ctx.globalAlpha = fade * (circle.glow + Math.sin(this.age * 2.4) * 0.05);
    ctx.fillStyle = glow;
    ctx.fillRect(-radius * 2, -radius * 2, radius * 4, radius * 4);
    ctx.strokeStyle = this.theme.line;
    ctx.globalAlpha = fade * 0.85;
    for (const [size, line] of [[1, 2.5], [0.88, 1.2], [0.52, 1.6]]) {
      ctx.lineWidth = line;
      ctx.beginPath();
      ctx.arc(0, 0, radius * size, 0, TAU);
      ctx.stroke();
    }
    ctx.lineWidth = 1.4;
    for (const turn of [0, Math.PI / 4]) {
      ctx.beginPath();
      for (let index = 0; index < 4; index++) {
        const angle = turn - spin * 0.6 + (index * Math.PI) / 2;
        if (index === 0) ctx.moveTo(Math.cos(angle) * radius * 0.88, Math.sin(angle) * radius * 0.88);
        else ctx.lineTo(Math.cos(angle) * radius * 0.88, Math.sin(angle) * radius * 0.88);
      }
      ctx.closePath();
      ctx.stroke();
    }
    for (let index = 0; index < runes; index++) {
      const lit = this.shown * runes > index;
      const angle = spin + (index / runes) * TAU - Math.PI / 2;
      ctx.save();
      ctx.translate(Math.cos(angle) * radius, Math.sin(angle) * radius);
      ctx.globalAlpha = fade;
      this.starPath(ctx, 4, lit ? circle.rune : circle.rune * 0.7, circle.rune * 0.32, spin * 2);
      ctx.fillStyle = lit ? this.theme.core : this.theme.top;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = fade;
    const beat = 1 + Math.sin(this.age * 3) * 0.05;
    ctx.fillStyle = this.theme.line;
    this.starPath(ctx, 4, radius * 0.46 * beat, radius * 0.13, -Math.PI / 2);
    ctx.fill();
    ctx.fillStyle = this.theme.core;
    this.starPath(ctx, 4, radius * 0.3 * beat, radius * 0.08, -Math.PI / 4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.1, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  renderText(ctx, fade) {
    const { width } = CONFIG.canvas;
    const { text, bar } = this.settings;
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.theme.core;
    TextFit.fillLine(ctx, this.title, width / 2, text.titleY, text.width, text.title, { bold: true, family: text.font });
    ctx.fillStyle = this.theme.text;
    TextFit.fillLine(ctx, this.subtitle, width / 2, text.subtitleY, text.width, text.subtitle);
    ctx.fillStyle = this.theme.line;
    ctx.globalAlpha = fade * 0.3;
    ctx.fillRect(width / 2 - bar.width / 2, bar.y, bar.width, bar.height);
    ctx.globalAlpha = fade;
    ctx.fillRect(width / 2 - bar.width / 2, bar.y, bar.width * this.shown, bar.height);
    ctx.save();
    ctx.translate(width / 2 - bar.width / 2 + bar.width * this.shown, bar.y + bar.height / 2);
    ctx.fillStyle = this.theme.core;
    this.starPath(ctx, 4, bar.star, bar.star * 0.3, 0);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = this.theme.text;
    TextFit.fillLine(ctx, this.tip, width / 2, text.tipY, text.width, text.tip);
  }
}
