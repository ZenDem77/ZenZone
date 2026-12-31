import { FRAME_RATE } from '../data/frameRate.js';

const { jump } = FRAME_RATE.blend;

export class Glide {
  constructor() {
    this.before = new WeakMap();
    this.round = 0;
    this.pose = [];
    this.owner = null;
  }

  static bodies(state) {
    return [state.player, ...state.enemies, ...state.projectiles, ...(state.player?.beasts?.list ?? []), state.companion].filter((body) => body && !body.swims);
  }

  static shown = new Map();

  static rigid(ctx, body, draw) {
    const spot = Glide.shown.get(body);
    if (!spot) {
      draw();
      return;
    }
    ctx.save();
    ctx.translate(spot.shown.x - spot.x, spot.shown.y - spot.y);
    Object.assign(body, { x: spot.x, y: spot.y });
    try {
      draw();
    } finally {
      Object.assign(body, spot.shown);
      ctx.restore();
    }
  }

  forget() {
    this.owner = null;
  }

  remember(state) {
    this.owner = state;
    this.round++;
    this.pose = state.camera.pose;
    for (const body of Glide.bodies(state)) {
      const spot = this.before.get(body);
      if (spot) Object.assign(spot, { x: body.x, y: body.y, round: this.round });
      else this.before.set(body, { x: body.x, y: body.y, round: this.round });
    }
  }

  show(state, share, draw) {
    if (this.owner !== state || share >= 1) {
      draw();
      return;
    }
    const { camera } = state;
    const { pose } = camera;
    for (const body of Glide.bodies(state)) this.shift(body, share);
    if (!Glide.leaps(this.pose, pose)) camera.pose = pose.map((value, index) => this.pose[index] + (value - this.pose[index]) * share);
    try {
      draw();
    } finally {
      camera.pose = pose;
      Glide.shown.forEach(({ x, y }, body) => Object.assign(body, { x, y }));
      Glide.shown.clear();
    }
  }

  static leaps([fromX, fromY], [x, y]) {
    return Math.hypot(x - fromX, y - fromY) > jump;
  }

  shift(body, share) {
    const spot = this.before.get(body);
    if (spot?.round !== this.round) return;
    const { x, y } = body;
    if ((x === spot.x && y === spot.y) || Math.hypot(x - spot.x, y - spot.y) > jump) return;
    const shown = { x: spot.x + (x - spot.x) * share, y: spot.y + (y - spot.y) * share };
    Object.assign(body, shown);
    Glide.shown.set(body, { x, y, shown });
  }
}
