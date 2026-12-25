import { CONFIG } from '../../data/config.js';
import { Comfort } from '../../systems/Comfort.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { RuinScar } from '../../effects/RuinScar.js';
import { CloseUp } from './CloseUp.js';
import { ImpactFrames } from './ImpactFrames.js';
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
    const { freeze, closeUp, slashes, release } = this.settings.timing;
    this.closeUpAt = freeze;
    this.impactAt = freeze + closeUp;
    this.slashesAt = this.impactAt + ImpactFrames.duration;
    this.landAt = this.slashesAt + slashes;
    this.duration = this.landAt + release;
    const { camera } = state;
    this.from = { x: camera.viewX + camera.viewWidth / 2, y: camera.viewY + camera.viewHeight / 2 };
    const picture = state.game.ultimates.begin(state, ultimate);
    this.view = picture ? new UltimateView(this, picture) : null;
    this.strikeAt = picture ? picture.play.tempo.snap : this.landAt;
    this.frame = this.createFrame(picture ? state.game.ultimates.sharpness : 1);
    this.events = this.timeline();
    this.applyCamera();
  }

  get settings() {
    return CONFIG.ultimate;
  }

  createFrame(sharpness) {
    const { width, height } = CONFIG.canvas;
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(width * sharpness), height: Math.round(height * sharpness) });
    canvas.getContext('2d').scale(sharpness, sharpness);
    return { index: null, canvas };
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
    return Easing.clamp01((this.time - this.slashesAt) / (this.landAt - this.slashesAt));
  }

  fallBack(error) {
    console.warn(error);
    this.state.game.ultimates.fail(error);
    this.state.game.sharpen(1);
    this.view = null;
    this.frame.index = null;
    this.events = this.events.filter(({ slow }) => !slow);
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
      { at: this.landAt, action: () => { state.sound(sound); this.land(); } },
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
    const { sound, solid } = ultimate.settings;
    const { tempo } = this.view.picture.play;
    return [
      ...solid.script.cues.map(({ slow, ...cue }) => ({ ...this.heard({ at: tempo.at(slow), ...cue }), slow: slow !== undefined })),
      { at: this.strikeAt, action: () => { state.sound(`${sound}Solid`); this.land(); } },
    ].sort((a, b) => a.at - b.at);
  }

  land() {
    const { state, ultimate } = this;
    const { shake, kick } = this.settings;
    ultimate.progress(1, state);
    ultimate.land(state.game.clock, state);
    state.camera.shake(shake);
    state.camera.zoomPunch(kick);
    if (this.isSolid) state.deathEffects.addScar(new RuinScar(this.view.picture.play.ruin, ultimate.origin, ultimate.settings.solid.script.scar, state.map));
  }

  update(realDt) {
    this.time = this.isSolid ? this.view.picture.play.tempo.advance(this.time, realDt) : this.time + realDt;
    if (this.time >= this.slashesAt && this.time < this.landAt) this.ultimate.progress(Easing.inOut(this.slashShare), this.state);
    while (this.events.length > 0 && this.time >= this.events[0].at) this.events.shift().action();
    this.applyCamera();
    if (this.isSolid) this.state.game.sharpen(this.covers ? this.state.game.ultimates.sharpness : 1);
    if (this.time >= this.duration) this.finished = true;
  }

  framing() {
    const { player } = this.state;
    const { zoom, timing } = this.settings;
    if (this.time < this.slashesAt) {
      const amount = Easing.out(Easing.clamp01(this.time / timing.freeze));
      return { x: this.from.x + (player.x - this.from.x) * amount, y: this.from.y + (player.y - this.from.y) * amount, zoom: 1 + (zoom.freeze - 1) * amount };
    }
    const back = Easing.inOut(Easing.clamp01((this.time - this.landAt) / timing.release));
    const { x, y } = this.art.focus;
    return { x: x + (this.from.x - x) * back, y: y + (this.from.y - y) * back, zoom: zoom.slashes + (1 - zoom.slashes) * Easing.out(this.slashShare) };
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
    return Easing.clamp01((this.time - this.strikeAt) / (this.duration - this.strikeAt));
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
    const age = this.time - this.impactAt;
    const index = ImpactFrames.indexAt(age);
    const held = age - ImpactFrames.starts()[index];
    const { frame } = this;
    const step = this.isSolid ? InkFrames.key(index, held) : index;
    if (frame.index !== step) {
      frame.index = step;
      const target = frame.canvas.getContext('2d');
      if (!this.attempt((view) => view.renderInk(target, index, held))) ImpactFrames.render(target, index, this.art, (inked, zoom) => this.closeUp.renderFigure(inked, zoom));
    }
    if (this.isSolid) InkFrames.render(ctx, frame.canvas, index, held);
    else ctx.drawImage(frame.canvas, 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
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
