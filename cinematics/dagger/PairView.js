import { CONFIG } from '../../data/config.js';
import { ScoreShelf } from '../ultimates/ScoreShelf.js';
import { SolidNumbers } from '../ultimates/solid/SolidNumbers.js';
import { Track } from '../worldEnd/Track.js';

export class PairView {
  constructor(scene, picture) {
    const { solid } = scene.ultimate.settings;
    const { ultimates, audio } = scene.state.game;
    Object.assign(this, { scene, picture, script: solid.script, score: solid.score ?? null, clock: 0 });
    this.numbers = new SolidNumbers(scene.state, picture, () => ({ time: this.clock, shown: scene.shown }));
    this.sound = this.score ? ultimates.scores.player(this.score, audio) : null;
    this.released = false;
  }

  static open(scene) {
    const { state, ultimate } = scene;
    const picture = state.game.ultimates.begin(state, ultimate);
    return picture ? new PairView(scene, picture) : null;
  }

  get opacity() {
    const { fadeIn, fadeOut } = this.script.view;
    return Track.smooth(this.clock, ...fadeIn) * (fadeOut ? 1 - Track.smooth(this.clock, ...fadeOut) : 1);
  }

  get covers() {
    return this.opacity >= 1;
  }

  advance(realDt) {
    this.clock += realDt;
    this.follow(realDt);
    return Track.at(this.script.flat, this.clock);
  }

  follow(realDt) {
    const { sound } = this;
    if (!sound) return;
    const drift = sound.drift(ScoreShelf.part, this.clock, realDt);
    if (sound.playing && drift >= -realDt) this.clock += drift;
    else sound.play(ScoreShelf.part, this.clock);
    const { at, up } = this.score.release;
    if (this.released || this.clock < at) return;
    this.released = true;
    sound.release(up);
  }

  silence() {
    this.sound?.halt(this.score.release.broken);
    this.sound = null;
  }

  render(ctx) {
    const { opacity } = this;
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(this.picture.render(this.clock, this.scene.shown), 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
  }

  renderNumbers(ctx) {
    if (this.scene.landed) this.numbers.render(ctx, this.opacity);
  }
}
