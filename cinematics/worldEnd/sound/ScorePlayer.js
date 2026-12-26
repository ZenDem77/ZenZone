import { SCORE } from '../../../data/worldEnd/score.js';

export class ScorePlayer {
  constructor(parts, audio) {
    this.parts = parts;
    this.audio = audio;
    this.playing = null;
  }

  accompany(part, time) {
    if (this.position(part) === null) this.play(part, time, { alone: false });
  }

  play(part, time, { alone = true } = {}) {
    this.stop();
    const { audio } = this;
    const buffer = this.parts[part];
    if (!buffer || !audio.canPlay || time < 0 || time >= buffer.duration) return;
    if (alone) audio.duck(0, SCORE.duck.down);
    const { context, master } = audio;
    const source = context.createBufferSource();
    const fader = context.createGain();
    source.buffer = buffer;
    fader.gain.setValueAtTime(0, context.currentTime);
    fader.gain.linearRampToValueAtTime(SCORE.output, context.currentTime + (time > 0.05 ? SCORE.fade : 0.002));
    source.connect(fader).connect(master);
    source.start(0, time);
    this.playing = { source, fader, part, startedAt: context.currentTime - time };
  }

  position(part) {
    if (!this.playing || this.playing.part !== part || !this.audio.canPlay) return null;
    const time = this.audio.context.currentTime - this.playing.startedAt;
    return time < this.parts[part].duration ? time : null;
  }

  drift(part, time, realDt) {
    const heard = this.position(part);
    if (heard === null) return 0;
    const { ease, jump } = SCORE.drift;
    const gap = heard - time;
    return Math.abs(gap) > jump ? gap : gap * Math.min(1, realDt * ease);
  }

  stop() {
    if (!this.playing) return;
    const { source, fader } = this.playing;
    const now = this.audio.context.currentTime;
    fader.gain.cancelScheduledValues(now);
    fader.gain.setValueAtTime(fader.gain.value, now);
    fader.gain.linearRampToValueAtTime(0, now + SCORE.fade);
    source.stop(now + SCORE.fade + 0.01);
    this.playing = null;
  }

  release(up = SCORE.duck.up) {
    this.audio.duck(1, up);
  }

  halt(up) {
    this.stop();
    this.release(up);
  }
}
