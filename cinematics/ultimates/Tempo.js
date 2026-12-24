import { Track } from '../worldEnd/Track.js';

export class Tempo {
  constructor({ rate, snap }, steps) {
    this.rate = rate;
    this.snap = snap;
    this.start = rate[0][0];
    this.end = rate.at(-1)[0];
    this.size = (this.end - this.start) / steps;
    this.clock = [0];
    for (let step = 0; step < steps; step++) this.clock.push(this.clock[step] + this.size / this.rateAt(this.start + (step + 0.5) * this.size));
  }

  get length() {
    return this.clock.at(-1);
  }

  get extra() {
    return this.length - (this.end - this.start);
  }

  rateAt(time) {
    return time <= this.start || time >= this.end ? 1 : Track.at(this.rate, time);
  }

  since(time) {
    if (time <= this.start) return time - this.start;
    if (time >= this.end) return this.length + time - this.end;
    const place = (time - this.start) / this.size;
    const step = Math.min(this.clock.length - 2, Math.floor(place));
    return this.clock[step] + (this.clock[step + 1] - this.clock[step]) * (place - step);
  }

  at(seconds) {
    if (seconds <= 0) return this.start + seconds;
    if (seconds >= this.length) return this.end + seconds - this.length;
    const step = this.clock.findLastIndex((passed) => passed <= seconds);
    return this.start + (step + (seconds - this.clock[step]) / (this.clock[step + 1] - this.clock[step])) * this.size;
  }

  advance(time, seconds) {
    return this.at(this.since(time) + seconds);
  }

  slowness(time) {
    return 1 - this.rateAt(time);
  }
}
