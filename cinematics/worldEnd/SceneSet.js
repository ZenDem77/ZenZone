import { AREAS } from '../../data/areas.js';
import { FLOOR } from '../../data/worldEnd/floor.js';
import { WorldMaps } from './WorldMaps.js';
import { Score } from './sound/Score.js';

export class SceneSet {
  constructor(version, worlds) {
    this.version = version;
    this.worlds = worlds;
    this.score = null;
    this.dropped = false;
  }

  get broken() {
    return false;
  }

  get assets() {
    return { worlds: this.worlds, score: this.score };
  }

  get silent() {
    return { ...this.assets, score: new Score() };
  }

  goSilent() {
    this.score ??= new Score();
  }

  drop() {
    this.dropped = true;
  }

  breathe() {
    return new Promise((done, stop) => setTimeout(() => (this.dropped ? stop(new Error('Not needed anymore')) : done()), 0));
  }

  record(parts) {
    const recording = Score.canRecord ? Score.record({ [this.version]: parts }, () => this.breathe()) : Promise.resolve(new Score());
    recording.catch(() => new Score()).then((score) => { this.score = score; });
  }

  paintSteps(name, area, making) {
    const spot = FLOOR.grounds[name];
    return [
      () => { making.map = WorldMaps.layOut(AREAS[area]); },
      ...(spot ? [() => { this.worlds[`${name}Ground`] ??= WorldMaps.paintGround(making.map, spot); }] : []),
      () => { making.picture = WorldMaps.paintArea(making.map); },
    ];
  }
}
