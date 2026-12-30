import { CONFIG } from '../../data/config.js';
import { DAGGER_SHACKLE } from '../../data/dagger/effects.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { ShackleArt } from '../../effects/dagger/ShackleArt.js';
import { TargetLock } from '../../systems/TargetLock.js';
import { Footwork } from '../dagger/Footwork.js';
import { ClassSkill } from './ClassSkill.js';

const EPSILON = CONFIG.loop.timeEpsilon;
const SLIPPED = ['red', 'gold'];
const { sounds: SOUNDS, wire: WIRE } = DAGGER_SHACKLE;

export class Shackle extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.art = new ShackleArt(this);
    this.reset();
  }

  reset() {
    this.chain = null;
    this.loose = null;
    this.saved = null;
    this.blow = null;
    this.wantedAt = null;
    this.art.reset();
  }

  get target() {
    return this.chain?.target ?? null;
  }

  left(clock) {
    return this.chain ? Math.max(0, this.chain.until - clock) : 0;
  }

  isLate(clock) {
    return this.chain !== null && this.left(clock) <= this.settings.lateFor + EPSILON;
  }

  isReady(clock) {
    return this.chain !== null || super.isReady(clock);
  }

  cooldownRemaining(clock) {
    return this.chain ? 0 : super.cooldownRemaining(clock);
  }

  extraUses(clock) {
    if (!this.chain) return null;
    const time = this.left(clock);
    const late = this.isLate(clock);
    return { count: 1, left: 1, share: time / this.settings.lasts, time, late, closing: late ? time / this.settings.lateFor : null };
  }

  heldSound(clock) {
    if (!this.isLate(clock)) return null;
    const { name, from } = WIRE;
    return { name, level: from + (1 - from) * (1 - this.left(clock) / this.settings.lateFor) };
  }

  reaches(enemy) {
    return Boolean(enemy) && TargetLock.canTake(enemy) && TargetLock.gap(this.player, enemy) <= this.player.radius + this.settings.reach;
  }

  threat(world) {
    const { target } = this.player.lock;
    const coming = world.enemies.filter((enemy) => enemy.state === 'windup' && SLIPPED.includes(enemy.attackType) && this.reaches(enemy));
    if (coming.includes(target)) return target;
    return coming.reduce((first, enemy) => (first && first.cueRemaining() <= enemy.cueRemaining() ? first : enemy), null);
  }

  remember(clock) {
    this.wantedAt = clock;
  }

  use(clock, world, moveDirection) {
    const { player } = this;
    this.wantedAt = null;
    if (player.domain) return true;
    if (this.pending) return false;
    if (this.chain) return this.snap(clock, world);
    if (!this.isReady(clock)) return false;
    const threat = this.threat(world);
    if (threat) return this.slip(threat, clock, world);
    if (!this.reaches(player.lock.target)) return false;
    this.readyAt = clock + this.cooldown;
    this.pending = { at: clock, moveDirection };
    world.sound(SOUNDS.throw);
    world.startSkillCast(this);
    return true;
  }

  activate(clock, world) {
    const { target } = this.player.lock;
    if (!this.reaches(target)) {
      this.readyAt = clock;
      return;
    }
    this.player.body.play('shackle', clock, DaggerArt.toward(this.player, target));
    this.throwAt(target, clock, world, { cast: true });
  }

  throwAt(target, clock, world, { cast = false, slipped = false } = {}) {
    this.player.pierce(target, slipped ? this.settings.slipped : this.settings.multiplier, { attackType: 'skill' }, clock, world);
    this.hold(target, clock, cast);
    this.lock(target, world);
  }

  lock(target, world) {
    const { art, player } = this;
    DaggerArt.bolt(player, art.from ?? art.hand, art.end, 'lock', world);
    DaggerArt.cuts(player, 'lock', { target: art.end, angle: DaggerArt.toward(player, target) }, world);
    DaggerArt.feel('lock', world);
    world.sound(SOUNDS.lock, { at: target });
  }

  hold(target, clock, cast = false) {
    this.loose = null;
    this.chain = { target, from: clock, until: clock + this.settings.lasts, place: { x: target.x, y: target.y } };
    this.player.lock.take(target);
    this.art.lock(cast);
  }

  canSlip(clock, world) {
    return !this.chain && !this.pending && this.isReady(clock) && Boolean(this.threat(world));
  }

  slip(threat, clock, world) {
    const { player, settings } = this;
    const { attackType } = threat;
    const perfect = threat.cueRemaining() <= CONFIG.dash.invincibility + EPSILON;
    this.readyAt = clock + this.cooldown;
    player.counters.skills++;
    player.guardUntil = -Infinity;
    player.avoided(attackType, { perfect, target: threat }, clock, world);
    player.guard(clock, settings.safe);
    threat.applyStagger(clock, settings.slipStun);
    if (threat.state === 'windup') threat.cancelAttack();
    player.passive.send(clock, world, { force: true });
    player.body.play('slip', clock, DaggerArt.toward(player, threat));
    if (world.startSlip && settings.slipScene) {
      world.startSlip(this.scened(threat, attackType, world));
      return true;
    }
    world.sound(SOUNDS.slip);
    this.goBehind(threat, clock, world);
    this.throwAt(threat, clock, world, { slipped: true });
    return true;
  }

  scened(target, kind, world) {
    const { player, settings } = this;
    const { x, y } = player;
    const spot = (player.captor ? null : Footwork.behind(player, target, world)) ?? { x, y };
    return {
      player, target, kind, spot,
      settings: settings.slipScene,
      origin: { x, y },
      center: { x: target.x, y: target.y },
      angle: Math.atan2(target.y - y, target.x - x),
      targets: [target],
      arrive: () => Object.assign(player, spot),
      land: (clock, state) => this.throwAt(target, clock, state, { slipped: true }),
    };
  }

  goBehind(target, clock, world) {
    const { player, settings } = this;
    const spot = player.captor ? null : Footwork.behind(player, target, world);
    DaggerArt.puff(player, 'vanish', world);
    if (spot) player.travel(spot, settings.travel, clock, world);
  }

  snap(clock, world) {
    const { player, settings, chain } = this;
    const late = this.isLate(clock);
    this.blow = { target: chain.target, multiplier: late ? settings.late : settings.snap, late, at: clock + settings.travel, from: { x: player.x, y: player.y } };
    this.art.shatter(late ? 'late' : 'snap');
    this.chain = null;
    player.body.play('snap', clock, DaggerArt.toward(player, chain.target));
    world.sound(late ? SOUNDS.late : SOUNDS.snap);
    player.counters.skills++;
    player.guard(clock, settings.travel);
    this.goBehind(chain.target, clock, world);
    return true;
  }

  update(dt, clock, world) {
    if (this.wantedAt !== null && !this.player.rush) this.useRemembered(clock, world);
    if (this.saved) this.findSaved(clock, world);
    if (this.chain) this.watch(clock, world);
    if (this.loose) this.seek(clock, world);
    if (this.blow && clock >= this.blow.at - EPSILON) this.strikeBlow(clock, world);
  }

  useRemembered(clock, world) {
    const fresh = clock - this.wantedAt <= this.player.attackConfig.buffer + EPSILON;
    if (fresh && !this.use(clock, world, this.player.moveInput)) world.sound('skillDenied');
    this.wantedAt = null;
  }

  strikeBlow(clock, world) {
    const { target, multiplier, late, from } = this.blow;
    const { player } = this;
    const kind = late ? 'late' : 'snap';
    this.blow = null;
    if (!player.pierce(target, multiplier, { attackType: 'skill' }, clock, world)) return;
    DaggerArt.cuts(player, 'snap', { target, angle: DaggerArt.toward(from, target), size: late ? 1.35 : 1 }, world);
    DaggerArt.crossing(player, { from, to: target }, kind, world);
    DaggerArt.feel(kind, world);
    player.scroll?.onSnap(late);
  }

  watch(clock, world) {
    const { chain } = this;
    const { target } = chain;
    if (!target.alive) {
      this.chain = null;
      this.carryOver(chain.place, clock, world);
    } else if (!TargetLock.canTake(target) || !world.enemies.includes(target) || clock >= chain.until - EPSILON) this.drop(world);
    else Object.assign(chain.place, { x: target.x, y: target.y });
  }

  drop(world) {
    this.art.shatter('gone');
    this.chain = null;
    this.loose = null;
    world.sound(SOUNDS.gone);
  }

  carryOver(place, clock, world) {
    const { longChain } = this.player;
    if (longChain) this.loose = { place, until: clock + longChain.settings.wait };
    else this.drop(world);
  }

  seek(clock, world) {
    const next = this.player.longChain?.nearest(this.loose.place, world) ?? null;
    if (next) {
      this.hold(next, clock);
      this.lock(next, world);
      this.player.scroll?.onCarry();
    } else if (clock >= this.loose.until - EPSILON) this.drop(world);
  }

  findSaved(clock, world) {
    const { left, place } = this.saved;
    const away = (enemy) => Math.hypot(enemy.x - place.x, enemy.y - place.y);
    const near = world.enemies.filter((enemy) => TargetLock.canTake(enemy) && away(enemy) <= this.settings.found).sort((a, b) => away(a) - away(b))[0];
    this.saved = null;
    if (!near) return;
    this.hold(near, clock);
    this.chain.until = clock + left;
  }

  live(realDt, clock, world) {
    this.art.update(realDt, clock, world);
  }

  renderGround(ctx, clock) {
    this.art.render(ctx, clock);
  }

  saveBuff(clock) {
    return this.chain ? { left: this.left(clock), place: { x: this.target.x, y: this.target.y } } : null;
  }

  restoreBuff({ left, place }) {
    if (left > 0 && place.x !== undefined && place.y !== undefined) this.saved = { left: Math.min(left, this.settings.lasts), place };
  }
}
