import { CONFIG } from '../data/config.js';
import { NetCodec } from './NetCodec.js';
import { EntityIds } from './EntityIds.js';

export class SnapshotWriter {
  constructor(registry = new EntityIds()) {
    this.registry = registry;
    this.sent = new Map();
    this.count = 0;
    this.idOf = registry.idOf;
  }

  register(entity) {
    return this.registry.register(entity);
  }

  reset() {
    this.sent.clear();
  }

  static signature(value) {
    if (value === null || value === undefined) return 'n';
    if (typeof value === 'number') return Number.isFinite(value) ? String(value) : (Number.isNaN(value) ? 'NaN' : value > 0 ? 'I' : '-I');
    if (typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.map(SnapshotWriter.signature).join(',')}]`;
    return `{${Object.keys(value).map((key) => `${key}:${SnapshotWriter.signature(value[key])}`).join(',')}}`;
  }

  entityEntry(entity, far) {
    const id = this.register(entity);
    const fields = NetCodec.encodeEntity(entity, this.idOf);
    const known = this.sent.get(id);
    if (!known) {
      const signatures = new Map(Object.keys(fields).map((key) => [key, SnapshotWriter.signature(fields[key])]));
      this.sent.set(id, signatures);
      return { id, type: NetCodec.typeName(entity), full: fields };
    }
    if (far && this.count % CONFIG.net.snapshot.farEvery !== 0) return null;
    const changed = {};
    let any = false;
    Object.keys(fields).forEach((key) => {
      const signature = SnapshotWriter.signature(fields[key]);
      if (known.get(key) === signature) return;
      known.set(key, signature);
      changed[key] = fields[key];
      any = true;
    });
    return any ? { id, set: changed } : null;
  }

  build(game, events, viewer = game.player) {
    this.count++;
    const world = game.world;
    const player = viewer;
    const players = game.players ?? (player ? [player] : []);
    const farRadius = CONFIG.net.snapshot.farRadius;
    const isFar = (entity) => player && Math.hypot(entity.x - player.x, entity.y - player.y) > farRadius;
    const lists = {
      player: player ? this.register(player) : null,
      players: players.map((entry) => this.register(entry)),
      enemies: world.enemies.map((enemy) => this.register(enemy)),
      projectiles: world.projectiles.map((projectile) => this.register(projectile)),
      drops: world.drops.drops.map((drop) => this.register(drop)),
    };
    const current = [...players, ...world.enemies, ...world.projectiles, ...world.drops.drops];
    const entries = [];
    current.forEach((entity) => {
      const entry = this.entityEntry(entity, !players.includes(entity) && isFar(entity));
      if (entry) entries.push(entry);
    });
    const live = new Set(current.map((entity) => this.idOf(entity)));
    const gone = [];
    this.sent.forEach((_, id) => {
      if (live.has(id)) return;
      gone.push(id);
      this.sent.delete(id);
    });
    return {
      tick: game.tick,
      clock: game.clock,
      area: game.area,
      worldId: this.register(world),
      intro: game.intro ? game.intro.remaining : null,
      end: game.end,
      paused: game.paused,
      timeScale: game.speed,
      focusScale: game.focusScale,
      world: { slow: NetCodec.encode(world.slow, this.idOf, 1), locked: world.locked ?? null, victoryAt: world.victoryAt ?? null, bossId: world.boss ? this.register(world.boss) : null },
      run: game.run ? { difficulty: game.run.difficulty, playtime: game.run.playtime, bossesDefeated: [...game.run.bossesDefeated], slot: game.slot } : null,
      coop: game.coopState?.(this.idOf) ?? null,
      pvp: game.pvpState?.(this.idOf) ?? null,
      lists,
      entries,
      gone,
      events,
    };
  }
}
