import { ZEN_ULTIMATE } from '../../data/zenUltimate.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';
import { FlatSet } from './FlatSet.js';
import { RoomPicture } from './RoomPicture.js';
import { StitchedFloor } from './StitchedFloor.js';
import { WorldGrounds } from './WorldGrounds.js';
import { SolidSet } from './solid/SolidSet.js';

export class Backstage {
  constructor() {
    this.worlds = new WorldGrounds();
    this.set = null;
    this.queue = [];
    this.trouble = null;
    this.warning = null;
    this.mending = false;
    this.changes = SceneMode.changes;
  }

  followChoice() {
    if (this.changes !== SceneMode.changes) this.trouble = null;
    this.changes = SceneMode.changes;
  }

  get wanted() {
    return SceneMode.flat || this.trouble ? 'flat' : 'solid';
  }

  get ready() {
    return this.set !== null && this.queue.length === 0 && this.set.score !== null && !this.set.broken;
  }

  get promised() {
    return this.set !== null && (this.queue.length === 0 || this.mending);
  }

  hurry() {
    this.set.goSilent();
  }

  prepare(state) {
    this.set?.drop();
    this.set = this.wanted === 'flat' ? new FlatSet(this.worlds) : new SolidSet(this.worlds);
    this.queue = this.set.steps(state);
  }

  fallBack(state, trouble) {
    this.trouble = trouble;
    SceneMode.report(trouble);
    this.prepare(state);
  }

  steps(state) {
    this.followChoice();
    if (this.set?.broken) this.fallBack(state, new Error('The 3D picture was lost'));
    if (this.set?.version !== this.wanted) this.prepare(state);
    if (this.queue.length === 0) return [];
    return [...this.queue.map(() => () => this.work(state)), () => this.finish(state)];
  }

  work(state) {
    if (this.queue.length === 0) return null;
    try {
      if (this.set.broken) throw new Error('The 3D picture was lost');
      if (this.queue[0]() === LoadingScreen.WAIT) return LoadingScreen.WAIT;
      this.queue.shift();
    } catch (error) {
      if (this.set.version === 'flat') throw error;
      this.fallBack(state, error);
    }
    return null;
  }

  finish(state) {
    this.work(state);
    return this.queue.length > 0 ? LoadingScreen.WAIT : null;
  }

  tend(state) {
    if (this.set?.broken && !state.boss.ultimate.used) {
      this.fallBack(state, new Error('The 3D picture was lost'));
      this.mending = true;
      state.cancelWorldEnd();
    }
    if (!this.mending) return;
    this.work(state);
    this.mending = this.queue.length > 0;
  }

  warn(state, time) {
    this.warning ??= this.set.score.player(this.set.version, state.game.audio);
    this.warning.accompany('warning', time);
  }

  hushWarning() {
    this.warning?.stop();
    this.warning = null;
  }

  open(state, ultimate) {
    this.hurry();
    this.hushWarning();
    return this.set.open(state, ultimate);
  }

  floor(state) {
    const floor = new StitchedFloor(ZEN_ULTIMATE.spots.player, this.worlds, () => RoomPicture.take(state), this.set.version);
    floor.age = Infinity;
    return floor;
  }
}
