import { CONFIG } from '../../../data/config.js';
import { PASH_SOLID } from '../../../data/pash/solid.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const { view: VIEW } = PASH_SOLID;

export class BreathView {
  constructor(scene, picture) {
    this.scene = scene;
    this.picture = picture;
  }

  static open(scene) {
    const { state } = scene;
    const picture = state.breath?.begin(state, scene) ?? null;
    return picture ? new BreathView(scene, picture) : null;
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
    ctx.globalAlpha = opacity;
    ctx.drawImage(picture.render(scene.time, scene.shown), 0, 0, width, height);
    if (scene.landed) this.renderNumbers(ctx);
    ctx.restore();
  }

  renderNumbers(ctx) {
    const { scene: { state, player, time }, picture: { eye, play } } = this;
    const { x, y, depth } = eye.project(Vec.add(play.place(player, play.heroHigh(time)), eye.up, VIEW.numberHigh));
    if (depth <= 0) return;
    state.damageNumbers.numbers.filter(({ target }) => target === player).forEach((number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(VIEW.numberSize, VIEW.numberSize);
      ctx.translate(-number.x, -number.y);
      number.render(ctx);
      ctx.restore();
    });
  }
}
