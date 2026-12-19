import { SimEvents } from '../systems/SimEvents.js';

export class PredictionWorld {
  constructor() {
    this.source = null;
    this.events = new SimEvents();
    this.player = null;
    this.enemies = [];
    this.projectiles = [];
    this.focusSpeed = 1;
  }

  use(world) {
    this.source = world;
  }

  get ready() {
    return this.source !== null;
  }

  get map() {
    return this.source.map;
  }

  get water() {
    return this.source.water;
  }

  step(player, dt, clock, frame, live) {
    this.player = player;
    this.projectiles = [];
    if (live) this.source.water.update(dt, [player], this.events);
    player.update(dt, clock, frame, this);
  }

  foesOf() {
    return [];
  }

  heavyCommit() {
    return this.source.heavyCommit?.() ?? 0;
  }

  isPlayer(entity) {
    return entity === this.player;
  }

  focusScale() {
    return this.focusSpeed;
  }

  timeScale() {
    return 1;
  }

  goldHitIn() {
    return Infinity;
  }

  perceivedGoldHit() {
    return Infinity;
  }

  defendRewindOf() {
    return 0;
  }

  startTimeSlow() {}

  applyWallSlam() {}
}
