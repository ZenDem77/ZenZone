import { CONFIG } from '../data/config.js';
import { NetCodec } from './NetCodec.js';

export class SnapshotReader {
  constructor() {
    this.entities = new Map();
    this.graveyard = new Map();
    this.ids = new WeakMap();
    this.aliases = new Map();
    this.resolve = (id) => this.aliases.get(id) ?? this.entities.get(id) ?? this.graveyard.get(id)?.entity ?? null;
    this.idOf = (entity) => this.ids.get(entity) ?? null;
  }

  alias(id, entity) {
    this.aliases.clear();
    if (id === null || id === undefined) return;
    this.aliases.set(id, entity);
    this.ids.set(entity, id);
  }

  apply(snapshot, realTime) {
    const created = [];
    const entries = snapshot.entries.filter((entry) => !this.aliases.has(entry.id));
    entries.forEach((entry) => {
      if (!entry.full) return;
      const existing = this.entities.get(entry.id);
      const entity = existing && entry.type === existing.constructor.name ? existing : NetCodec.createEntity(entry.type, {}, this.resolve);
      this.entities.set(entry.id, entity);
      this.ids.set(entity, entry.id);
      created.push([entity, entry.full]);
    });
    created.forEach(([entity, fields]) => NetCodec.applyFields(entity, fields, this.resolve));
    entries.forEach((entry) => {
      if (entry.full) return;
      const entity = this.entities.get(entry.id);
      if (entity) NetCodec.applyFields(entity, entry.set, this.resolve);
    });
    snapshot.gone.forEach((id) => {
      const entity = this.entities.get(id);
      if (!entity) return;
      this.entities.delete(id);
      this.graveyard.set(id, { entity, until: realTime + CONFIG.net.snapshot.graveyardTime });
    });
    this.graveyard.forEach((grave, id) => {
      if (grave.until < realTime) this.graveyard.delete(id);
    });
  }

  list(ids) {
    return ids.map(this.resolve).filter(Boolean);
  }

  decodeEvent(event) {
    return { tick: event.tick, type: event.type, data: NetCodec.decodeEvent(event.data, this.resolve) };
  }
}
