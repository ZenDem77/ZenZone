import { FLICKER_SCENE } from '../../data/katana/flicker.js';
import { KatanaArt } from '../../effects/katana/KatanaArt.js';
import { EffectsSystem } from '../../systems/EffectsSystem.js';
import { Camera } from '../../world/Camera.js';
import { CutIn } from '../casts/CutIn.js';
import { FlickerScene } from './FlickerScene.js';
import { FlickerView } from './FlickerView.js';
import { InkWorld } from './InkWorld.js';
import { NightCast } from './NightCast.js';

export class FlickerRehearsal {
  constructor({ player, game }) {
    const { width, height, distance } = FLICKER_SCENE.rehearsal;
    const length = FLICKER_SCENE.full;
    this.skill = player.pathSkill;
    this.game = game;
    this.beats = FlickerScene.beats(length);
    const { x, y } = player;
    this.path = { from: { x, y }, to: { x: x + distance, y }, along: { x: 1, y: 0 }, angle: 0, distance, targets: [] };
    this.parts = { player, path: this.path, beats: this.beats, length, size: { width, height }, grassy: true };
    this.camera = new Camera(width, height);
    this.camera.frame(x, y, 1);
    this.ctx = InkWorld.sheet(width, height).getContext('2d');
  }

  static trial(state, settings) {
    const { path, beats, parts } = new FlickerRehearsal(state);
    const { strokes, lane, copies } = new InkWorld(parts);
    return { settings, origin: path.from, center: path.to, angle: path.angle, targets: [], path, beats, strokes, lane, copies };
  }

  inWorld(draw) {
    this.ctx.save();
    this.camera.apply(this.ctx);
    draw(this.ctx);
    this.ctx.restore();
  }

  get world() {
    return { camera: this.camera, enemies: [], clock: 0 };
  }

  steps() {
    const { ctx, beats, parts, skill } = this;
    const night = new NightCast(parts);
    const ink = new InkWorld(parts);
    const times = FLICKER_SCENE.rehearsal.shares.map((share) => beats.cut * share);
    const over = (time) => () => {
      this.inWorld((world) => night.renderUnder(world, time, this.camera.visibleBounds()));
      this.inWorld((world) => night.renderOver(world, time, 0));
      night.renderBleed(ctx, time);
    };
    return [
      ...times.map(over),
      () => new CutIn(skill).render(ctx, 0.2, 1, 0),
      () => ink.ready(),
      () => ink.render(ctx, beats.last + 0.03, this.world),
      () => ink.renderDrain(ctx, beats.drain, 0.5, this.world),
      () => this.inWorld((world) => night.renderCuts(world, ink.marks, beats.silence, beats.last)),
      () => FlickerView.rehearse(ink, beats.last + 0.03, this.game.ultimates.sharpness),
      () => this.open(ink.marks),
      () => ctx.getImageData(0, 0, 1, 1),
    ];
  }

  open(marks) {
    const effects = new EffectsSystem();
    KatanaArt.flickerOpen(this.path, marks, { effects });
    for (let step = 0; step < 3; step++) {
      effects.update(0.05);
      this.inWorld((world) => {
        effects.renderUnder(world);
        effects.renderWorld(world);
        effects.renderOver(world);
      });
    }
  }
}
