import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KiyoShore } from './KiyoShore.js';
import { KiyoTrace } from './KiyoTrace.js';

const { legs, bend, sway, power } = KIYO_BODY.loop;

export class KiyoLoop {
  constructor({ lake, mark, inward, way, radius, grows, wound, least, both = false, flat = 1 }) {
    Object.assign(this, { mark, radius, outer: radius + Math.max(0, grows), flat });
    const side = inward + (way * Math.PI) / 2;
    const at = (share) => this.around(side + way * wound * share, radius + grows * share);
    const count = Math.ceil(wound / bend);
    const ring = Array.from({ length: count + 1 }, (_, index) => at(index / count));
    const first = this.leg(ring[0], KiyoShore.root(lake, ring[0], inward, least), way);
    const last = both ? this.leg(ring.at(-1), KiyoShore.root(lake, ring.at(-1), inward, least), way) : [];
    this.trace = new KiyoTrace([...first.reverse(), ...ring, ...last], 0);
    const { marks } = this.trace;
    this.entry = marks[first.length];
    this.leave = marks[first.length + count];
    this.length = marks.at(-1);
  }

  around(angle, reach) {
    const down = Math.sin(angle) * reach;
    return { x: this.mark.x + Math.cos(angle) * reach, y: this.mark.y + (down > 0 ? down * this.flat : down) };
  }

  leg(from, root, way) {
    const [dx, dy] = [root.x - from.x, root.y - from.y];
    const length = Math.hypot(dx, dy) || 1;
    return Array.from({ length: legs }, (_, index) => {
      const share = (index + 1) / legs;
      const aside = way * sway * Math.sin(share * Math.PI) * share;
      return { x: from.x + dx * share - (dy / length) * aside, y: from.y + dy * share + (dx / length) * aside };
    });
  }

  round(at) {
    return Math.max(0, Math.min(1, (at - this.entry) / (this.leave - this.entry)));
  }

  depth(at, high, drop) {
    if (at < this.entry) return high - drop * (1 - at / this.entry) ** power;
    if (at > this.leave) return high - drop * ((at - this.leave) / Math.max(1, this.length - this.leave)) ** power;
    return high;
  }

  stations(count, out) {
    const gap = this.length / (count - 1);
    const tip = this.length * out;
    return Array.from({ length: count }, (_, index) => {
      const left = (count - 1 - index) * gap;
      const at = Math.max(0, tip - left);
      return { ...this.trace.point(at), at, left, along: index * gap };
    });
  }
}
