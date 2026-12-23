import { SCORE } from '../../../data/worldEnd/score.js';
import { Mixer } from './Mixer.js';
import { Recordings } from './Recordings.js';
import { ScorePlayer } from './ScorePlayer.js';

export class Score {
  constructor(versions = {}) {
    this.versions = versions;
  }

  static get canRecord() {
    return 'OfflineAudioContext' in globalThis;
  }

  static async record(scores, breathe) {
    const echo = Mixer.echo(SCORE);
    const clips = await Recordings.load(SCORE.sampleRate);
    const versions = {};
    for (const [version, parts] of Object.entries(scores)) {
      versions[version] = {};
      for (const [part, score] of Object.entries(parts)) versions[version][part] = await new Mixer(SCORE, { clips, echo }, score.seconds).perform(score, breathe);
    }
    return new Score(versions);
  }

  player(version, audio) {
    return new ScorePlayer(this.versions[version] ?? {}, audio);
  }
}
