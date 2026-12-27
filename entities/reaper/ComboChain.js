import { CONFIG } from '../../data/config.js';

const LENGTH = { wound: 2, butchery: 3 };
const CLICKS = 3;

export class ComboChain {
  constructor({ restart, grace, tired }) {
    this.settings = { restart, grace, tired };
    this.reset();
  }

  reset() {
    this.clear();
    this.until = -Infinity;
    this.paybackUntil = -Infinity;
    this.encoreUntil = -Infinity;
    this.tiredUntil = -Infinity;
    this.earned = false;
  }

  clear() {
    Object.assign(this, { clicks: 0, cuts: 0, route: null, spent: false, swung: false, repeats: false, gift: false, title: null, steps: [] });
  }

  get open() {
    return this.clicks > 0 || this.cuts > 0;
  }

  get unfinished() {
    return this.spent && this.cuts > 0;
  }

  get step() {
    return this.route ? `${this.route}${this.cuts}` : this.clicks > 0 ? `click${this.clicks}` : null;
  }

  click(clock) {
    const { unfinished } = this;
    const wasted = this.clicks === CLICKS;
    if (wasted || this.cuts > 0) this.clear();
    if (wasted || this.isTired(clock)) this.tiredUntil = clock + this.settings.tired.lasts;
    this.clicks++;
    this.steps.push('click');
    this.swung = true;
    this.encoreUntil = -Infinity;
    this.until = clock + this.settings.restart;
    return { index: this.clicks - 1, dropped: unfinished, tired: this.isTired(clock) };
  }

  isTired(clock) {
    return clock <= this.tiredUntil + CONFIG.loop.timeEpsilon;
  }

  cut(clock) {
    this.until = clock + this.settings.restart;
    if (this.cuts === 0) {
      this.route = this.routeAt(clock);
      this.repeats = this.route === 'butchery' && this.clicks < CLICKS;
      this.paybackUntil = -Infinity;
      this.encoreUntil = -Infinity;
      this.title = this.route;
      if (this.repeats) this.title = 'encore';
      else if (this.route === 'wound' && this.clicks < CLICKS - 1) this.title = 'payback';
      if (!this.route) return { id: this.opener(), last: false };
    }
    const skips = this.gift && this.clicks >= CLICKS - 1 ? 2 : 1;
    this.gift = false;
    const from = this.cuts;
    this.cuts = Math.min(LENGTH[this.route], from + skips);
    const carries = this.cuts - from > 1 ? `${this.route}${from + 1}` : null;
    this.steps.push('cut');
    const id = `${this.route}${this.cuts}`;
    return { id, carries, route: this.route, last: this.cuts === LENGTH[this.route], earns: !this.repeats, title: this.title };
  }

  opener() {
    const id = this.clicks === 1 && this.swung ? 'carve' : 'pounce';
    this.steps = id === 'carve' ? [...this.steps, 'cut'] : [];
    this.clicks = 1;
    this.swung = false;
    return id;
  }

  routeAt(clock) {
    if (this.clicks === CLICKS) return 'butchery';
    if (this.clicks === CLICKS - 1) return 'wound';
    if (clock <= this.encoreUntil + CONFIG.loop.timeEpsilon) return 'butchery';
    return clock <= this.paybackUntil + CONFIG.loop.timeEpsilon ? 'wound' : null;
  }

  finishRoute() {
    const { route } = this;
    this.clear();
    if (route === 'wound') this.clicks = 1;
  }

  finished(earns) {
    this.spent = false;
    this.tiredUntil = -Infinity;
    this.earned ||= earns;
  }

  end() {
    this.clear();
  }

  hold(clock) {
    if (this.open) this.until = Math.max(this.until, clock + this.settings.grace);
  }

  counter() {
    const stepsLeft = !this.route || this.cuts < LENGTH[this.route] - 1;
    if (!this.open || this.gift || !stepsLeft) return false;
    this.gift = true;
    this.steps.push('counter');
    return true;
  }

  slip(count, clock) {
    const window = clock + this.settings.grace;
    let left = count;
    if (this.gift) {
      this.gift = false;
      left--;
    }
    for (; left > 0 && this.open; left--) {
      if (this.cuts === 0) this.clicks--;
      else if (--this.cuts === 0) {
        if (left === 1 && this.title === 'payback') this.paybackUntil = window;
        if (left === 1 && this.repeats) this.encoreUntil = window;
        Object.assign(this, { route: null, title: null, repeats: false });
      }
    }
    if (this.open) this.steps.splice(Math.max(0, this.steps.length - count));
    else this.clear();
    return this.open;
  }

  save() {
    const { settings, ...state } = this;
    return { ...state, steps: [...this.steps] };
  }

  restore(state) {
    Object.assign(this, state);
  }

  stretch(clock, until) {
    for (const key of ['paybackUntil', 'encoreUntil']) if (this[key] >= clock) this[key] = Math.max(this[key], until + this.settings.grace);
  }

  pay(clock) {
    this.paybackUntil = clock + this.settings.grace;
  }

  encore(clock, window) {
    this.end();
    if (this.earned) this.encoreUntil = clock + window;
    this.earned = false;
  }

  expired(clock) {
    return this.open && clock > this.until + CONFIG.loop.timeEpsilon;
  }
}
