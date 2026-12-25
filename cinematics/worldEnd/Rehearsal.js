import { WORLD_END, ZEN_ULTIMATE, ZEN_ULTIMATE_TEXT } from '../../data/zenUltimate.js';
import { OmenArt } from '../../render/zen/OmenArt.js';

export class Rehearsal {
  constructor(game, create, times) {
    this.game = game;
    this.create = create;
    this.times = times;
    this.scene = null;
    this.probe = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  }

  steps(checks = []) {
    return [
      () => { this.scene = this.create(); },
      () => this.warn(),
      ...checks,
      ...this.times.map((time) => () => this.show(time)),
      () => { this.scene = null; },
    ];
  }

  warn() {
    const { ctx } = this.game;
    WORLD_END.omens.forEach((share) => {
      OmenArt.render(ctx, ZEN_ULTIMATE.spots.zen, share, share);
      OmenArt.line(ctx, ZEN_ULTIMATE_TEXT.line.standard, share, share);
    });
    this.settle();
  }

  show(time) {
    const { game: { ctx }, scene } = this;
    const { decide, land } = scene.beats;
    scene.result = time < decide ? null : 'hit';
    if (time < land) scene.render(ctx, time);
    else {
      scene.floor.age = time - land;
      scene.floor.render(ctx);
      scene.renderLanding(ctx, time - land);
    }
    this.settle();
  }

  settle() {
    const { game: { canvas }, probe } = this;
    probe.drawImage(canvas, 0, 0, 1, 1);
    probe.getImageData(0, 0, 1, 1);
  }
}
