import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { SceneMode } from '../../../systems/SceneMode.js';
import { LoadingScreen } from '../../../ui/LoadingScreen.js';
import { ShieldOutline } from '../../../ui/ShieldOutline.js';
import { SceneTrouble } from '../../SceneTrouble.js';
import { ScoreShelf } from '../ScoreShelf.js';
import { BattleGround } from './BattleGround.js';
import { InkFrames } from './InkFrames.js';
import { UltimateSolid } from './UltimateSolid.js';

const { speed } = SOLID_ULTIMATE;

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
    this.changes = SceneMode.changes;
    this.scores = new ScoreShelf();
  }

  followChoice() {
    if (this.changes !== SceneMode.changes) this.trouble = null;
    this.changes = SceneMode.changes;
    if (SceneMode.flat && (this.picture || this.queue.length > 0)) this.free();
  }

  get isWanted() {
    return !SceneMode.flat && !this.trouble;
  }

  stagesOf({ player }) {
    return [player?.ultimate?.settings, player?.ultimate?.last?.settings, player?.pathSkill?.settings.scene?.stage, player?.pathSkill?.settings.slipScene].filter((settings) => settings?.solid);
  }

  lookOf(state) {
    return this.stagesOf(state).length ? [state.player.classDef.id, ...state.player.path].join('-') : null;
  }

  static firstLevel(levels, scale) {
    return levels.find(({ size }) => size <= Math.max(1.25, scale + 0.25)) ?? levels.at(-1);
  }

  isReady(state) {
    return !SceneMode.flat && this.picture !== null && this.waiting === 0 && !this.picture.lost && this.look === this.lookOf(state);
  }

  get sharpness() {
    return this.picture ? Math.max(1, Math.min(this.scale, this.picture.level.size)) : 1;
  }

  steps(state) {
    this.followChoice();
    const look = this.lookOf(state);
    if (!this.isWanted || !look || this.isReady(state)) return [];
    const work = this.work(state, this.stagesOf(state));
    return work.map((step, index) => () => {
      if (index === 0) this.restart(look, state.game.screenScale, work.length);
      return this.attempt(step);
    });
  }

  work(state, stages) {
    const [settings] = stages;
    const { picture: Picture = UltimateSolid, script } = settings.solid;
    return [
      () => {
        stages.flatMap(({ solid }) => solid.scores ?? [solid.score]).forEach((score) => this.scores.prepare(score));
        this.picture = new Picture(UltimateSet.firstLevel(Picture.levels, this.scale), settings);
      },
      ...Object.keys(Picture.sources(script.kind)).map((name) => () => this.picture.compile(name)),
      () => this.picture.build(),
      () => this.picture.sow(),
      () => this.picture.dress(state.player),
      () => (this.picture.settle() ? null : LoadingScreen.WAIT),
      ...stages.flatMap((stage) => this.tryOut(state, stage)),
      () => this.warmHud(state),
    ];
  }

  restart(look, scale, waiting) {
    const { queue } = this;
    this.free();
    Object.assign(this, { look, scale, waiting, queue });
  }

  tend(state) {
    if (state.cinematic) return;
    this.followChoice();
    if (!this.isWanted) return;
    const look = this.lookOf(state);
    if (!look) return;
    if (this.isReady(state)) return;
    if (this.queue.length === 0 || this.queueLook !== look) {
      this.queueLook = look;
      this.queue = this.steps(state);
    }
    if (this.queue.length && this.queue[0]() !== LoadingScreen.WAIT) this.queue.shift();
  }

  tryOut(state, stage) {
    const { times, inks } = stage.solid.script.rehearsal ?? speed;
    return [
      () => this.rehearse(state, stage),
      ...times.map((time) => () => this.keepUp(state.game, (framing) => this.picture.render(time, framing))),
      ...inks.map((index) => () => this.keepUp(state.game, (framing) => this.picture.renderInk(this.inkFrames, index, 0, framing))),
    ];
  }

  rehearse(state, stage) {
    const { player } = state;
    const spot = { x: player.x, y: player.y };
    const trial = stage.solid.trial?.(state, stage) ?? { settings: stage, origin: spot, center: spot, angle: 0, targets: [] };
    this.picture.open(state, trial, stage.solid);
    this.inkFrames = stage.art ? new InkFrames(new stage.art.type(trial)) : null;
  }

  begin(state, ultimate, solid = ultimate.settings.solid) {
    if (!solid || !this.isReady(state)) return null;
    try {
      this.picture.dress(state.player);
      this.picture.open(state, ultimate, solid);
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
    SceneMode.report(error);
  }

  keepUp(game, render) {
    const { picture } = this;
    for (let index = 0; index < speed.tries; index++) if (game.timeOf(() => this.draw(render)) <= picture.level.limit) return null;
    const { levels } = picture.constructor;
    const next = levels[levels.indexOf(picture.level) + 1];
    if (!next) throw new SceneTrouble('slow', 'This device draws the 3D ultimate too slowly');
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
    if (!ultimate) {
      draw();
      return;
    }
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
