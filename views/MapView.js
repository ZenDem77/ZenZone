import { MapRenderer } from '../render/MapRenderer.js';

export class MapView {
  constructor(map) {
    this.map = map;
    this.renderer = null;
  }

  get visuals() {
    this.renderer ??= new MapRenderer(this.map);
    return this.renderer;
  }

  reset() {
    this.renderer = null;
  }

  update(dt) {
    this.visuals.update(dt);
  }

  render(ctx, camera, actors = []) {
    this.visuals.render(ctx, camera, actors);
  }
}
