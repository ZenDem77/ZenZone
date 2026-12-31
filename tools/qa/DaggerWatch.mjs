import { DAGGER_SHADOWS } from '../../data/dagger/combat.js';

const PATIENCE = 90;

export class DaggerWatch {
  static calls = 0;

  constructor() {
    this.last = null;
    this.lost = 0;
    this.loose = 0;
  }

  check({ currentState: state, currentStateName: name, clock }) {
    const { player } = state;
    if (!player || !state.enemies || !state.map) return null;
    const held = state.enemies.filter((enemy) => enemy.held);
    if (player.classDef.id !== 'dagger') return held.length ? `${held[0].tierId} is held without an Assassin` : null;
    const moved = this.last?.player === player && this.last.name !== name && this.last.name !== 'Arena';
    this.last = { player, name };
    return DaggerWatch.leftovers(player, moved) ?? DaggerWatch.domain(state, held, clock) ?? DaggerWatch.numbers(player, clock) ?? this.wire(player, clock) ?? this.sight(state) ?? this.chain(state) ?? this.grip(state, clock);
  }

  static leftovers(player, moved) {
    const clones = player.passive?.clones ?? [];
    if (clones.length > 2) return `${clones.length} doubles`;
    if (!moved) return null;
    if (clones.length) return 'a double came along to the next place';
    if (player.pathSkill?.chain) return 'a chain came along to the next place';
    if (player.domain) return 'the domain came along to the next place';
    return null;
  }

  static domain(state, held, clock) {
    const { player } = state;
    const { domain } = player;
    if (!domain) {
      if (held.length) return `${held[0].tierId} is held without a domain`;
      return player.captor?.settings?.warning ? 'the player is held by a closed domain' : null;
    }
    if (held.some((enemy) => !domain.inside.has(enemy))) return 'held by another domain';
    if (domain.left(clock) > domain.settings.lasts + 0.7) return `the domain lasts ${domain.left(clock)}`;
    if (domain.age(clock) > domain.settings.lasts + 1.5) return `the domain is open for ${domain.age(clock)}`;
    if (player.heavy.charging) return 'a charge goes on inside the domain';
    return domain.covers(player) || player.captor !== domain ? null : 'the player stands outside the domain';
  }

  static numbers({ current, shadows, passive, pathSkill, ultimate, cuts, nextAttackAt }, clock) {
    if (!(current.share >= 0 && current.share <= 1)) return `the bar is at ${current.share}`;
    if (shadows.list.length > DAGGER_SHADOWS.most) return `${shadows.list.length} shadows`;
    const numbers = { nextAttackAt, finished: cuts.row.finished, until: passive?.until ?? 0, skill: pathSkill?.readyAt ?? 0, ultimate: ultimate?.readyAt ?? 0 };
    const odd = Object.entries(numbers).find(([, value]) => Number.isNaN(value) || typeof value !== 'number');
    if (odd) return `${odd[0]} is ${odd[1]}`;
    if ((passive?.clones ?? []).some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y))) return 'a double is nowhere';
    return nextAttackAt - clock > 5 ? `the next cut comes in ${nextAttackAt - clock}` : null;
  }

  wire({ liveWire, domain, dashCharges, alive }, clock) {
    const was = this.wired;
    this.wired = liveWire?.active ? liveWire : null;
    if (this.wired && !was) DaggerWatch.calls += 1;
    if (!this.wired) return was && was === liveWire && alive && Number.isFinite(liveWire.beganAt) && dashCharges > 0 ? 'the lightning ended and dash is still ready' : null;
    if (liveWire.endsAt - clock > liveWire.settings.lasts + 0.05) return `the lightning lasts ${liveWire.endsAt - clock}`;
    if (clock > liveWire.endsAt + 0.5) return 'the lightning does not end';
    return domain ? 'the lightning goes on inside the domain' : null;
  }

  sight({ player, enemies }) {
    const calm = this.calm ?? new Set();
    const live = Boolean(player.liveWire?.active);
    this.calm = new Set(live ? enemies.filter(({ state, hunts, fearless }) => ['idle', 'returning'].includes(state) && !hunts && !fearless) : []);
    const awake = live && enemies.find((enemy) => calm.has(enemy) && enemy.state === 'alerted');
    return awake ? `${awake.tierId} notices him in the lightning` : null;
  }

  grip({ player, ultimateScene, cinematic }, clock) {
    if (clock === this.checkedAt) return null;
    this.checkedAt = clock;
    const free = player.domain && player.captor !== player.domain && !ultimateScene && !cinematic && player.alive;
    this.loose = free ? this.loose + 1 : 0;
    return this.loose > 2 ? 'the domain does not hold the player' : null;
  }

  chain({ player, enemies, paused, cinematic }) {
    const target = player.pathSkill?.target;
    const gone = Boolean(target) && !enemies.includes(target.head ?? target) && !enemies.includes(target);
    this.lost = gone && !paused && !cinematic ? this.lost + 1 : 0;
    return this.lost > PATIENCE ? 'the chain holds an enemy that is gone' : null;
  }

  static isSaved(enemy, place) {
    return Boolean(enemy?.alive) && !enemy.quest && !enemy.swims && !enemy.isBody && (place !== 'Dungeon' || enemy.spawnIndex !== undefined || enemy.isBoss === true);
  }

  static note({ currentState: { player, enemies, ultimateScene }, currentStateName: place, clock }) {
    if (player?.classDef.id !== 'dagger' || !player.alive || ultimateScene) return null;
    const { domain, pathSkill, passive, current, cuts } = player;
    const kept = [];
    if (enemies.some((enemy) => enemy.held && DaggerWatch.isSaved(enemy, place))) kept.push('domain', 'rows', 'spent');
    if (DaggerWatch.isSaved(pathSkill?.target, place)) kept.push('chain');
    if (passive?.until - clock > 0.2) kept.push('doubles');
    return { kept, current: current.share, domain: domain?.left(clock) ?? 0, rows: domain ? cuts.row.finished : 0, spent: Boolean(domain && cuts.stretched), chain: pathSkill?.left?.(clock) ?? 0, doubles: passive?.clones?.length ?? 0 };
  }

  static compare(before, after) {
    if (!before || !after) return null;
    const changed = ['current', ...before.kept].find((key) => (typeof before[key] === 'number' ? Math.abs(before[key] - after[key]) > 0.1 : before[key] !== after[key]));
    return changed ? `loading changes ${changed} from ${before[changed]} to ${after[changed]}` : null;
  }
}
