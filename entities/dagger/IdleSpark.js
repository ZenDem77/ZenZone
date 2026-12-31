import { DAGGER_BODY } from '../../data/dagger/figure.js';
import { SeededRandom } from '../../render/SeededRandom.js';

export class IdleSpark {
  constructor({ every, pair }) {
    const { seed, spread } = DAGGER_BODY.idle;
    this.every = every;
    this.pair = pair;
    this.spread = spread;
    this.random = new SeededRandom(seed);
    this.left = every * this.random.range(0.5, 1);
    this.second = false;
  }

  strikes(dt, quiet) {
    const { again, wait } = DAGGER_BODY.idle;
    this.left -= dt;
    if (!quiet) {
      this.second = false;
      this.left = Math.max(this.left, wait);
      return false;
    }
    if (this.left > 0) return false;
    this.second = !this.second && this.random.next() < this.pair;
    this.left = this.second ? again : this.every * this.random.range(1 - this.spread, 1 + this.spread) - (this.pair > 0 ? again : 0);
    return true;
  }

  place() {
    const { span } = DAGGER_BODY.idle;
    const from = this.random.range(0, 1 - span);
    return { from, to: from + span, seed: this.random.int(1, 1e6) };
  }
}
