import { SMOOTH } from '../data/smooth.js';

export class Smoothness {
  static mode = 'auto';

  static advised = 0;

  static level = 0;

  static time = 0;

  static frames = 0;

  static settling = SMOOTH.settle;

  static steady = 0;

  static before = null;

  static settled = false;

  static retried = false;

  static get look() {
    return SMOOTH.levels[Smoothness.level];
  }

  static get settings() {
    return { graphics: Smoothness.mode, graphicsAdvice: Smoothness.advised };
  }

  static apply({ graphics = 'auto', graphicsAdvice = 0 } = {}) {
    Smoothness.reset();
    Smoothness.advised = graphicsAdvice;
    Smoothness.choose(graphics);
  }

  static choose(mode) {
    Smoothness.mode = mode;
    Smoothness.level = mode === 'auto' ? Smoothness.advised : SMOOTH.modes.indexOf(mode);
    Object.assign(Smoothness, { steady: 0, before: null, settled: false, retried: false });
    Smoothness.rest();
  }

  static reset() {
    Object.assign(Smoothness, { mode: 'auto', advised: 0, level: 0, steady: 0, before: null, settled: false, retried: false });
    Smoothness.rest();
  }

  static get spent() {
    return Smoothness.mode !== 'auto' || Smoothness.settled;
  }

  static again() {
    Object.assign(Smoothness, { settled: false, before: null, steady: 0 });
    Smoothness.rest();
  }

  static rest() {
    Object.assign(Smoothness, { time: 0, frames: 0, settling: SMOOTH.settle });
  }

  static watch(frameTime, goal = SMOOTH.goal) {
    if (Smoothness.mode !== 'auto') return;
    if (frameTime >= SMOOTH.longest) {
      Smoothness.rest();
      return;
    }
    if (Smoothness.settling > 0) {
      Smoothness.settling -= frameTime;
      return;
    }
    Smoothness.time += frameTime;
    Smoothness.frames++;
    if (Smoothness.time < SMOOTH.window) return;
    const rate = Smoothness.frames / Smoothness.time;
    const spent = Smoothness.time;
    Smoothness.time = 0;
    Smoothness.frames = 0;
    Smoothness.judge((rate * SMOOTH.goal) / goal, spent);
  }

  static judge(rate, spent) {
    if (Smoothness.settled) return;
    if (rate < SMOOTH.slowBelow) Smoothness.lower(rate);
    else Smoothness.recover(rate, spent);
  }

  static lower(rate) {
    Smoothness.steady = 0;
    Smoothness.before ??= rate;
    if (Smoothness.level < SMOOTH.levels.length - 1) {
      Smoothness.change(Smoothness.level + 1);
      return;
    }
    Smoothness.settled = true;
    if (rate < Smoothness.before * SMOOTH.gain) Smoothness.change(0);
  }

  static recover(rate, spent) {
    if (Smoothness.level === 0 || Smoothness.retried) return;
    Smoothness.steady = rate >= SMOOTH.retry.above ? Smoothness.steady + spent : 0;
    if (Smoothness.steady < SMOOTH.retry.after) return;
    Smoothness.retried = true;
    Smoothness.steady = 0;
    Smoothness.before = null;
    Smoothness.change(Smoothness.level - 1);
  }

  static change(level) {
    Smoothness.level = level;
    Smoothness.advised = level;
    Smoothness.rest();
  }
}
