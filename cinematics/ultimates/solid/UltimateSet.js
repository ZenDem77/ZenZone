import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { LoadingScreen } from '../../../ui/LoadingScreen.js';
import { ShieldOutline } from '../../../ui/ShieldOutline.js';
import { BattleGround } from './BattleGround.js';
import { InkFrames } from './InkFrames.js';
import { UltimateSolid } from './UltimateSolid.js';

const { levels, speed } = SOLID_ULTIMATE;

export class UltimateSet {
  constructor() {
    this.picture = null;
    this.inkFrames = null;
    this.trouble = null;
    this.look = null;
    this.waiting = 0;
    this.scale = 1;
    this.queue = [];
    this.queueLook = null;
  }

  static lookOf({ player }) {
    return player?.ultimate?.settings.solid ? [player.classDef.id, ...player.path].join('-') : null;
  }

  static firstLevel(scale) {
    return levels.find(({ size }) => size <= Math.max(1.25, scale + 0.25)) ?? levels.at(-1);
  }

  isReady(state) {
    return this.picture !== null && this.waiting === 0 && !this.picture.lost && this.look === UltimateSet.lookOf(state);
  }

  get sharpness() {
    return this.picture ? Math.max(1, Math.min(this.scale, this.picture.level.size)) : 1;
  }

  steps(state) {
    const look = UltimateSet.lookOf(state);
    if (!look || this.trouble || this.isReady(state)) return [];
    const { settings } = state.player.ultimate;
    const work = [
      () => { this.picture = new UltimateSolid(UltimateSet.firstLevel(this.scale), settings); },
      ...Object.keys(UltimateSolid.sources(settings.solid.script.kind)).map((name) => () => this.picture.compile(name)),
      () => this.picture.build(),
      () => this.picture.sow(),
      () => this.picture.dress(state.player),
      () => (this.picture.settle() ? null : LoadingScreen.WAIT),
      () => this.rehearse(state),
      ...speed.times.map((time) => () => this.keepUp(state.game, (framing) => this.picture.render(time, framing))),
      ...speed.inks.map((index) => () => this.keepUp(state.game, (framing) => this.picture.renderInk(this.inkFrames, index, 0, framing))),
      () => this.warmHud(state),
    ];
    return work.map((step, index) => () => {
      if (index === 0) this.restart(look, state.game.screenScale, work.length);
      return this.attempt(step);
    });
  }

  restart(look, scale, waiting) {
    const { queue } = this;
    this.free();
    Object.assign(this, { look, scale, waiting, queue });
  }

  tend(state) {
    if (state.cinematic || this.trouble) return;
    const look = UltimateSet.lookOf(state);
    if (!look) return;
    if (this.isReady(state)) return;
    if (this.queue.length === 0 || this.queueLook !== look) {
      this.queueLook = look;
      this.queue = this.steps(state);
    }
    if (this.queue.length && this.queue[0]() !== LoadingScreen.WAIT) this.queue.shift();
  }

  rehearse(state) {
    const { player } = state;
    const spot = { x: player.x, y: player.y };
    const { settings } = player.ultimate;
    const trial = { settings, origin: spot, center: spot, angle: 0, targets: [] };
    this.picture.open(state, trial);
    this.inkFrames = new InkFrames(new settings.art.type(trial));
  }

  begin(state, ultimate) {
    if (!ultimate.settings.solid || !this.isReady(state)) return null;
    try {
      this.picture.dress(state.player);
      this.picture.open(state, ultimate);
      return this.picture;
    } catch (error) {
      this.fail(error);
      return null;
    }
  }

  attempt(step) {
    if (this.trouble) return null;
    try {
      if (step() === LoadingScreen.WAIT) return LoadingScreen.WAIT;
      this.waiting--;
    } catch (error) {
      this.fail(error);
    }
    return null;
  }

  fail(error) {
    this.free();
    this.trouble = error;
  }

  keepUp(game, render) {
    const { picture } = this;
    for (let index = 0; index < speed.tries; index++) if (game.timeOf(() => this.draw(render)) <= picture.level.limit) return null;
    const next = levels[levels.indexOf(picture.level) + 1];
    if (!next) throw new Error('This device draws the 3D ultimate too slowly');
    picture.tune(next);
    return LoadingScreen.WAIT;
  }

  draw(render) {
    this.settle(render({ ...this.picture.ground.origin, zoom: 1 }));
  }

  settle(canvas) {
    this.probe ??= BattleGround.canvas(1, 1).getContext('2d', { willReadFrequently: true });
    this.probe.drawImage(canvas, 0, 0, 1, 1);
    this.probe.getImageData(0, 0, 1, 1);
  }

  warmHud(state) {
    const { width, height } = CONFIG.canvas;
    const { sharpness } = this;
    const canvas = BattleGround.canvas(Math.round(width * sharpness), Math.round(height * sharpness));
    const ctx = canvas.getContext('2d');
    ctx.scale(sharpness, sharpness);
    ctx.globalAlpha = 0.5;
    this.withBuff(state, () => {
      const outline = new ShieldOutline(state.healthBar);
      outline.update(0, state.player.shieldTotal());
      state.renderHudLayer(ctx, state.game.clock);
      outline.render(ctx);
    });
    this.settle(canvas);
  }

  withBuff({ player: { ultimate }, game: { clock } }, draw) {
    const had = ultimate.status(clock) !== null;
    if (!had) ultimate.empower(clock);
    const lent = !had && ultimate.status(clock) !== null;
    try {
      draw();
    } finally {
      if (lent) ultimate.reset();
    }
  }

  free() {
    this.picture?.free();
    this.picture = null;
    this.inkFrames = null;
    this.look = null;
    this.waiting = 0;
    this.queue = [];
  }
}
