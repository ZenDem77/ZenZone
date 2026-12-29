import { CONFIG } from '../data/config.js';
import { SnapshotSystem } from './SnapshotSystem.js';

export class ArenaVisit {
  constructor(player, clock, edge) {
    this.player = player;
    this.data = SnapshotSystem.capturePlayer(player, clock, edge);
    this.counters = structuredClone(player.counters);
  }

  settle(clock) {
    const { player } = this;
    player.resetMotion();
    player.endSpells?.();
    player.beasts?.dismiss();
    player.poison.clear();
    Object.assign(player, { beyondHarm: false, staggeredUntil: -Infinity, staggerEndPending: false, guardUntil: -Infinity, invincibleUntil: -Infinity, defend: null, feedback: null });
    player.healSkill.endsAt = clock;
  }

  prepare(clock, { level }) {
    const { player } = this;
    this.settle(clock);
    player.levelMatch = level;
    player.totem.off = true;
    player.title.off = true;
    SnapshotSystem.restorePlayer(player, { x: player.x, y: player.y, hp: player.maxHp, dashCharges: CONFIG.dash.charges }, clock);
  }

  leave(clock) {
    const { player } = this;
    this.settle(clock);
    player.levelMatch = null;
    player.totem.off = false;
    player.title.off = false;
    player.counters = structuredClone(this.counters);
    SnapshotSystem.restorePlayer(player, this.data, clock);
  }
}
