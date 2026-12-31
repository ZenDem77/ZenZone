import { FRAME_RATE } from '../data/frameRate.js';

const { modes, simulation, idle, refresh: REFRESH, auto: AUTO, locked, early } = FRAME_RATE;

export class FrameRate {
  static mode = 'auto';

  static advised = AUTO.first;

  static refresh = REFRESH.first;

  static gaps = [];

  static last = -Infinity;

  static due = -Infinity;

  static ticks = 1;

  static trial = {};

  static get settings() {
    return { frameRate: FrameRate.mode, frameRateAdvice: FrameRate.advised };
  }

  static get target() {
    if (FrameRate.mode === 'auto') return FrameRate.advised === AUTO.rates.at(-1) ? FrameRate.even(FrameRate.advised) : FrameRate.advised;
    return FrameRate.mode === 'unlimited' ? Infinity : Number(FrameRate.mode);
  }

  static even(most) {
    return FrameRate.refresh / Math.max(1, Math.ceil(FrameRate.refresh / most - locked));
  }

  static get reachable() {
    return Math.min(FrameRate.target, FrameRate.refresh);
  }

  static get blends() {
    return FrameRate.reachable > FRAME_RATE.blend.above;
  }

  static get goal() {
    return Math.min(FrameRate.target, simulation);
  }

  static apply({ frameRate = 'auto', frameRateAdvice = AUTO.first } = {}) {
    FrameRate.reset();
    FrameRate.advised = frameRateAdvice;
    FrameRate.choose(frameRate);
  }

  static reset() {
    Object.assign(FrameRate, { mode: 'auto', advised: AUTO.first, refresh: REFRESH.first, gaps: [], last: -Infinity, due: -Infinity, ticks: 1 });
    FrameRate.trial = { raised: false, retried: false, steady: 0 };
    FrameRate.rest();
  }

  static choose(mode) {
    FrameRate.mode = modes.includes(mode) ? mode : 'auto';
    FrameRate.trial = { raised: false, retried: false, steady: 0 };
    FrameRate.due = -Infinity;
    FrameRate.rest();
  }

  static eased(share) {
    return 1 - (1 - share) ** FrameRate.ticks;
  }

  static see(gap) {
    if (!(gap > 0) || gap > REFRESH.longest) return;
    FrameRate.gaps.push(gap);
    if (FrameRate.gaps.length < REFRESH.samples) return;
    const sorted = FrameRate.gaps.sort((a, b) => a - b);
    const base = sorted[Math.floor(sorted.length * REFRESH.steady)];
    const alike = sorted.filter((value) => Math.abs(value - base) <= base * REFRESH.spread);
    FrameRate.refresh = alike.length / alike.reduce((sum, value) => sum + value, 0);
    FrameRate.gaps = [];
  }

  static ready(now, focused = true) {
    const target = focused ? FrameRate.target : Math.min(idle, FrameRate.target);
    const { refresh, last } = FrameRate;
    const ratio = refresh / target;
    if (ratio < 1 - locked) return true;
    const whole = Math.round(ratio);
    if (Math.abs(ratio - whole) <= whole * locked) return now - last >= (whole - 0.5) / refresh;
    return now >= FrameRate.due - early;
  }

  static drew(now, focused = true) {
    const interval = 1 / (focused ? FrameRate.target : Math.min(idle, FrameRate.target));
    const gap = now - FrameRate.last;
    FrameRate.ticks = Number.isFinite(gap) ? Math.max(0, gap * simulation) : 1;
    FrameRate.last = now;
    FrameRate.due = FrameRate.due + interval > now ? FrameRate.due + interval : now + interval;
    return gap;
  }

  static rest() {
    Object.assign(FrameRate.trial, { settling: AUTO.settle, time: 0, frames: 0, tardy: 0, work: 0 });
  }

  static judge(gap, work, { phone = false, effects = 0, spent = true } = {}) {
    if (FrameRate.mode !== 'auto') return false;
    const { trial } = FrameRate;
    if (!Number.isFinite(gap) || gap > REFRESH.longest * 2) {
      FrameRate.rest();
      return false;
    }
    if (trial.settling > 0) {
      trial.settling -= gap;
      return false;
    }
    trial.time += gap;
    trial.frames++;
    trial.work += work;
    if (gap > AUTO.late / FrameRate.reachable) trial.tardy++;
    if (trial.time < AUTO.window) return false;
    const seen = { rate: trial.frames / trial.time, late: trial.tardy / trial.frames, work: trial.work / trial.frames, time: trial.time };
    Object.assign(trial, { time: 0, frames: 0, tardy: 0, work: 0 });
    return FrameRate.decide(seen, { phone, effects, spent });
  }

  static decide(seen, device) {
    const [least, middle, most] = AUTO.rates;
    if (FrameRate.advised === most) return FrameRate.keepsUp(seen) ? false : FrameRate.advise(middle);
    if (FrameRate.advised === least) return FrameRate.triesAgain(seen) && FrameRate.advise(middle);
    if (seen.rate < AUTO.save.rate) return device.spent && FrameRate.advise(least);
    return FrameRate.hasRoom(seen, device) && FrameRate.advise(most);
  }

  static keepsUp({ rate, late }) {
    return rate >= FrameRate.reachable * AUTO.drop.rate && late <= AUTO.drop.late;
  }

  static triesAgain({ late, time }) {
    const { trial } = FrameRate;
    trial.steady = late <= AUTO.retry.late ? trial.steady + time : 0;
    if (trial.retried || trial.steady < AUTO.retry.after) return false;
    trial.retried = true;
    return true;
  }

  static hasRoom({ late, work, time }, { phone, effects }) {
    const { trial } = FrameRate;
    const { refresh, after, late: allowed, work: share } = AUTO.raise;
    const calm = !phone && effects === 0 && FrameRate.refresh >= refresh && late <= allowed && work <= share / AUTO.rates.at(-1);
    trial.steady = calm ? trial.steady + time : 0;
    if (trial.raised || trial.steady < after) return false;
    trial.raised = true;
    return true;
  }

  static advise(rate) {
    FrameRate.advised = rate;
    FrameRate.trial.steady = 0;
    FrameRate.due = -Infinity;
    FrameRate.rest();
    return true;
  }
}
