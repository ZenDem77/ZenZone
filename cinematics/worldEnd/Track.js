export class Track {
  static ease(kind, t) {
    if (kind === 'in') return t ** 3;
    if (kind === 'soft') return t * t;
    if (kind === 'out') return 1 - (1 - t) ** 3;
    if (kind === 'rest') return 1 - (1 - t) ** 2;
    if (kind === 'hold') return 0;
    if (kind === 'line') return t;
    return t * t * (3 - 2 * t);
  }

  static at(keys, time) {
    if (time <= keys[0][0]) return keys[0][1];
    const last = keys.at(-1);
    if (time >= last[0]) return last[1];
    const index = keys.findIndex(([start]) => start > time);
    const [from, a, kind] = keys[index - 1];
    const [to, b] = keys[index];
    return Track.blend(a, b, Track.ease(kind, (time - from) / (to - from)));
  }

  static travel(keys, time, step = 0.1) {
    let sum = 0;
    for (let at = keys[0][0]; at < time; at += step) sum += Track.at(keys, at) * Math.min(step, time - at);
    return sum;
  }

  static brake(from, speed, to, share) {
    const late = share * share * (3 - 2 * share);
    return from + (to - from) * late + speed * share * (1 - share) ** 2;
  }

  static blend(a, b, share) {
    return Array.isArray(a) ? a.map((value, index) => value + (b[index] - value) * share) : a + (b - a) * share;
  }

  static ramp(time, start, end) {
    return Math.min(1, Math.max(0, (time - start) / (end - start)));
  }

  static smooth(time, start, end) {
    const t = Track.ramp(time, start, end);
    return t * t * (3 - 2 * t);
  }

  static pulse(time, start, peak, end) {
    return time < peak ? Track.smooth(time, start, peak) : 1 - Track.smooth(time, peak, end);
  }
}
