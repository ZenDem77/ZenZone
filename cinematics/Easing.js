export class Easing {
  static clamp01(value) {
    return Math.min(1, Math.max(0, value));
  }

  static in(t) {
    return t ** 3;
  }

  static out(t) {
    return 1 - (1 - t) ** 3;
  }

  static inOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  }

  static outBack(t, overshoot) {
    return 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
  }
}
