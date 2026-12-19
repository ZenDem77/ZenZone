import { CONFIG } from '../../../data/config.js';
import { InputCodec } from '../../../net/InputCodec.js';

export class InputQueue {
  constructor() {
    this.queue = [];
    this.last = null;
    this.lastSeq = -1;
  }

  push(frames) {
    (Array.isArray(frames) ? frames : [frames]).forEach((wire) => {
      if (!InputCodec.isValid(wire) || wire.s <= this.lastSeq) return;
      if (this.queue.some((queued) => queued.s === wire.s)) return;
      this.queue.push(wire);
    });
    this.queue.sort((a, b) => a.s - b.s);
    while (this.queue.length > CONFIG.net.snapshot.maxInputBuffer) {
      const dropped = this.queue.shift();
      const next = this.queue[0];
      next.p = [...new Set([...(dropped.p ?? []), ...(next.p ?? [])])];
    }
  }

  next(clock) {
    const wire = this.queue.shift();
    if (wire) {
      this.last = wire;
      this.lastSeq = wire.s;
      return InputCodec.decode(wire, clock);
    }
    return this.last ? InputCodec.decode(InputCodec.held(this.last), clock) : InputCodec.decode({ s: 0 }, clock);
  }

  clear() {
    this.queue = [];
    this.last = null;
  }
}
