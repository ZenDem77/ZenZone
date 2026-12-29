import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { MENU_FIGURE } from '../../data/menuScreens.js';
import { HeroFigure } from '../character/HeroFigure.js';
import { UiSounds } from '../UiSounds.js';

export class MenuFigure extends HeroFigure {
  constructor() {
    super();
    this.age = 0;
  }

  get look() {
    const { y, looks, plain, long, glow, restAngle } = MENU_FIGURE;
    const { figure } = CHARACTER_VIEW;
    const color = this.puppet?.color ?? CONFIG.theme.accent;
    return { ...figure, y, looks, long, plain: { ...figure.plain, ...plain }, restAngle: { ...figure.restAngle, ...restAngle }, light: { radius: glow.radius, inner: `${color}${glow.inner}`, outer: `${color}${glow.outer}` } };
  }

  show(player) {
    this.reset(player);
    this.age = 0;
  }

  swing() {
    super.swing();
    UiSounds.emit(this.puppet.classDef.swingSound);
  }

  update(realDt, input, context, area) {
    this.age += realDt;
    super.update(realDt, input, context, area);
  }

  render(ctx, context) {
    const { time, from } = MENU_FIGURE.enter;
    const share = 1 - (1 - Math.min(1, this.age / time)) ** 3;
    const size = from + (1 - from) * share;
    const { x, y } = this.center;
    ctx.save();
    ctx.globalAlpha *= share;
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.translate(-x, -y);
    super.render(ctx, context);
    ctx.restore();
  }

  renderName() {}
}
