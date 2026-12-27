import { CONFIG } from '../../data/config.js';
import { AGONY_BURST, AGONY_SCRIPT, AGONY_TIMES } from '../../data/reaper/agony.js';
import { BloodSpray } from '../../effects/reaper/BloodSpray.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { ScoreShelf } from '../ultimates/ScoreShelf.js';
import { AgonyFlat } from './AgonyFlat.js';
import { EyeLids } from './EyeLids.js';

const { heard: HEARD } = AGONY_SCRIPT;

export class AgonyScene {
  constructor(state, ultimate) {
    Object.assign(this, { state, ultimate, time: 0, finished: false, landed: false });
    const { ultimates, audio } = state.game;
    const { full } = ultimate;
    this.picture = ultimates.begin(state, ultimate);
    this.score = ultimate.settings.solid.scores[full ? 0 : 1];
    this.sound = this.picture ? ultimates.scores.player(this.score, audio) : null;
    this.flat = this.picture ? null : new AgonyFlat(this.flatTimes);
    this.events = this.timeline();
  }

  get flatTimes() {
    return AGONY_TIMES[this.ultimate.full ? 'flat' : 'flatQuick'];
  }

  get times() {
    return this.picture ? this.picture.times : this.flatTimes;
  }

  get duration() {
    return this.times.seconds;
  }

  timeline() {
    const { snap, red, flight, land } = this.times;
    const cue = (at, { name }) => ({ at, action: () => { if (!this.sound) this.state.sound(name); } });
    return [
      cue(snap, HEARD.open), cue(red, HEARD.red), cue(flight, HEARD.rush),
      { at: land, lands: true, action: () => this.land() },
      ...(this.sound ? [{ at: this.score.release.at, action: () => this.sound?.release(this.score.release.up) }] : []),
    ].sort((a, b) => a.at - b.at);
  }

  get isSolid() {
    if (this.picture?.lost) this.fallBack(new Error('The graphics card dropped the 3D ultimate'));
    return this.picture !== null;
  }

  fallBack(error) {
    console.warn(error);
    const share = this.time / this.duration;
    this.silence();
    this.picture = null;
    this.state.game.ultimates.fail(error);
    this.state.game.sharpen(1);
    this.time = share * this.flatTimes.seconds;
    this.flat = new AgonyFlat(this.flatTimes);
    this.events = this.timeline().filter(({ at, lands }) => (lands ? !this.landed : at > this.time));
  }

  land() {
    const { state, ultimate } = this;
    this.landed = true;
    ultimate.land(state.game.clock, state);
    if (!this.sound) state.sound(HEARD.land.name);
    BloodSpray.throw(state, { x: ultimate.player.x, y: ultimate.player.y, angle: 0, radius: ultimate.player.radius * 0.5 }, AGONY_BURST);
    state.camera.shake(CONFIG.ultimate.shake);
    state.camera.zoomPunch(CONFIG.ultimate.kick);
  }

  update(realDt) {
    this.time += realDt;
    this.followSound(realDt);
    while (this.events.length > 0 && this.time >= this.events[0].at) this.events.shift().action();
    if (this.isSolid) this.state.game.sharpen(this.covers ? this.state.game.ultimates.sharpness : 1);
    if (this.time >= this.duration) this.finished = true;
  }

  followSound(realDt) {
    const { sound } = this;
    if (!sound) return;
    const drift = sound.drift(ScoreShelf.part, this.time, realDt);
    if (sound.playing && drift >= -realDt) {
      this.time += drift;
      return;
    }
    const { at, up } = this.score.release;
    sound.play(ScoreShelf.part, this.time);
    if (this.time >= at) sound.release(up);
  }

  silence() {
    this.sound?.halt(this.score.release.broken);
    this.sound = null;
  }

  leave() {
    if (!this.finished) this.silence();
  }

  get covers() {
    return this.time >= this.times.dark && this.time < this.times.open;
  }

  get keepsInput() {
    return this.time >= this.times.open;
  }

  get lids() {
    const { dark, open } = this.times;
    if (this.time < dark) return 1 - Easing.in(Easing.clamp01(this.time / dark));
    return Easing.inOut(Easing.clamp01((this.time - open) / (this.duration - open)));
  }

  hudAlpha() {
    return this.covers ? 0 : this.lids;
  }

  playerLift() {
    return 0;
  }

  hidesPlayer() {
    return false;
  }

  renderUnder() {}

  renderOver() {}

  renderCover(ctx) {
    const { width, height } = CONFIG.canvas;
    const { shut } = this.times;
    if (this.time >= shut) {
      EyeLids.render(ctx, 0);
      return;
    }
    if (this.isSolid) {
      try {
        ctx.drawImage(this.picture.render(this.time), 0, 0, width, height);
      } catch (error) {
        this.fallBack(error);
      }
    }
    if (!this.picture) {
      this.flat.render(ctx, this.time);
      const { blink, shut: closed } = this.times;
      if (this.time > blink) EyeLids.render(ctx, 1 - Easing.in(Easing.clamp01((this.time - blink) / (closed - blink))));
    }
    CinematicOverlay.renderBars(ctx, CONFIG.ultimate.bars, 1);
  }

  renderScreen(ctx) {
    EyeLids.render(ctx, this.lids);
  }
}
