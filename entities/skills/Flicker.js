import { CONFIG } from '../../data/config.js';
import { MOON } from '../../data/katana/moon.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { ClassSkill } from './ClassSkill.js';

export class Flicker extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.blinkedAt = -Infinity;
    this.usedAt = -Infinity;
    this.again = false;
    this.chain = null;
    this.chained = false;
    this.slipped = false;
  }

  chainOpen(clock) {
    return this.chain !== null && clock < this.chain.until - CONFIG.loop.timeEpsilon;
  }

  isReady(clock) {
    return this.chainOpen(clock) || super.isReady(clock);
  }

  cooldownRemaining(clock) {
    return this.chainOpen(clock) ? 0 : super.cooldownRemaining(clock);
  }

  openChain(left, uses, clock) {
    this.chain = { left: uses, until: clock + left };
    this.readyAt = this.chain.until + this.cooldown;
  }

  extraUses(clock) {
    if (!this.chainOpen(clock)) return null;
    const { uses, window } = this.settings.chain;
    return { count: uses, left: this.chain.left, share: (this.chain.until - clock) / window };
  }

  use(clock, world, moveDirection) {
    this.again = clock - this.usedAt <= this.settings.scene.again;
    const { chain } = this;
    const chained = this.chainOpen(clock);
    if (!super.use(clock, world, moveDirection)) return false;
    this.usedAt = clock;
    this.chained = chained;
    this.chain = null;
    if (chained && chain.left > 1) this.openChain(chain.until - clock, chain.left - 1, clock);
    return true;
  }

  reach(world) {
    const { player, settings } = this;
    const { x, y } = player.aimPoint;
    const direction = { x: Math.cos(player.aimAngle), y: Math.sin(player.aimAngle) };
    const wanted = Math.max(settings.least, Math.hypot(x - player.x, y - player.y));
    return player.freeDistance(direction, Math.min(settings.distance, this.behind(direction, wanted, world)), world);
  }

  behind({ x, y }, wanted, world) {
    const { player, settings } = this;
    const inTheWay = world.enemies.filter(({ alive }) => alive).map((enemy) => {
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      return { at: dx * x + dy * y, aside: Math.abs(dy * x - dx * y), room: enemy.radius + player.radius + settings.past };
    }).filter(({ aside, room }) => aside < room).sort((a, b) => a.at - b.at);
    return inTheWay.reduce((far, { at, room }) => (Math.abs(far - at) < room ? at + room : far), wanted);
  }

  plan(world) {
    const { player, settings } = this;
    const angle = player.aimAngle;
    const along = { x: Math.cos(angle), y: Math.sin(angle) };
    const from = { x: player.x, y: player.y };
    const distance = this.reach(world);
    const lane = { length: distance, width: settings.width };
    const targets = world.enemies.filter((enemy) => enemy.alive && CombatSystem.circleInLane(from, angle, lane, enemy));
    const { x, y } = player.aimPoint;
    const toCursor = (enemy) => Math.hypot(enemy.x - x, enemy.y - y);
    const main = targets.reduce((best, enemy) => (best === null || toCursor(enemy) < toCursor(best) ? enemy : best), null);
    return { angle, along, from, main, to: { x: from.x + along.x * distance, y: from.y + along.y * distance }, distance, targets };
  }

  cross({ from, along, distance }, clock) {
    const { player, settings } = this;
    player.forcedMove = null;
    player.dashEndsAt = clock;
    player.dashOrigin = from;
    player.move(along, distance);
    player.slip(clock, settings.invincibility);
    this.blinkedAt = clock;
    this.slipped = false;
  }

  finish({ angle, targets, main }, clock, world) {
    const { player, settings } = this;
    this.complete();
    const { cuts, others, chain } = settings;
    const multiplier = settings.multiplier * (this.chained ? chain.damage : 1);
    const strike = () => player.slice(targets, { attackType: 'skill', multiplier, angle, line: angle, heavy: true, others, main }, clock, world);
    const shown = targets.length <= cuts.targets ? { count: cuts.count, share: cuts.multiplier / settings.multiplier } : null;
    const hit = world.damageNumbers ? world.damageNumbers.inCuts(shown, strike) : strike();
    if (hit.length === 0) return;
    world.playHeavyImpact({ shake: settings.shake });
    player.gainMoon(MOON.gains.flicker, clock, world);
  }

  activate(clock, world) {
    const path = this.plan(world);
    this.cross(path, clock);
    this.finish(path, clock, world);
  }

  onSlip(clock, world) {
    if (this.player.lastDashAt !== this.blinkedAt || this.slipped) return;
    this.slipped = true;
    this.player.scroll?.onSlip();
    if (this.chained) return;
    const { uses, window } = this.settings.chain;
    this.openChain(window, uses, clock);
    world.effects.ring(this.player.x, this.player.y, this.settings.color, this.settings.ring);
    world.sound('flickerReady');
  }

  saveBuff(clock) {
    return this.chainOpen(clock) ? { left: this.chain.until - clock, stacks: this.chain.left } : null;
  }

  restoreBuff({ left, stacks }, clock) {
    const { uses, window } = this.settings.chain;
    if (left > 0 && stacks > 0) this.openChain(Math.min(left, window), Math.min(uses, Math.floor(stacks)), clock);
  }
}
