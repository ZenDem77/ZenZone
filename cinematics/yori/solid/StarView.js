import { CONFIG } from '../../../data/config.js';
import { YORI_SOLID } from '../../../data/yori/solid.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const { view: VIEW } = YORI_SOLID;

export class StarView {
  constructor(scene, picture) {
    this.scene = scene;
    this.picture = picture;
  }

  static open(scene) {
    const { state } = scene;
    const picture = state.breath?.begin(state, scene) ?? null;
    return picture ? new StarView(scene, picture) : null;
  }

  get opacity() {
    return this.picture.play.opacity(this.scene.time);
  }

  get covers() {
    return this.opacity >= 1;
  }

  get sharpness() {
    return this.scene.state.breath.sharpness;
  }

  render(ctx) {
    const { scene, picture, opacity } = this;
    if (opacity <= 0) return;
    const { width, height } = CONFIG.canvas;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.drawImage(picture.render(scene.time, scene.shown), 0, 0, width, height);
    this.renderNumbers(ctx);
    ctx.restore();
  }

  renderNumbers(ctx) {
    const { scene: { state, player, boss }, picture: { eye, play } } = this;
    const spots = new Map([[player, play.heroAt], [boss, play.bossAt]]);
    state.damageNumbers.numbers.forEach((number) => {
      const spot = spots.get(number.target);
      if (!spot) return;
      const { x, y, depth } = eye.project(Vec.add(spot, eye.up, number.target === boss ? VIEW.numberHigh * 1.7 : VIEW.numberHigh));
      if (depth <= 0) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(VIEW.numberSize, VIEW.numberSize);
      ctx.translate(-number.x, -number.y);
      number.render(ctx);
      ctx.restore();
    });
  }
}
