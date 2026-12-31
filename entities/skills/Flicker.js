import { CONFIG } from '../../data/config.js';
import { MOON } from '../../data/katana/moon.js';
import { KatanaArt } from '../../effects/katana/KatanaArt.js';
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
    this.drawn = false;
    this.closes = false;
    this.path = null;
    this.breakCutAt = null;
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
    const time = this.chain.until - clock;
    return { count: uses, left: this.chain.left, share: Math.min(1, time / window), time, drawn: this.drawn };
  }

  use(clock, world, moveDirection) {
    this.again = clock - this.usedAt <= this.settings.scene.again;
    const { chain } = this;
    const chained = this.chainOpen(clock);
    if (!super.use(clock, world, moveDirection)) return false;
    this.usedAt = clock;
    this.chained = chained;
    this.closes = chained && this.drawn && chain.left === 1;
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
    const inTheWay = world.enemies.filter(({ alive, isBody }) => alive && !isBody).map((enemy) => {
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
    const main = CombatSystem.leaders(targets).reduce((best, enemy) => (best === null || toCursor(enemy) < toCursor(best) ? enemy : best), null);
    const collapsed = targets.some((enemy) => enemy.collapsed);
    return { angle, along, from, main, collapsed, to: { x: from.x + along.x * distance, y: from.y + along.y * distance }, distance, targets };
  }

  cross({ from, along, distance }, clock) {
    const { player, settings } = this;
    player.forcedMove = null;
    player.dashEndsAt = clock;
    player.dashOrigin = from;
    player.move(along, distance);
    player.slip(clock, settings.invincibility, from);
    this.blinkedAt = clock;
    this.slipped = false;
    this.breakCutAt = null;
  }

  strikePath({ angle, targets, main }, multiplier, clock, world) {
    return this.player.slice(targets, { attackType: 'skill', multiplier, angle, line: angle, heavy: true, others: this.settings.others, main }, clock, world);
  }

  finish(path, clock, world) {
    const { player, settings } = this;
    const { targets } = path;
    this.complete();
    this.path = path;
    const { cuts } = settings;
    const strike = () => this.strikePath(path, settings.multiplier, clock, world);
    const shown = targets.length <= cuts.targets ? { count: cuts.count, share: cuts.multiplier / settings.multiplier } : null;
    const hit = world.damageNumbers ? world.damageNumbers.inCuts(shown, strike) : strike();
    if (hit.length === 0) return;
    world.playHeavyImpact({ shake: settings.shake });
    player.gainMoon(MOON.gains.flicker, clock, world);
    if (this.closes) player.finishCombo();
    if (path.collapsed && !this.chained) this.breakCutAt = clock + settings.breakCut;
  }

  activate(clock, world) {
    const path = this.plan(world);
    this.cross(path, clock);
    this.finish(path, clock, world);
  }

  update(dt, clock, world) {
    if (this.breakCutAt === null || clock < this.breakCutAt - CONFIG.loop.timeEpsilon) return;
    this.breakCutAt = null;
    this.slipped = true;
    this.player.passive?.onDefense(clock, world);
    this.open(clock, world);
    this.player.gainDodgeMoon(clock, world);
  }

  onSlip(clock, world) {
    if (this.player.lastDashAt !== this.blinkedAt) return;
    this.placeText();
    if (this.slipped) return;
    this.slipped = true;
    this.breakCutAt = null;
    this.player.scroll?.onSlip();
    if (!this.chained) this.open(clock, world);
  }

  open(clock, world) {
    this.cutAgain(clock, world);
    this.openUses(clock, world);
  }

  openUses(clock, world) {
    const { player, settings } = this;
    this.openChain(settings.chain.window, settings.chain.uses, clock);
    this.drawn = false;
    world.effects.ring(player.x, player.y, settings.color, settings.ring);
    world.sound('flickerReady');
  }

  placeText() {
    const { player, path, settings } = this;
    if (!path || !player.feedback) return;
    const { aside, lift } = settings.slipText;
    player.feedback.at = { x: player.x + path.along.x * aside, y: player.y + path.along.y * lift };
  }

  cutAgain(clock, world) {
    const { path, settings } = this;
    if (!path) return;
    const hit = this.strikePath(path, settings.multiplier * (settings.slip - 1), clock, world);
    if (hit.length === 0) return;
    KatanaArt.flickerAgain(path, world);
    world.playHeavyImpact({ shake: settings.shake });
    world.sound('flickerAgain');
  }

  onDraw(clock, world) {
    if (this.drawn || !this.chainOpen(clock) || this.chain.left !== this.settings.chain.uses - 1) return;
    const { player, settings } = this;
    this.drawn = true;
    this.openChain(this.chain.until - clock + settings.chain.added, settings.chain.uses, clock);
    world.effects.ring(player.x, player.y, settings.color, settings.ring);
    world.sound('flickerReturn');
  }

  saveBuff(clock) {
    return this.chainOpen(clock) ? { left: this.chain.until - clock, stacks: this.chain.left, spent: this.drawn } : null;
  }

  restoreBuff({ left, stacks, spent }, clock) {
    const { uses, window, added } = this.settings.chain;
    if (!(left > 0 && stacks > 0)) return;
    this.drawn = spent === true;
    this.openChain(Math.min(left, window + (this.drawn ? added : 0)), Math.min(uses, Math.floor(stacks)), clock);
  }
}
