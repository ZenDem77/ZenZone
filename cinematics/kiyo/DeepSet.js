import { DEEP } from '../../data/kiyo/deep.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';
import { SceneTrouble } from '../SceneTrouble.js';
import { DeepPicture } from './DeepPicture.js';
import { NightShore } from './NightShore.js';

const { levels, speed } = DEEP;

export class DeepSet {
  constructor() {
    this.picture = null;
    this.work = null;
    this.scale = 1;
    this.taken = [];
  }

  get ready() {
    return this.picture !== null && this.work?.length === 0 && !this.picture.lost && !SceneMode.flat;
  }

  get sharpness() {
    return this.ready ? Math.max(1, Math.min(this.scale, this.picture.level.size)) : 1;
  }

  steps(game) {
    this.scale = game.screenScale;
    const first = levels.find(({ size }) => size <= Math.max(1, this.scale + 0.25)) ?? levels.at(-1);
    return [
      () => { this.picture = new DeepPicture(first); },
      ...DeepPicture.programNames.map((name) => () => this.picture.compile(name)),
      () => (NightShore.prepare() ? null : LoadingScreen.WAIT),
      () => this.picture.build(),
      () => (this.picture.settle() ? null : LoadingScreen.WAIT),
      () => this.probeAt(speed.beats[0]),
      ...speed.beats.map((beat) => () => this.keepUp(game, beat)),
    ];
  }

  tend(game) {
    if (SceneMode.status !== 'solid') {
      if (this.picture) this.free();
      return;
    }
    this.work ??= this.steps(game);
    if (this.work.length > 0) this.attempt(() => (this.work[0]() === LoadingScreen.WAIT ? null : this.work.shift()));
  }

  attempt(step) {
    try {
      return step();
    } catch (error) {
      this.free();
      this.work = [];
      if (error.reason !== 'slow') SceneMode.report(error);
      return null;
    }
  }

  keepUp(game, beat) {
    const { picture } = this;
    this.taken.push(game.timeOf(() => this.probeAt(beat)));
    const best = Math.min(...this.taken);
    if (best > picture.level.limit && this.taken.length < speed.tries) return LoadingScreen.WAIT;
    this.taken = [];
    if (best <= picture.level.limit) return null;
    const next = levels[levels.indexOf(picture.level) + 1];
    if (!next) throw new SceneTrouble('slow', 'This device draws the deep water too slowly');
    picture.tune(next);
    return LoadingScreen.WAIT;
  }

  probeAt(beat) {
    this.probe ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    this.probe.drawImage(this.picture.render(beat), 0, 0, 1, 1);
    this.probe.getImageData(0, 0, 1, 1);
  }

  draw(beat) {
    if (!this.ready) return null;
    return this.attempt(() => this.picture.render(beat));
  }

  free() {
    this.picture?.free();
    this.picture = null;
    this.work = null;
    this.taken = [];
  }
}
