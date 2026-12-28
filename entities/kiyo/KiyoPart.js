import { KIYO_BODY } from '../../data/kiyo/body.js';

const { parts, gone } = KIYO_BODY;

export class KiyoPart {
  constructor(cue, shape, { flows = false } = {}) {
    Object.assign(this, { cue, shape, flows, raise: 0, wanted: true, whole: shape(), stations: [] });
  }

  get alive() {
    return this.wanted || this.raise > 0;
  }

  update(dt) {
    this.raise = Math.max(0, Math.min(1, this.raise + (this.wanted ? dt / parts.rise : -dt / parts.sink)));
    if (this.wanted || this.flows) this.whole = this.shape();
    const { raise, whole } = this;
    this.stations = whole.map((station, index) => {
      const share = index / Math.max(1, whole.length - 1);
      const up = Math.max(0, Math.min(1, raise * (1 + parts.stagger) - share * parts.stagger));
      return { ...station, z: gone + (station.z - gone) * up * up * (3 - 2 * up) };
    });
  }
}
