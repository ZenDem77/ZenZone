import { TOUCH } from '../data/touch.js';
import { TouchMode } from './TouchMode.js';

export class TouchTargets {
  static list = [];

  static pages = [];

  static cleared = false;

  static clear() {
    TouchTargets.list = [];
    TouchTargets.pages = [];
    TouchTargets.cleared = true;
  }

  static within(place, draw) {
    const { list, pages, cleared } = TouchTargets;
    Object.assign(TouchTargets, { list: [], pages: [], cleared: false });
    draw();
    const inside = TouchTargets.list.map(place).filter(Boolean);
    const alone = TouchTargets.cleared;
    TouchTargets.list = alone ? inside : [...list, ...inside];
    TouchTargets.pages = alone ? TouchTargets.pages : [...pages, ...TouchTargets.pages];
    TouchTargets.cleared = cleared || alone;
  }

  static pageAt(point) {
    return TouchTargets.pages.findLast((page) => page.holds(point)) ?? null;
  }

  static add({ x, y, width, height }, extra = {}) {
    if (TouchMode.on) TouchTargets.list.push({ x, y, width, height, ...extra });
  }

  static circle(x, y, radius, extra = {}) {
    TouchTargets.add({ x: x - radius, y: y - radius, width: radius * 2, height: radius * 2 }, extra);
  }

  static clamp({ x, y, width, height }, point) {
    const inset = (size) => Math.min(TOUCH.snap.inset, size / 2);
    const keep = (value, from, size) => Math.min(from + size - inset(size), Math.max(from + inset(size), value));
    return { x: keep(point.x, x, width), y: keep(point.y, y, height) };
  }

  static holding({ x, y, width, height }, point) {
    return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
  }

  static middle({ x, y, width, height }) {
    return { x: x + width / 2, y: y + height / 2 };
  }

  static at(point, slop = TOUCH.snap.reach) {
    const { list } = TouchTargets;
    const inside = list.findLast((target) => TouchTargets.holding(target, point));
    if (inside) return { target: inside, point: { ...point } };
    const near = list
      .map((target) => ({ target, point: TouchTargets.clamp(target, point) }))
      .map((entry) => ({ ...entry, gap: Math.hypot(entry.point.x - point.x, entry.point.y - point.y) }))
      .filter(({ gap }) => gap <= slop)
      .sort((one, other) => one.gap - other.gap)[0];
    return near ?? { target: null, point: { ...point } };
  }
}
