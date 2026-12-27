import { TOUCH } from '../data/touch.js';
import { TouchTargets } from './TouchTargets.js';

export class MenuFingers {
  constructor(input) {
    this.input = input;
    this.zoom = null;
    this.pair = null;
  }

  static between([one, other]) {
    return { middle: { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 }, gap: Math.hypot(one.x - other.x, one.y - other.y) };
  }

  begin(touch, others) {
    Object.assign(touch, { role: 'menu', from: { ...touch.client }, steps: 0, axis: null, page: others.length === 0 ? TouchTargets.pageAt(touch.point) : null, reached: touch.point.y });
    if (others.length === 0) return;
    [touch, ...others].forEach((finger) => { finger.far = true; });
    this.pair = MenuFingers.between([touch, others[0]].map(({ client }) => client));
  }

  move(touch, fingers, mode) {
    if (fingers.length > 1) {
      this.pinch(fingers, mode);
      return;
    }
    if (!touch.far) return;
    if (this.zoom?.active) {
      this.zoom.pan(touch.client.x - touch.from.x, touch.client.y - touch.from.y);
      touch.from = { ...touch.client };
      return;
    }
    this.swipe(touch);
  }

  pinch(fingers, mode) {
    const now = MenuFingers.between(fingers.slice(0, 2).map(({ client }) => client));
    const before = this.pair ?? now;
    if (mode !== 'map') {
      this.pair = now;
      this.zoom?.pinch(before, now);
      return;
    }
    const ratio = now.gap / Math.max(1, before.gap);
    if (ratio < TOUCH.zoom.mapStep && ratio > 1 / TOUCH.zoom.mapStep) return;
    this.pair = now;
    Object.assign(this.input.mouse, MenuFingers.between(fingers.slice(0, 2).map(({ point }) => point)).middle);
    this.input.wheel += ratio > 1 ? -1 : 1;
  }

  swipe(touch) {
    const { across, down } = TOUCH.swipe;
    const [dx, dy] = [touch.point.x - touch.origin.x, touch.point.y - touch.origin.y];
    touch.axis ??= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (touch.axis === 'x') {
      if (touch.steps !== 0 || Math.abs(dx) < across) return;
      touch.steps = 1;
      this.input.notePress(dx < 0 ? 'ArrowRight' : 'ArrowLeft');
      return;
    }
    if (touch.page) {
      touch.page.pull(touch.reached - touch.point.y);
      touch.reached = touch.point.y;
      return;
    }
    const steps = Math.trunc(-dy / down);
    this.input.wheel += steps - touch.steps;
    touch.steps = steps;
  }

  aim(point) {
    return TouchTargets.at(point, TOUCH.snap.reach / (this.zoom?.scale ?? 1));
  }

  forget() {
    this.pair = null;
  }
}
