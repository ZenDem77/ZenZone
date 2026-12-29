import { MENU_LAYOUT } from '../../data/menuScreens.js';

export class Entrance {
  constructor({ time, slide } = MENU_LAYOUT.entrance) {
    this.time = time;
    this.slide = slide;
    this.age = 0;
  }

  get share() {
    return 1 - (1 - Math.min(1, this.age / this.time)) ** 3;
  }

  start() {
    this.age = 0;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx, side, draw) {
    const { share } = this;
    ctx.save();
    ctx.globalAlpha *= share;
    ctx.translate(side * (1 - share) * this.slide, 0);
    draw();
    ctx.restore();
  }
}
