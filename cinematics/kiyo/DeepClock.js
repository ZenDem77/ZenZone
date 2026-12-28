import { DEEP, DEEP_BEATS } from '../../data/kiyo/deep.js';

const NAMES = ['shown', 'sink', 'under', 'duration'];

export class DeepClock {
  static between(value, from, to) {
    const marks = [0, ...NAMES.map((name) => from[name])];
    const goals = [0, ...NAMES.map((name) => to[name])];
    const index = Math.max(1, marks.findIndex((mark, at) => at > 0 && value <= mark));
    if (value >= from.duration) return to.duration;
    const share = (value - marks[index - 1]) / (marks[index] - marks[index - 1]);
    return goals[index - 1] + share * (goals[index] - goals[index - 1]);
  }

  static beat(time, times) {
    return DeepClock.between(time, times, DEEP_BEATS);
  }

  static time(beat, times) {
    return DeepClock.between(beat, DEEP_BEATS, times);
  }

  static steep(keys, index, axis) {
    if (index === 0 || index === keys.length - 1) return 0;
    const value = (at) => (axis === null ? keys[at][1] : keys[at][1][axis]);
    const before = (value(index) - value(index - 1)) / (keys[index][0] - keys[index - 1][0]);
    const after = (value(index + 1) - value(index)) / (keys[index + 1][0] - keys[index][0]);
    if (before * after <= 0) return 0;
    const middle = (value(index + 1) - value(index - 1)) / (keys[index + 1][0] - keys[index - 1][0]);
    return Math.sign(middle) * Math.min(Math.abs(middle), 3 * Math.min(Math.abs(before), Math.abs(after)));
  }

  static flow(keys, beat) {
    if (beat <= keys[0][0]) return keys[0][1];
    if (beat >= keys.at(-1)[0]) return keys.at(-1)[1];
    const index = keys.findIndex(([start]) => start > beat) - 1;
    const [from, a] = keys[index];
    const [to, b] = keys[index + 1];
    const long = to - from;
    const t = (beat - from) / long;
    const one = (start, end, axis) => {
      const leave = DeepClock.steep(keys, index, axis) * long;
      const arrive = DeepClock.steep(keys, index + 1, axis) * long;
      return (2 * t ** 3 - 3 * t * t + 1) * start + (t ** 3 - 2 * t * t + t) * leave + (3 * t * t - 2 * t ** 3) * end + (t ** 3 - t * t) * arrive;
    };
    return Array.isArray(a) ? a.map((value, axis) => one(value, b[axis], axis)) : one(a, b, null);
  }

  static tracks(tracks, beat) {
    return Object.fromEntries(Object.entries(tracks).map(([name, keys]) => [name, DeepClock.flow(keys, beat)]));
  }

  static pose(beat) {
    const pose = DeepClock.tracks(DEEP.tracks, beat);
    const { rate, wide, tall } = DEEP.alive;
    const [x, y, z] = pose.head;
    return { ...pose, head: [x + Math.sin(beat * rate) * wide, y + Math.sin(beat * rate * 1.6 + 1) * tall, z] };
  }
}
