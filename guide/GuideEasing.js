export class GuideEasing {
  static clamp(value) {
    return Math.min(1, Math.max(0, value));
  }

  static out(t) {
    return 1 - (1 - GuideEasing.clamp(t)) ** 3;
  }

  static outBack(t, overshoot) {
    const shifted = GuideEasing.clamp(t) - 1;
    return 1 + (overshoot + 1) * shifted ** 3 + overshoot * shifted ** 2;
  }

  static lerp(from, to, t) {
    return from + (to - from) * t;
  }
}
