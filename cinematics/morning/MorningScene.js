import { MORNING } from '../../data/morning/script.js';
import { FRIENDS } from '../../data/song.js';
import { Song } from '../../systems/Song.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { EndingScene } from '../ending/EndingScene.js';
import { Track } from '../worldEnd/Track.js';
import { MorningPlay } from './MorningPlay.js';

export class MorningScene extends EndingScene {
  constructor(stage) {
    super(stage, MORNING);
    const { wind, windStop, gate, steps, door, notice } = MORNING.sound;
    this.cues = [
      ...wind.map((at) => [at, () => stage.startSound('endingWind')]),
      [gate, () => stage.sound('endingGate')],
      ...MorningPlay.steps().map(({ time }) => [time, () => stage.sound('morningStep')]),
      ...steps.map((at) => [at, () => stage.startSound('endingSnow')]),
      [door, () => stage.sound('morningDoor')],
      [windStop, () => stage.stopSound('endingWind')],
      [notice, () => stage.sound('snowChirp')],
      [MORNING.sound.song, () => stage.sound('morningSun')],
      [MORNING.snow.laughAt, () => stage.sound('snowLaugh')],
    ].sort(([a], [b]) => a - b);
  }

  get score() {
    const { unanswered: [from, to], song } = MORNING.sound;
    if (this.time >= song) return Song.score('dawn', [...FRIENDS, 'zen']);
    return this.time >= from && this.time < to ? Song.score('unanswered') : null;
  }

  get beds() {
    return MorningScene.bedsAt(this.time);
  }

  static bedsAt(time) {
    return Object.fromEntries(Object.entries(MORNING.beds).map(([name, keys]) => [name, { level: Track.at(keys, time) }]).filter(([, { level }]) => level > 0));
  }

  dispose() {
    ['endingWind', 'endingSnow'].forEach((name) => this.stage.stopSound(name));
  }

  draw(ctx) {
    const { inAt, inTime, outAt, outTime, color } = MORNING.fade;
    this.stage.view.render(ctx, Math.min(this.time, MORNING.duration - 0.001));
    CinematicOverlay.renderFill(ctx, color, Math.max(1 - this.span(inAt, inTime), this.span(outAt, outTime)));
  }
}
