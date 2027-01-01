import { CONFIG } from '../../data/config.js';
import { CURRENT } from '../../data/dagger/current.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { TargetLock } from '../../systems/TargetLock.js';
import { Domain } from '../dagger/Domain.js';
import { LastLink } from './LastLink.js';
import { Ultimate } from './Ultimate.js';

const EPSILON = CONFIG.loop.timeEpsilon;

export class NowhereToRun extends Ultimate {
  constructor(settings, player) {
    super(settings, player);
    this.domain = new Domain(settings, player);
    this.last = new LastLink(settings.last, player, this);
    this.wantedAt = null;
    this.saved = null;
    this.now = 0;
    this.seen = false;
    this.usedAt = -Infinity;
    this.starting = false;
  }

  resume(previous) {
    super.resume(previous);
    this.seen = previous.seen ?? false;
    this.usedAt = previous.usedAt ?? -Infinity;
    if (previous.domain?.isOpen) this.domain = previous.domain;
  }

  gain(hits, target, clock) {
    if (!this.domain.isOpen) super.gain(hits, target, clock);
  }

  gainDefense() {
    if (!this.domain.isOpen) super.gainDefense();
  }

  aimShape() {
    const { x, y } = this.player;
    return { x, y, radius: this.settings.radius };
  }

  reaches(enemy) {
    return TargetLock.canTake(enemy) && TargetLock.gap(this.player, enemy) <= this.player.radius + this.settings.castRange;
  }

  bonusOn(target) {
    const held = this.domain.isOpen && Boolean((target?.head ?? target)?.held);
    return held ? 1 + this.settings.bonus : 1;
  }

  get glyph() {
    return this.domain.isOpen ? this.settings.last.glyph : null;
  }

  lastState(clock) {
    const { domain, last, player, settings } = this;
    if (!domain.isOpen) return null;
    const left = domain.left(clock);
    const ready = last.isReady(clock);
    return {
      locked: false,
      gray: !ready,
      pulse: ready,
      charge: { fraction: player.current.share, full: player.current.full, color: settings.colors.deep },
      ring: { ready: true, color: settings.colors.mid, progress: Math.min(1, left / settings.lasts) },
      ...(domain.warns(clock) ? { closing: left / settings.warning } : {}),
    };
  }

  missing(clock) {
    const { domain, player } = this;
    if (!domain.isOpen) return super.missing(clock);
    const { full, phase } = player.current;
    const coming = player.cuts.isBusy(clock) || player.cuts.waiting.length > 0;
    return { links: full || coming ? null : { links: phase, most: CURRENT.links } };
  }

  get waits() {
    return this.wantedAt !== null;
  }

  remember(clock) {
    this.wantedAt ??= clock;
  }

  use(clock, world) {
    if (this.domain.isOpen) return this.useInside(clock, world);
    if (!this.isReady(clock)) return false;
    if (this.player.isHeavyDashing()) {
      this.remember(clock);
      return true;
    }
    return this.begin(clock, world);
  }

  useInside(clock, world) {
    const { last, player } = this;
    if (last.isEarly(clock)) return true;
    if (!player.cuts.isBusy(clock) && last.use(clock, world)) return true;
    if (!player.cuts.isBusy(clock) && player.cuts.waiting.length === 0) return false;
    this.remember(clock);
    return true;
  }

  begin(clock, world) {
    this.wantedAt = null;
    const near = world.enemies.filter((enemy) => this.reaches(enemy));
    if (near.length === 0) {
      world.ultimateHint.show(true);
      return false;
    }
    if (world.enemies.some(({ ultimate }) => ultimate?.casting) || Ultimate.refused(near, world)) return false;
    this.aim(world);
    this.charge = 0;
    this.usedAt = clock;
    this.player.counters.ultimates++;
    this.player.liveWire?.stop(clock, world);
    if (this.settings.scene) this.play(world);
    else this.land(clock, world);
    return true;
  }

  play(world) {
    this.starting = true;
    world.startUltimate(this);
    this.seen = true;
  }

  land(clock, world) {
    this.starting = false;
    this.domain.open(this.player, clock, world);
  }

  meetBoss() {
    this.seen = false;
  }

  end(clock) {
    this.domain.close();
    this.usedAt = clock;
    this.readyAt = clock + this.settings.cooldown;
  }

  update(dt, clock, world) {
    this.now = clock;
    if (clock - Math.max(this.usedAt, this.player.lastCombatAt) > (this.settings.scene?.calm ?? Infinity)) this.seen = false;
    if (this.saved) this.reopen(clock, world);
    if (this.waits) this.useRemembered(clock, world);
  }

  isBusy(clock) {
    const { player, domain } = this;
    if (player.rush || player.isHeavyDashing()) return true;
    if (!domain.isOpen) return false;
    return player.cuts.isBusy(clock) || (!player.current.full && player.cuts.waiting.length > 0);
  }

  useRemembered(clock, world) {
    const fresh = clock - this.wantedAt <= this.player.attackConfig.buffer + EPSILON;
    if (fresh && this.isBusy(clock)) return;
    this.wantedAt = null;
    if (!fresh || !this.use(clock, world)) world.sound('skillDenied');
  }

  settle(clock, world) {
    if (!this.domain.settle(clock, world) || world.ultimateScene) return;
    const wanted = this.waits;
    this.wantedAt = null;
    if (wanted && this.last.use(clock, world)) return;
    this.end(clock);
    world.sound('domainClose');
  }

  reset() {
    this.wantedAt = null;
    this.saved = null;
    this.seen = false;
    this.starting = false;
    if (this.domain.isOpen) this.end(this.now);
  }

  status(clock) {
    const { lasts, bonus } = this.settings;
    return this.domain.isOpen ? StatusSystem.timed('nowhereToRun', this.domain.until, lasts, clock, { bonusPct: StatusSystem.percent(bonus) }) : null;
  }

  saveBuff(clock) {
    if (this.starting) return { left: this.settings.lasts, stacks: 0, spent: false };
    return this.domain.isOpen ? { left: this.domain.left(clock), ...this.player.cuts.save(), place: { ...this.domain.center } } : null;
  }

  restoreBuff({ left, stacks, spent, place = {} }) {
    if (left > 0) this.saved = { left: Math.min(left, this.settings.lasts), stacks, spent, place };
  }

  reopen(clock, world) {
    const { left, place, ...rows } = this.saved;
    this.saved = null;
    this.domain.reopen({ x: this.player.x, y: this.player.y, ...place }, clock, world, left);
    this.player.cuts.restore(rows);
  }
}
