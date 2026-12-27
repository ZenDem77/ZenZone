import { CONFIG } from '../../data/config.js';
import { Comfort } from '../../systems/Comfort.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { RuinDust } from '../../effects/RuinDust.js';
import { RuinScar } from '../../effects/RuinScar.js';
import { PictureShelf } from '../../render/PictureShelf.js';
import { Track } from '../worldEnd/Track.js';
import { Beats } from './Beats.js';
import { CloseUp } from './CloseUp.js';
import { ImpactFrames } from './ImpactFrames.js';
import { InkReel } from './InkReel.js';
import { ScoreShelf } from './ScoreShelf.js';
import { InkFrames } from './solid/InkFrames.js';
import { UltimateView } from './solid/UltimateView.js';

export class UltimateCinematic {
  constructor(state, ultimate) {
    this.state = state;
    this.ultimate = ultimate;
    this.time = 0;
    this.finished = false;
    this.art = new ultimate.settings.art.type(ultimate);
    this.closeUp = new CloseUp(state.player, this.art);
    this.landed = false;
    const { camera } = state;
    this.from = { x: camera.viewX + camera.viewWidth / 2, y: camera.viewY + camera.viewHeight / 2 };
    const picture = state.game.ultimates.begin(state, ultimate);
    this.view = picture ? new UltimateView(this, picture) : null;
    this.sound = picture ? state.game.ultimates.scores.player(ultimate.settings.solid.score, state.game.audio) : null;
    this.follow(picture?.play);
    this.shelf = new PictureShelf();
    this.frame = { index: null, sharpness: picture ? state.game.ultimates.sharpness : 1 };
    this.events = this.timeline();
    this.applyCamera();
  }

  get settings() {
    return CONFIG.ultimate;
  }

  follow(play) {
    const { closeUp, ink, strikes, land, end } = play?.beats ?? Beats.common();
    this.closeUpAt = closeUp;
    this.impactAt = ink;
    this.slashesAt = strikes;
    this.landAt = land;
    this.duration = end;
    this.strikeAt = play?.tempo.snap ?? land;
    this.reel = play?.reel ?? new InkReel(this.settings.impact.frames);
  }

  createFrame() {
    const { sharpness } = this.frame;
    const { width, height } = CONFIG.canvas;
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(width * sharpness), height: Math.round(height * sharpness) });
    canvas.getContext('2d').scale(sharpness, sharpness);
    this.frame.index = null;
    return canvas;
  }

  get isSolid() {
    if (this.view?.picture.lost) this.fallBack(new Error('The graphics card dropped the 3D ultimate'));
    return this.view !== null;
  }

  get covers() {
    if (this.isSolid) return this.view.covers;
    return this.time >= this.closeUpAt && this.time < this.slashesAt;
  }

  get slashShare() {
    return this.landAt > this.slashesAt ? Easing.clamp01((this.time - this.slashesAt) / (this.landAt - this.slashesAt)) : Number(this.time >= this.landAt);
  }

  fallBack(error) {
    console.warn(error);
    this.silence();
    this.state.game.ultimates.fail(error);
    this.state.game.sharpen(1);
    const { flat } = this.view.picture.play.script;
    this.view = null;
    this.frame.index = null;
    if (flat) this.goFlat(flat);
    else this.events = this.events.filter(({ slow }) => !slow);
  }

  goFlat(times) {
    this.time = Track.at(times, this.time);
    this.follow(null);
    this.events = this.timeline().filter(({ at, lands }) => (lands ? !this.landed : at > this.time));
  }

  attempt(draw) {
    if (!this.isSolid) return false;
    try {
      draw(this.view);
      return true;
    } catch (error) {
      this.fallBack(error);
      return false;
    }
  }

  timeline() {
    if (this.view) return this.solidTimeline();
    const { state, ultimate } = this;
    const { impact } = this.settings;
    const { sound, art } = ultimate.settings;
    return [
      ...(art.cues ?? this.commonCues()).map((cue) => this.heard(cue)),
      ...ImpactFrames.starts().flatMap((start, index) => (
        impact.frames[index].hit ? [{ at: this.impactAt + start, action: () => state.sound('ultimateInk', { pitch: impact.pitchFrom + index * impact.pitchStep }) }] : []
      )),
      { at: this.landAt, lands: true, action: () => { state.sound(sound); this.land(); } },
    ].sort((a, b) => a.at - b.at);
  }

  commonCues() {
    const { slashSounds, sounds } = this.settings;
    const slash = (share) => ({ at: this.slashesAt + (this.landAt - this.slashesAt) * share, name: sounds.slash });
    return [{ at: 0, name: sounds.freeze }, { at: this.closeUpAt, name: sounds.closeUp }, ...slashSounds.map(slash)];
  }

  heard({ at, name, pitch = 1, side = null }) {
    return { at, action: () => this.state.sound(name, { pitch, side }) };
  }

  solidTimeline() {
    const { state, ultimate } = this;
    const { sound, solid: { script, score } } = ultimate.settings;
    const wear = (take) => this.attempt(({ picture }) => this.mark?.wear(picture.print(take)));
    const { tempo, view: { calmAt } } = this.view.picture.play;
    const strike = () => {
      if (!this.sound) state.sound(`${sound}Solid`);
      this.land();
    };
    return [
      ...(calmAt === undefined ? [] : [{ at: calmAt, action: () => state.enemies.forEach((enemy) => enemy.calm()) }]),
      ...(this.sound ? [{ at: score.release.at, action: () => this.sound?.release(score.release.up) }] : script.cues.map(({ slow, ...cue }) => ({ ...this.heard({ at: tempo.at(slow), ...cue }), slow: slow !== undefined }))),
      { at: this.strikeAt, lands: true, action: strike },
      ...(script.prints ?? []).map(({ at, ...take }) => ({ at, action: () => wear(take) })),
    ].sort((a, b) => a.at - b.at);
  }

  silence() {
    this.sound?.halt(this.ultimate.settings.solid.score.release.broken);
    this.sound = null;
  }

  leave() {
    if (!this.finished) this.silence();
  }

  followSound(realDt) {
    const { sound } = this;
    if (!sound) return;
    const drift = sound.drift(ScoreShelf.part, this.time, realDt);
    if (!sound.playing || drift < -realDt) this.startSound();
    else this.time += drift;
  }

  startSound() {
    const { at, up } = this.ultimate.settings.solid.score.release;
    this.sound.play(ScoreShelf.part, this.time);
    if (this.time >= at) this.sound.release(up);
  }

  hearFalls() {
    this.view?.picture.play.landings(this.time).forEach(({ name, ...shape }) => this.state.sound(name, shape));
  }

  land() {
    const { state, ultimate } = this;
    const { shake, kick } = this.settings;
    this.landed = true;
    ultimate.progress(1, state);
    ultimate.land(state.game.clock, state);
    state.camera.shake(shake);
    state.camera.zoomPunch(kick);
    if (this.isSolid) this.scar();
  }

  scar() {
    const { state: { deathEffects, map }, ultimate: { origin, settings } } = this;
    const { ruin } = this.view.picture.play;
    const { scar, haze } = settings.solid.script;
    this.mark = new RuinScar(ruin, origin, scar, map);
    deathEffects.addScar(this.mark);
    if (haze) deathEffects.addScar(new RuinDust(ruin, origin, haze));
  }

  update(realDt) {
    this.time = this.isSolid ? this.view.picture.play.tempo.advance(this.time, realDt) : this.time + realDt;
    this.followSound(realDt);
    this.hearFalls();
    if (this.time >= this.slashesAt && this.time < this.landAt) this.ultimate.progress(Easing.inOut(this.slashShare), this.state);
    while (this.events.length > 0 && this.time >= this.events[0].at) this.events.shift().action();
    this.applyCamera();
    if (this.isSolid) this.state.game.sharpen(this.covers ? this.state.game.ultimates.sharpness : 1);
    if (this.time >= this.duration) this.finish();
  }

  finish() {
    this.finished = true;
    this.state.enemies.filter((enemy) => this.hidesEnemy(enemy)).forEach((enemy) => { enemy.fellApart = true; });
  }

  hidesEnemy(enemy) {
    return this.view !== null && this.view.picture.play.fell(enemy);
  }

  framing() {
    const { player } = this.state;
    const { zoom, timing } = this.settings;
    const { restZoom } = this.state.camera;
    if (this.time < this.slashesAt) {
      const amount = Easing.out(Easing.clamp01(this.time / timing.freeze));
      return { x: this.from.x + (player.x - this.from.x) * amount, y: this.from.y + (player.y - this.from.y) * amount, zoom: restZoom + (zoom.freeze - restZoom) * amount };
    }
    const back = Easing.inOut(Easing.clamp01((this.time - this.landAt) / (this.duration - this.landAt)));
    const { x, y } = this.art.focus;
    return { x: x + (this.from.x - x) * back, y: y + (this.from.y - y) * back, zoom: zoom.slashes + (restZoom - zoom.slashes) * back };
  }

  applyCamera() {
    const { camera, map } = this.state;
    const { x, y, zoom } = this.framing();
    const margin = CONFIG.mapVisuals.cameraEdgeMargin;
    const clamp = (value, view, size) => {
      const half = view / (2 * zoom);
      return size + margin * 2 <= half * 2 ? size / 2 : Math.min(Math.max(value, half - margin), size + margin - half);
    };
    this.shown = { x: clamp(x, camera.viewWidth, map.width), y: clamp(y, camera.viewHeight, map.height), zoom };
    camera.frame(this.shown.x, this.shown.y, zoom);
  }

  hudAlpha() {
    const from = this.isSolid ? this.view.hudAt : this.strikeAt;
    return Easing.clamp01((this.time - from) / (this.duration - from));
  }

  dimAmount() {
    const { freeze, release } = this.settings.timing;
    return Easing.clamp01(this.time / freeze) * (1 - Easing.in(Easing.clamp01((this.time - this.landAt) / release)));
  }

  playerLift() {
    return this.time < this.landAt && !this.isSolid ? this.art.playerLift(this.slashShare) : 0;
  }

  hidesPlayer() {
    return this.art.hidesPlayer && this.time >= this.slashesAt && this.time < this.landAt && !this.isSolid;
  }

  renderUnder(ctx) {
    if (this.isSolid) return;
    const { dim } = this.settings;
    const view = this.state.camera.visibleBounds();
    ctx.save();
    ctx.globalAlpha = dim * this.dimAmount();
    ctx.fillStyle = this.art.colors.dark;
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
    ctx.restore();
    if (this.time >= this.slashesAt && this.time < this.landAt) this.art.renderGround(ctx, this.slashShare);
  }

  renderOver(ctx) {
    if (this.isSolid || this.time < this.slashesAt) return;
    if (this.time < this.landAt) this.art.renderStrikes(ctx, this.slashShare);
    else this.art.renderFinish(ctx, this.time - this.landAt);
  }

  renderCover(ctx) {
    const inking = this.time >= this.impactAt && this.time < this.slashesAt;
    if (!inking && this.attempt((view) => view.render(ctx))) {
      this.view.renderBars(ctx);
      return;
    }
    if (this.time < this.closeUpAt || this.time >= this.slashesAt) {
      this.state.render(ctx);
      return;
    }
    if (this.time < this.impactAt) this.closeUp.render(ctx, this.time - this.closeUpAt, Easing.clamp01((this.time - this.closeUpAt) / this.settings.timing.closeUp));
    else this.renderImpact(ctx);
  }

  renderImpact(ctx) {
    const { index, style, held } = this.reel.at(this.time - this.impactAt);
    const { frame } = this;
    const canvas = this.shelf.take('frame', () => this.createFrame());
    const step = this.isSolid ? InkFrames.key(index, held) : index;
    if (frame.index !== step) {
      frame.index = step;
      const target = canvas.getContext('2d');
      if (!this.attempt((view) => view.renderInk(target, index, held))) {
        if (this.time >= this.slashesAt) {
          this.state.render(ctx);
          return;
        }
        ImpactFrames.render(target, index, this.art, (inked, zoom) => this.closeUp.renderFigure(inked, zoom));
      }
    }
    if (this.isSolid) InkFrames.render(ctx, canvas, style, held);
    else ctx.drawImage(canvas, 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  }

  renderScreen(ctx) {
    if (this.attempt((view) => view.render(ctx))) {
      this.view.renderBars(ctx);
      return;
    }
    const { flash, bars } = this.settings;
    const age = this.time - this.landAt;
    if (age >= 0) {
      this.art.renderScreen(ctx, age);
      CinematicOverlay.renderFill(ctx, this.art.colors.core, Comfort.flash(flash.opacity) * Easing.clamp01(1 - age / flash.duration));
    }
    CinematicOverlay.renderBars(ctx, bars, this.dimAmount());
  }
}
