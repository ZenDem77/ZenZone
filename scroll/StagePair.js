export const StagePair = (Scene) => class extends Scene {
  constructor(stage, ultimate) {
    stage.camera.restZoom = stage.scene.zoom;
    super(stage, ultimate);
  }

  begin() {
    super.begin({ solid: false });
  }

  follow() {
    const { x, y, zoom } = this.framing();
    this.shown = { x, y, zoom };
    this.state.camera.frame(x, y, zoom);
  }

  update(realDt) {
    super.update(realDt);
    if (this.finished) this.leave();
  }

  get bars() {
    return 0;
  }
};
