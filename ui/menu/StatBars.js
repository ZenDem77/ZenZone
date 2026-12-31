import { CONFIG } from '../../data/config.js';
import { CLASS_VIEW } from '../../data/menuScreens.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { SpeedWords } from '../SpeedWords.js';

const FASTER_WHEN_LOWER = ['attackSpeed'];

export class StatBars {
  constructor() {
    this.shown = null;
  }

  static get keys() {
    return CLASS_VIEW.about.stats.order;
  }

  static worth(classDef, key) {
    const value = StatSystem.levelValue(classDef, key, 1);
    return FASTER_WHEN_LOWER.includes(key) ? 1 / value : value;
  }

  static share(classDef, key) {
    const { least } = CLASS_VIEW.about.stats.bar;
    const all = ClassSystem.shown().map((entry) => StatBars.worth(entry, key));
    const [low, high] = [Math.min(...all), Math.max(...all)];
    return high === low ? 1 : least + (1 - least) * ((StatBars.worth(classDef, key) - low) / (high - low));
  }

  static text(classDef, key, simple) {
    const value = StatSystem.levelValue(classDef, key, 1);
    return SpeedWords.pick(key, value, simple) ?? StatSystem.format(key, value);
  }

  static label(key) {
    return CONFIG.stats.find((stat) => stat.key === key);
  }

  clear() {
    this.shown = null;
  }

  update(realDt, classDef) {
    const wanted = Object.fromEntries(StatBars.keys.map((key) => [key, StatBars.share(classDef, key)]));
    if (!this.shown) {
      this.shown = wanted;
      return;
    }
    const step = 1 - Math.exp(-CLASS_VIEW.about.stats.bar.ease * realDt);
    StatBars.keys.forEach((key) => { this.shown[key] += (wanted[key] - this.shown[key]) * step; });
  }

  render(ctx, page, rect, classDef, simple) {
    const { y, row, bar } = CLASS_VIEW.about.stats;
    const { words } = page;
    StatBars.keys.forEach((key, index) => {
      const { label, color } = StatBars.label(key);
      const middle = rect.y + y + index * row;
      const width = rect.width - bar.x - bar.right;
      page.text(ctx, label, rect.x, middle, { color: words.muted, baseline: 'middle' });
      page.text(ctx, StatBars.text(classDef, key, simple), rect.x + rect.width, middle, { bold: true, align: 'right', baseline: 'middle' });
      const share = this.shown?.[key] ?? StatBars.share(classDef, key);
      this.renderBar(ctx, { x: rect.x + bar.x, y: middle - bar.height / 2, width, height: bar.height }, share, color, bar.back);
    });
  }

  renderBar(ctx, { x, y, width, height }, share, color, back) {
    ctx.save();
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width * share, height, height / 2);
    ctx.fill();
    ctx.restore();
  }
}
