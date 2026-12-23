export class Rehearsal {
  constructor(game, create, times) {
    this.game = game;
    this.create = create;
    this.times = times;
    this.scene = null;
    this.probe = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  }

  steps() {
    return [
      () => { this.scene = this.create(); },
      ...this.times.map((time) => () => this.show(time)),
      () => { this.scene = null; },
    ];
  }

  show(time) {
    const { game: { canvas, ctx }, scene, probe } = this;
    const { decide, land } = scene.beats;
    scene.result = time < decide ? null : 'hit';
    if (time < land) scene.render(ctx, time);
    else {
      scene.floor.age = time - land;
      scene.floor.render(ctx);
    }
    probe.drawImage(canvas, 0, 0, 1, 1);
    probe.getImageData(0, 0, 1, 1);
  }
}
