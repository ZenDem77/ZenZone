import { AREAS } from '../../data/areas.js';
import { FLAT } from '../../data/worldEnd/flat.js';
import { FLAT_SCORE } from '../../data/worldEnd/flatScore.js';
import { ZEN_ULTIMATE } from '../../data/zenUltimate.js';
import { BreakingWorld } from './BreakingWorld.js';
import { OnlyOneWorld } from './OnlyOneWorld.js';
import { Rehearsal } from './Rehearsal.js';
import { RoomPicture } from './RoomPicture.js';
import { Space } from './Space.js';
import { StarGiant } from './StarGiant.js';
import { StitchedFloor } from './StitchedFloor.js';
import { WorldDisc } from './WorldDisc.js';
import { WorldMaps } from './WorldMaps.js';
import { Score } from './sound/Score.js';

export class Backstage {
  constructor() {
    this.worlds = {};
    this.flat = {};
    this.score = null;
    this.todo = [
      () => this.record(),
      ...Object.keys(FLAT.worlds).flatMap((name) => this.worldSteps(name)),
      () => { this.flat.space = new Space(FLAT.seeds.space); },
      () => { this.flat.giant = new StarGiant(); },
    ];
  }

  get ready() {
    return this.todo.length === 0 && this.score !== null;
  }

  static breathe() {
    return new Promise((done) => setTimeout(done, 0));
  }

  record() {
    const recording = Score.canRecord ? Score.record({ flat: FLAT_SCORE }, Backstage.breathe) : Promise.resolve(new Score());
    recording.catch(() => new Score()).then((score) => { this.score = score; });
  }

  worldSteps(name) {
    const settings = FLAT.worlds[name];
    const band = FLAT.disc / FLAT.bands;
    const making = {};
    return [
      () => { making.map = WorldMaps.layOut(AREAS[settings.area]); },
      () => { this.worlds[`${name}Ground`] = WorldMaps.paintGround(making.map, settings.ground); },
      () => { making.picture = WorldMaps.paintArea(making.map); },
      () => { making.disc = new WorldDisc(making.picture, { ...settings, size: FLAT.disc, seed: FLAT.seeds[name] }); },
      ...Array.from({ length: FLAT.bands }, (_, index) => () => making.disc.paint(index * band, (index + 1) * band)),
      () => { this.flat[name] = new BreakingWorld(name, making.disc.finish()); },
    ];
  }

  work() {
    this.todo.shift()?.();
  }

  steps(state) {
    if (this.todo.length === 0) return [];
    const rehearsal = new Rehearsal(state.game, () => new OnlyOneWorld(state, { ...this, score: new Score() }, null), FLAT.rehearsal);
    return [...this.todo.map(() => () => this.work()), ...rehearsal.steps()];
  }

  open(state, ultimate) {
    return new OnlyOneWorld(state, this, ultimate);
  }

  floor(state) {
    const floor = new StitchedFloor(ZEN_ULTIMATE.spots.player, this.worlds, RoomPicture.take(state), 'flat');
    floor.age = Infinity;
    return floor;
  }
}
