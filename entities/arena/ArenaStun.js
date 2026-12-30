import { ARENA_STUN } from '../../data/arena.js';
import { Easing } from '../../cinematics/Easing.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

export class ArenaStun {
  constructor(boss, { time }) {
    this.boss = boss;
    this.time = time;
    this.active = false;
    this.startedAt = -Infinity;
    this.endedAt = -Infinity;
    this.extra = 0;
    this.warned = false;
    this.hits = 0;
    this.damage = 0;
    this.spot = null;
  }

  get left() {
    return this.active ? Math.max(0, this.boss.collapseEndsAt - this.boss.time) : 0;
  }

  get share() {
    return Math.min(1, this.left / this.time);
  }

  get age() {
    return this.boss.time - this.startedAt;
  }

  get trembling() {
    return this.active && this.left <= ARENA_STUN.tremble;
  }

  begin(world) {
    const { boss } = this;
    const { player, map, game } = world;
    Object.assign(this, { active: true, startedAt: boss.time, extra: 0, warned: false, hits: 0, damage: 0 });
    this.spot = { from: { x: boss.x, y: boss.y }, to: map.hold(boss, map.floor - ARENA_STUN.open) };
    boss.hazards = [];
    boss.knockback = null;
    world.projectiles = world.projectiles.filter(({ hits }) => hits !== 'player');
    player.beyondHarm = true;
    player.greetStun(game.clock, world);
    world.playHeavyImpact({ hitStop: ARENA_STUN.freeze });
    world.sound('stunCrack', { at: boss });
  }

  update(dt, clock, world) {
    if (!this.active) return;
    const { boss } = this;
    this.settle();
    if (this.trembling && !this.warned) {
      this.warned = true;
      world.sound('stunRise', { at: boss });
    }
    if (this.left > dt || this.extra >= ARENA_STUN.grace || !world.player.midCombo(clock)) return;
    const more = Math.min(dt, ARENA_STUN.grace - this.extra);
    this.extra += more;
    boss.collapseEndsAt += more;
    boss.staggerEndsAt = boss.collapseEndsAt;
    boss.vulnerable.until = boss.collapseEndsAt;
  }

  settle() {
    const { from, to } = this.spot;
    const share = Easing.out(Easing.clamp01(this.age / ARENA_STUN.settle));
    this.boss.x = from.x + (to.x - from.x) * share;
    this.boss.y = from.y + (to.y - from.y) * share;
  }

  end(world) {
    const { boss } = this;
    this.close(world);
    boss.brain.restUntil = Math.max(boss.brain.restUntil, boss.time + ARENA_STUN.wait);
    this.push(world);
    world.effects.ring(boss.x, boss.y, boss.kit.colors.glow, ARENA_STUN.wave);
    world.sound('stunWave', { at: boss });
  }

  close(world) {
    if (!this.active) return;
    this.active = false;
    this.endedAt = this.boss.time;
    world.player.beyondHarm = false;
    world.keepStun(this);
  }

  push(world) {
    const { boss } = this;
    const { player, game } = world;
    const { reach, ...push } = ARENA_STUN.push;
    if (!player.alive || player.captor || player.forcedMove || Math.hypot(player.x - boss.x, player.y - boss.y) > boss.radius + reach) return;
    player.startForcedMove(game.clock, CombatSystem.directionBetween(boss, player), push);
  }

  note(amount, attackType) {
    if (!this.active || amount <= 0) return;
    this.damage += amount;
    if (attackType !== 'burn') this.hits++;
  }
}
