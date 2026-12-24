import { SOLID_MORNING } from '../../data/morning/solid.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';
import { SceneTrouble } from '../SceneTrouble.js';
import { EndingStage } from '../ending/EndingStage.js';
import { MorningCast } from './MorningCast.js';
import { MorningSolid } from './solid/MorningSolid.js';

const { levels, speed } = SOLID_MORNING;

export class MorningSet {
  constructor() {
    this.picture = null;
    this.trouble = null;
    this.look = null;
    this.waiting = 0;
    this.scale = 1;
    this.changes = SceneMode.changes;
  }

  followChoice() {
    if (this.changes !== SceneMode.changes) this.trouble = null;
    this.changes = SceneMode.changes;
    if (SceneMode.flat) this.free();
  }

  get isWanted() {
    return !SceneMode.flat && !this.trouble;
  }

  get ready() {
    return this.picture !== null && this.waiting === 0 && !this.picture.lost;
  }

  get sharpness() {
    return this.ready ? Math.max(1, Math.min(this.scale, this.picture.level.size)) : 1;
  }

  static firstLevel(scale) {
    return levels.find(({ size }) => size <= Math.max(1.5, scale + 0.25)) ?? levels.at(-1);
  }

  steps(game, run) {
    const look = [run.classId, ...run.player.path].join('-');
    this.followChoice();
    if (!this.isWanted) return [];
    if (this.ready && this.look === look) return [() => this.greet(run)];
    this.free();
    this.look = look;
    this.scale = game.screenScale;
    const work = [
      () => { this.picture = new MorningSolid(MorningSet.firstLevel(this.scale)); },
      ...MorningSolid.programNames.map((name) => () => this.picture.compile(name)),
      ...MorningSolid.buildSteps.map((name) => () => this.picture.construct(name)),
      () => this.picture.dress(run.player),
      () => (this.picture.settle() ? null : LoadingScreen.WAIT),
      () => this.greet(run),
      ...speed.times.map((time) => () => this.keepUp(game, time)),
    ];
    this.waiting = work.length;
    return work.map((step) => () => this.attempt(step));
  }

  greet(run) {
    if (!this.picture) return;
    const quiet = () => {};
    const stage = new EndingStage({ classId: run.classId, path: run.player.path, run, sound: quiet, startSound: quiet, stopSound: quiet });
    this.picture.join(new MorningCast(stage, run));
  }

  attempt(step) {
    if (this.trouble) return null;
    try {
      if (step() === LoadingScreen.WAIT) return LoadingScreen.WAIT;
      this.waiting--;
    } catch (error) {
      this.free();
      this.trouble = error;
      SceneMode.report(error);
    }
    return null;
  }

  keepUp(game, time) {
    const { picture } = this;
    const best = Math.min(...Array.from({ length: speed.tries }, () => game.timeOf(() => this.draw(time))));
    if (best <= picture.level.limit) return null;
    const next = levels[levels.indexOf(picture.level) + 1];
    if (!next) throw new SceneTrouble('slow', 'This device draws the 3D morning too slowly');
    picture.tune(next);
    return LoadingScreen.WAIT;
  }

  draw(time) {
    this.probe ??= MorningCast.canvas(1).getContext('2d', { willReadFrequently: true });
    this.probe.drawImage(this.picture.render(time), 0, 0, 1, 1);
    this.probe.getImageData(0, 0, 1, 1);
  }

  free() {
    this.picture?.free();
    this.picture = null;
    this.look = null;
    this.waiting = 0;
  }
}
