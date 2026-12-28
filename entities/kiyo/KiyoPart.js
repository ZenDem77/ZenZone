import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KiyoShore } from './KiyoShore.js';

const { parts, gone, shore } = KIYO_BODY;

export class KiyoPart {
  constructor(cue, shape, { lake, flows = false }) {
    Object.assign(this, { cue, shape, lake, flows, raise: 0, wanted: true, time: 0, stations: [] });
    this.lands = shore.kinds.includes(cue.kind);
    const land = this.lands && cue.mark ? KiyoShore.land(lake, cue.mark) : 0;
    this.pace = { rise: parts.rise + ((cue.at - cue.from) * shore.out - parts.rise) * land || parts.rise, sink: parts.sink + (shore.back - parts.sink) * land };
  }

  get alive() {
    return this.wanted || this.raise > 0;
  }

  take(cue) {
    cue.since = this.cue.since ?? this.cue.from;
    this.cue = cue;
  }

  update(dt, time) {
    const { pace, lake } = this;
    this.raise = Math.max(0, Math.min(1, this.raise + (this.wanted ? dt / pace.rise : -dt / pace.sink)));
    if (this.wanted || this.flows) this.time = time;
    const whole = this.shape(this.cue, this.time, this.raise);
    this.stations = whole.map((station, index) => {
      const share = index / Math.max(1, whole.length - 1);
      const up = KiyoShore.ease(this.raise * (1 + parts.stagger) - share * parts.stagger);
      const lift = up + (1 - up) * (station.held ?? 0);
      const risen = { ...station, z: gone + (station.z - gone) * lift };
      return this.lands ? KiyoShore.ground(risen, lake, lift) : risen;
    });
  }
}
