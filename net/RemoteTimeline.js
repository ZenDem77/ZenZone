import { CONFIG } from '../data/config.js';
import { SnapshotReader } from './SnapshotReader.js';
import { NetCodec } from './NetCodec.js';

export class RemoteTimeline {
  constructor() {
    this.reader = new SnapshotReader();
    this.latest = new SnapshotReader();
    this.queue = [];
    this.offset = null;
    this.samples = [];
    this.current = null;
    this.bases = new Map();
    this.renderTick = null;
    this.lastAdvance = null;
  }

  receive(snapshot, now) {
    this.latest.apply(snapshot, now);
    this.samples.push({ at: now, value: snapshot.tick - now * CONFIG.loop.updatesPerSecond });
    while (this.samples[0].at < now - CONFIG.net.snapshot.offsetWindow) this.samples.shift();
    this.offset = Math.max(...this.samples.map((sample) => sample.value));
    this.queue.push(snapshot);
  }

  targetTick(now) {
    if (this.offset === null) return null;
    const ticks = CONFIG.loop.updatesPerSecond;
    const target = now * ticks + this.offset - CONFIG.net.snapshot.interpolationDelay * ticks;
    if (this.renderTick === null || this.lastAdvance === null) this.renderTick = target;
    else {
      const elapsed = (now - this.lastAdvance) * ticks;
      this.renderTick += Math.max(0, elapsed + (target - this.renderTick) * CONFIG.net.snapshot.clockCorrection);
    }
    this.lastAdvance = now;
    return this.renderTick;
  }

  advance(now, onApplied) {
    const tick = this.targetTick(now);
    if (tick === null) return null;
    while (this.queue.length && (this.queue[0].tick <= tick || !this.current)) {
      const snapshot = this.queue.shift();
      this.apply(snapshot, now);
      onApplied(snapshot);
    }
    return this.interpolate(tick);
  }

  applyNow(now, onApplied) {
    while (this.queue.length) {
      const snapshot = this.queue.shift();
      this.apply(snapshot, now);
      onApplied(snapshot);
    }
    this.renderTick = this.current ? this.current.tick : null;
  }

  apply(snapshot, now) {
    this.reader.apply(snapshot, now);
    this.current = snapshot;
    this.bases.clear();
    this.everyEntity(snapshot, (entity) => this.bases.set(entity, { x: entity.x, y: entity.y }));
  }

  everyEntity(snapshot, callback) {
    const { lists } = snapshot;
    const others = (lists.players ?? []).filter((id) => id !== lists.player);
    [...others, ...lists.enemies, ...lists.projectiles, ...lists.drops].forEach((id) => {
      const entity = this.reader.resolve(id);
      if (entity) callback(entity);
    });
  }

  interpolate(tick) {
    const from = this.current;
    if (!from) return null;
    const to = this.queue[0];
    if (!to || to.tick <= from.tick) return { clock: from.clock, snapshot: from };
    const alpha = Math.max(0, Math.min(1, (tick - from.tick) / (to.tick - from.tick)));
    to.entries.forEach((entry) => {
      const fields = entry.full ?? entry.set;
      if (!('x' in fields) && !('y' in fields)) return;
      const entity = this.reader.resolve(entry.id);
      const base = entity && this.bases.get(entity);
      if (!base) return;
      if ('x' in fields) entity.x = base.x + (fields.x - base.x) * alpha;
      if ('y' in fields) entity.y = base.y + (fields.y - base.y) * alpha;
    });
    return { clock: from.clock + (to.clock - from.clock) * alpha, snapshot: from };
  }

  lists(snapshot = this.current) {
    const { reader } = this;
    const { lists } = snapshot;
    return {
      player: reader.resolve(lists.player),
      players: reader.list(lists.players ?? []),
      enemies: reader.list(lists.enemies),
      projectiles: reader.list(lists.projectiles),
      drops: reader.list(lists.drops),
      boss: snapshot.world.bossId ? reader.resolve(snapshot.world.bossId) : null,
      slow: NetCodec.decode(snapshot.world.slow, reader.resolve),
    };
  }

  events(snapshot) {
    return snapshot.events.map((event) => this.reader.decodeEvent(event));
  }
}
